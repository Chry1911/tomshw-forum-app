import { useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { forum } from '../../data';
import { urls } from '../../data/config';
import { ForumWebView } from '../../ui/ForumWebView';
import { SESSION_KEY } from '../../ui/useSession';

// Pagine del forum mostrate in WebView finché non c'è l'API: messaggi privati,
// notifiche, impostazioni. I link alle discussioni si aprono nelle schermate native.
const PAGES = {
  conversations: { title: 'Messaggi privati', url: urls.conversations },
  'new-conversation': { title: 'Nuovo messaggio', url: urls.newConversation },
  alerts: { title: 'Notifiche', url: urls.alerts },
  account: { title: 'Il mio account', url: urls.account },
} as const;

export type HybridPage = keyof typeof PAGES;

export default function HybridScreen() {
  const { page } = useLocalSearchParams<{ page: HybridPage }>();
  const qc = useQueryClient();
  const def = PAGES[page] ?? PAGES.account;

  // Aprendo notifiche o messaggi i contatori si azzerano: riallinea i badge all'uscita.
  useEffect(
    () => () => {
      forum.refreshSession().then((s) => qc.setQueryData(SESSION_KEY, s)).catch(() => {});
    },
    [qc],
  );

  return (
    <>
      <Stack.Screen options={{ title: def.title }} />
      <ForumWebView url={def.url()} openThreadsNatively />
    </>
  );
}
