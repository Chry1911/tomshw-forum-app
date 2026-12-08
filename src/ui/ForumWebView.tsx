// WebView "ripulita" per le parti ibride (login, editor, messaggi privati, notifiche):
// nasconde header, navigazione, footer e pubblicità del sito.
//
// Verifica di sicurezza (Cloudflare Turnstile): i moduli di scrittura del forum la
// includono. La WebView è configurata perché possa completarsi (storage, finestre,
// cookie); non viene mai aggirata né compilata dall'app. Se dopo qualche secondo
// non risulta completata, l'utente può aprire la stessa pagina nel browser di sistema.
import * as WebBrowser from 'expo-web-browser';
import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView, type WebViewMessageEvent, type WebViewNavigation } from 'react-native-webview';
import { BASE_URL } from '../data/config';
import { openLink } from './links';
import { useTheme } from './theme';

const TURNSTILE_GRACE_MS = 12_000;

const INJECTED = `
(function () {
  var css = '.p-header, .p-navSticky, .p-nav, .p-sectionLinks, .p-breadcrumbs, .p-footer,' +
    ' .customads, .p-title-pageAction, .u-bottomFixer, .p-staffBar { display: none !important; }' +
    ' .p-body-inner { padding-top: 8px !important; }';
  var s = document.createElement('style');
  s.textContent = css;
  (document.head || document.documentElement).appendChild(s);

  // Osserva soltanto se una verifica Cloudflare si è completata. Due casi:
  //  1. pagina di verifica a schermo intero ("Esecuzione della verifica di sicurezza"):
  //     quando riesce, Cloudflare ricarica la pagina vera, quindi qui "risolta" non arriva mai;
  //  2. widget Turnstile dentro il modulo di XenForo: risolta quando il campo risposta è pieno.
  var post = function (m) { window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(m)); };
  var challengePage = !!(window._cf_chl_opt ||
    document.querySelector('#challenge-form, #challenge-stage, #challenge-running, script[src*="/cdn-cgi/challenge-platform/"]'));
  var widget = document.querySelector('[data-xf-init~="turnstile"], .cf-turnstile');
  if (!challengePage && !widget) { post({ type: 'turnstile', state: 'none' }); return; }
  var solved = function () {
    if (challengePage) return false;
    var i = document.querySelector('input[name="cf-turnstile-response"]');
    return !!(i && i.value);
  };
  var started = Date.now();
  var timer = setInterval(function () {
    if (solved()) { clearInterval(timer); post({ type: 'turnstile', state: 'solved' }); }
    else if (Date.now() - started > ${TURNSTILE_GRACE_MS}) { clearInterval(timer); post({ type: 'turnstile', state: 'stuck' }); }
  }, 1000);
  post({ type: 'turnstile', state: 'pending' });
})();
true;
`;

// Pagine di discussione "pure": /threads/slug.123/, /threads/123/page-2, /threads/x.1/post-9
// (non /reply, /post-thread, /watch... che sono azioni da completare nella WebView).
const THREAD_PAGE = /^\/threads\/(?:[^/]*\.)?\d+\/?(?:page-\d+|post-\d+|latest|unread)?\/?(?:[?#].*)?$/;

type TurnstileState = 'none' | 'pending' | 'solved' | 'stuck';

export function ForumWebView({
  url,
  onNavigate,
  openThreadsNatively,
  onBrowserClosed,
}: {
  url: string;
  onNavigate?: (nav: WebViewNavigation) => void;
  /** Se true, i link alle discussioni aprono le schermate native e i link esterni il browser. */
  openThreadsNatively?: boolean;
  /** Chiamata quando l'utente torna dal browser di sistema (es. per ricaricare i dati). */
  onBrowserClosed?: () => void;
}) {
  const t = useTheme();
  const [loading, setLoading] = useState(true);
  const [turnstile, setTurnstile] = useState<TurnstileState>('none');
  const currentUrl = useRef(url);

  const onMessage = (e: WebViewMessageEvent) => {
    try {
      const m = JSON.parse(e.nativeEvent.data);
      if (m.type === 'turnstile') setTurnstile(m.state);
    } catch {
      // messaggi della pagina che non ci riguardano
    }
  };

  const openInBrowser = async () => {
    await WebBrowser.openBrowserAsync(currentUrl.current);
    onBrowserClosed?.();
  };

  return (
    <View style={styles.flex}>
      <WebView
        source={{ uri: url }}
        style={[styles.flex, { backgroundColor: t.bg }]}
        injectedJavaScript={INJECTED}
        onMessage={onMessage}
        onNavigationStateChange={(nav) => {
          currentUrl.current = nav.url;
          onNavigate?.(nav);
        }}
        // Tutte le origini ammesse: la verifica Cloudflare usa riquadri about:srcdoc,
        // blob: e data:, che la lista predefinita (solo http/https/about:blank) blocca,
        // lasciandola ferma su "Verifica in corso". Il filtro vero è qui sotto.
        originWhitelist={['*']}
        onShouldStartLoadWithRequest={(req) => {
          // Riquadri interni (verifica Cloudflare, editor, embed): sempre consentiti.
          if (req.isTopFrame === false) return true;
          // Schemi non web nella pagina principale (mailto:, tel:, app esterne): fuori dalla WebView.
          if (!/^(https?|about|blob|data):/i.test(req.url)) {
            Linking.openURL(req.url).catch(() => {});
            return false;
          }
          if (!openThreadsNatively) return true;
          if (!req.url.startsWith(BASE_URL)) {
            if (/^https?:/.test(req.url)) {
              openLink(req.url);
              return false;
            }
            return true;
          }
          const path = req.url.slice(BASE_URL.length);
          if (THREAD_PAGE.test(path)) {
            openLink(req.url);
            return false;
          }
          return true;
        }}
        onLoadStart={() => {
          setLoading(true);
          setTurnstile('none');
        }}
        onLoadEnd={() => setLoading(false)}
        // Stesso archivio cookie della WebView nascosta: il login vale per tutta l'app.
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        // Necessari perché la verifica Turnstile possa girare come in un browser.
        domStorageEnabled
        javaScriptEnabled
        javaScriptCanOpenWindowsAutomatically
        setSupportMultipleWindows={false}
        // In sviluppo: ispezionabile da chrome://inspect (Android) o Safari (iOS).
        webviewDebuggingEnabled={__DEV__}
      />
      {loading ? <ActivityIndicator style={styles.spinner} color={t.accent} /> : null}
      {turnstile === 'stuck' ? (
        <View style={[styles.banner, { backgroundColor: t.card, borderColor: t.border }]}>
          <Text style={[styles.bannerTitle, { color: t.text }]}>La verifica di sicurezza non si completa?</Text>
          <Text style={[styles.bannerText, { color: t.muted }]}>
            Cloudflare a volte non riesce a verificare l&apos;app. Apri questa pagina nel browser:
            lì la verifica funziona normalmente. Se non sei già connesso al forum nel browser,
            dovrai accedere anche lì.
          </Text>
          <View style={styles.bannerRow}>
            <Pressable onPress={() => setTurnstile('pending')} hitSlop={8}>
              <Text style={[styles.bannerLink, { color: t.muted }]}>Riprovo qui</Text>
            </Pressable>
            <Pressable onPress={openInBrowser} style={[styles.bannerBtn, { backgroundColor: t.accent }]}>
              <Text style={styles.bannerBtnText}>Apri nel browser</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  spinner: { position: 'absolute', top: 20, alignSelf: 'center' },
  banner: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 24,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 6,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  bannerTitle: { fontSize: 15, fontWeight: '800' },
  bannerText: { fontSize: 13, lineHeight: 18 },
  bannerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 16, marginTop: 6 },
  bannerLink: { fontWeight: '700' },
  bannerBtn: { borderRadius: 20, paddingHorizontal: 16, paddingVertical: 9 },
  bannerBtnText: { color: '#fff', fontWeight: '800' },
});
