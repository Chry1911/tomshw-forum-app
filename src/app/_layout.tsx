import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { DATA_SOURCE } from '../data';
import { onSession, ScrapeBridge } from '../data/scrape/bridge';
import { ReadingProvider } from '../ui/reading';
import { AnimatedSplash } from '../ui/Splash';
import { useTheme } from '../ui/theme';
import { SESSION_KEY } from '../ui/useSession';

// La splash nativa resta finché non è montata quella animata (stesso rosso):
// AnimatedSplash la nasconde e resta finché l'indice non è pronto (index.tsx).
SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ fade: false, duration: 0 });

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
});

export default function RootLayout() {
  const t = useTheme();

  // Ogni pagina scaricata dice se l'utente è loggato: teniamo aggiornata la sessione.
  useEffect(() => onSession((s) => queryClient.setQueryData(SESSION_KEY, s)), []);

  return (
    <QueryClientProvider client={queryClient}>
      <ReadingProvider>
        <StatusBar style={t.scheme === 'dark' ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: t.header },
            headerTintColor: t.headerText,
            headerTitleStyle: { fontWeight: '700' },
            contentStyle: { backgroundColor: t.bg },
            headerBackButtonDisplayMode: 'minimal',
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="login" options={{ presentation: 'modal', title: 'Accedi' }} />
          <Stack.Screen name="reply/[id]" options={{ presentation: 'modal', title: 'Rispondi' }} />
          <Stack.Screen name="new-thread/[forumId]" options={{ presentation: 'modal', title: 'Nuova discussione' }} />
          <Stack.Screen name="account" options={{ title: 'Account' }} />
        </Stack>
        {DATA_SOURCE === 'scrape' ? <ScrapeBridge /> : null}
        <AnimatedSplash />
      </ReadingProvider>
    </QueryClientProvider>
  );
}
