// WebView invisibile usata come "motore" per scaricare le pagine del forum.
// È un browser vero (stesso user-agent e cookie delle WebView di login e
// risposta), quindi niente header contraffatti. Le pagine vengono scaricate
// con fetch same-origin dentro la WebView e trasformate in JSON da EXTRACTOR_SOURCE.
import { StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { BASE_URL } from '../config';
import type { Session } from '../types';
import { EXTRACTOR_SOURCE } from './extractor';

export type PageKind = 'index' | 'forum' | 'thread' | 'session';

type Pending = { resolve: (v: unknown) => void; reject: (e: Error) => void };

const TIMEOUT_MS = 30_000;
// Interfaccia minima: evita i generici problematici del tipo WebView.
type WebHandle = { injectJavaScript(js: string): void; reload(): void };
let web: WebHandle | null = null;
let ready = false;
let readyWaiters: (() => void)[] = [];
const pending = new Map<string, Pending>();
let seq = 0;

let lastSession: Session | undefined;
const sessionListeners = new Set<(s: Session) => void>();

export const getLastSession = () => lastSession;
export function onSession(fn: (s: Session) => void) {
  sessionListeners.add(fn);
  return () => {
    sessionListeners.delete(fn);
  };
}

function whenReady() {
  return ready ? Promise.resolve() : new Promise<void>((r) => readyWaiters.push(r));
}

export function load<T>(kind: PageKind, url: string, page = 1): Promise<T> {
  const id = String(++seq);
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('Il forum non risponde. Controlla la connessione e riprova.'));
    }, TIMEOUT_MS);
    pending.set(id, {
      resolve: (v) => {
        clearTimeout(timer);
        resolve(v as T);
      },
      reject: (e) => {
        clearTimeout(timer);
        reject(e);
      },
    });
    whenReady().then(() => {
      const call = [id, kind, url].map((s) => JSON.stringify(s)).join(', ');
      web?.injectJavaScript(`window.__xfx && window.__xfx.load(${call}, ${page}); true;`);
    });
  });
}

type BridgeMessage =
  | { type: 'ready' }
  | { type: 'result'; id: string; ok: true; data: unknown; session: Session }
  | { type: 'result'; id: string; ok: false; error: string };

function onMessage(e: WebViewMessageEvent) {
  let msg: BridgeMessage;
  try {
    msg = JSON.parse(e.nativeEvent.data);
  } catch {
    return;
  }
  if (msg.type === 'ready') {
    ready = true;
    readyWaiters.forEach((r) => r());
    readyWaiters = [];
    return;
  }
  const p = pending.get(msg.id);
  if (!p) return;
  pending.delete(msg.id);
  if (msg.ok) {
    lastSession = msg.session;
    sessionListeners.forEach((fn) => fn(msg.session));
    p.resolve(msg.data);
  } else {
    const hint = msg.error.includes('403')
      ? ' (accesso negato dal forum: possibile blocco anti-bot)'
      : msg.error.includes('404')
        ? ' (pagina inesistente o riservata)'
        : '';
    p.reject(new Error(msg.error + hint));
  }
}

export function ScrapeBridge() {
  return (
    <View pointerEvents="none" style={styles.hidden}>
      <WebView
        ref={(r) => {
          web = r as unknown as WebHandle | null;
        }}
        // Pagina leggerissima sull'origine del forum: serve solo come contesto
        // same-origin per i fetch, non viene mai mostrata.
        source={{ uri: `${BASE_URL}/robots.txt` }}
        onLoadStart={() => {
          ready = false;
        }}
        onLoadEnd={() => web?.injectJavaScript(EXTRACTOR_SOURCE)}
        onMessage={onMessage}
        onContentProcessDidTerminate={() => web?.reload()}
        onRenderProcessGone={() => web?.reload()}
        sharedCookiesEnabled
        javaScriptEnabled
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0, left: -10, top: -10 },
});
