// WebView "ripulita" per le parti ibride (login, editor di risposta):
// nasconde header, navigazione, footer e pubblicità del sito.
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { WebView, type WebViewNavigation } from 'react-native-webview';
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

export function ForumWebView({
  url,
  onNavigate,
}: {
  url: string;
  onNavigate?: (nav: WebViewNavigation) => void;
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
