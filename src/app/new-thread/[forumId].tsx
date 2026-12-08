import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import { BASE_URL, urls } from '../../data/config';
import { ForumWebView } from '../../ui/ForumWebView';

// Nuova discussione ibrida: modulo completo di XenForo (prefisso, titolo, editor,
// allegati, sondaggio). Dopo la pubblicazione XenForo reindirizza alla discussione
// creata: chiudiamo la WebView e la apriamo nella schermata nativa.
export default function NewThreadScreen() {
  const { forumId } = useLocalSearchParams<{ forumId: string }>();
  const qc = useQueryClient();
  const done = useRef(false);
  return (
    <ForumWebView
      url={urls.newThread(Number(forumId))}
      // Discussione creata dal browser di sistema (verifica Cloudflare): ricarica la sezione.
      onBrowserClosed={() => {
        qc.invalidateQueries({ queryKey: ['forum', Number(forumId)] });
        router.back();
      }}
      onNavigate={(nav) => {
        if (done.current || nav.loading || !nav.url.startsWith(BASE_URL)) return;
        const m = nav.url.slice(BASE_URL.length).match(/^\/threads\/(?:[^/]*\.)?(\d+)\/?(?:[?#].*)?$/);
        if (!m) return;
        done.current = true;
        qc.invalidateQueries({ queryKey: ['forum', Number(forumId)] });
        router.replace({ pathname: '/thread/[id]', params: { id: m[1] } });
      }}
    />
  );
}
