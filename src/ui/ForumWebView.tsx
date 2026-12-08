// WebView "ripulita" per le parti ibride (login, editor, messaggi privati, notifiche):
// nasconde header, navigazione, footer e pubblicità del sito.
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import { BASE_URL } from '../data/config';
import { openLink } from './links';
import { useTheme } from './theme';

const HIDE_CHROME = `
(function () {
  var css = '.p-header, .p-navSticky, .p-nav, .p-sectionLinks, .p-breadcrumbs, .p-footer,' +
    ' .customads, .p-title-pageAction, .u-bottomFixer, .p-staffBar { display: none !important; }' +
    ' .p-body-inner { padding-top: 8px !important; }';
  var s = document.createElement('style');
  s.textContent = css;
  (document.head || document.documentElement).appendChild(s);
})();
true;
`;

// Pagine di discussione "pure": /threads/slug.123/, /threads/123/page-2, /threads/x.1/post-9
// (non /reply, /post-thread, /watch... che sono azioni da completare nella WebView).
const THREAD_PAGE = /^\/threads\/(?:[^/]*\.)?\d+\/?(?:page-\d+|post-\d+|latest|unread)?\/?(?:[?#].*)?$/;

export function ForumWebView({
  url,
  onNavigate,
  openThreadsNatively,
}: {
  url: string;
  onNavigate?: (nav: WebViewNavigation) => void;
  /** Se true, i link alle discussioni aprono le schermate native e i link esterni il browser. */
  openThreadsNatively?: boolean;
}) {
  const t = useTheme();
  const [loading, setLoading] = useState(true);
  return (
    <View style={styles.flex}>
      <WebView
        source={{ uri: url }}
        style={[styles.flex, { backgroundColor: t.bg }]}
        injectedJavaScript={HIDE_CHROME}
        onNavigationStateChange={onNavigate}
        onShouldStartLoadWithRequest={(req) => {
          if (!openThreadsNatively || req.isTopFrame === false) return true;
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
        onLoadStart={() => setLoading(true)}
        onLoadEnd={() => setLoading(false)}
        // Stesso archivio cookie della WebView nascosta: il login vale per tutta l'app.
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
      />
      {loading ? <ActivityIndicator style={styles.spinner} color={t.accent} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  spinner: { position: 'absolute', top: 20, alignSelf: 'center' },
});
