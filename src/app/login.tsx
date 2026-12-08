import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useRef } from 'react';
import { forum } from '../data';
import { urls } from '../data/config';
import { ForumWebView } from '../ui/ForumWebView';
import { SESSION_KEY } from '../ui/useSession';

// Login ibrido: usa il modulo vero di XenForo (incluse verifica in due passaggi
// e captcha, che restano all'utente). Quando XenForo ci porta fuori da /login,
// il login è riuscito: i cookie sono già condivisi con la WebView nascosta.
export default function LoginScreen() {
  const qc = useQueryClient();
  const done = useRef(false);
  return (
    <ForumWebView
      url={urls.login()}
      onNavigate={(nav) => {
        if (done.current || nav.loading || nav.url.includes('/login')) return;
        done.current = true;
        // Rilegge subito la sessione: quella in memoria è ancora quella da ospite.
        forum
          .refreshSession()
          .then((s) => qc.setQueryData(SESSION_KEY, s))
          .catch(() => {})
          .finally(() => qc.invalidateQueries());
        router.back();
      }}
    />
  );
}
