import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import { urls } from '../../data/config';
import { ForumWebView } from '../../ui/ForumWebView';

// Risposta ibrida: editor completo di XenForo (citazioni, allegati, anteprima).
// Dopo l'invio XenForo reindirizza al messaggio pubblicato: lì chiudiamo e
// ricarichiamo la discussione. Con l'API diventerà una schermata nativa (POST /api/posts).
export default function ReplyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const qc = useQueryClient();
  const done = useRef(false);
  return (
    <ForumWebView
      url={urls.reply(Number(id))}
      // Risposta pubblicata dal browser di sistema (verifica Cloudflare): ricarica e chiudi.
      onBrowserClosed={() => {
        qc.invalidateQueries({ queryKey: ['thread', Number(id)] });
        router.back();
      }}
      onNavigate={(nav) => {
        if (done.current || nav.loading || nav.url.includes('/reply')) return;
        if (!/\/(threads|posts)\//.test(nav.url)) return;
        done.current = true;
        qc.invalidateQueries({ queryKey: ['thread', Number(id)] });
        router.back();
      }}
    />
  );
}
