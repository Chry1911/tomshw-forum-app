# Tom's HW Forum — prototipo ibrido

App Expo / React Native per forum.tomshw.it (XenForo 2.3). La lettura è **nativa**;
login e risposta usano per ora le pagine del forum in WebView.

> **Progetto non ufficiale.** Non è affiliato né approvato da Tom's Hardware Italia
> o dai suoi editori. Il nome "Tom's Hardware" e il logo (`assets/brand/`) sono dei
> rispettivi proprietari e sono inclusi solo per il prototipo: vanno sostituiti o
> autorizzati dallo staff prima di qualsiasi pubblicazione sugli store.

## Avvio

```
npm install
npx expo start
```

Poi apri il QR con **Expo Go** (Android o iOS): tutte le librerie usate sono incluse
in Expo Go, non serve una development build.

Su Windows, se PowerShell blocca gli script, usa `npm.cmd` e `npx.cmd`.

## Splash screen

- **Nativa** (`app.json`, plugin `expo-splash-screen`): martello bianco su rosso `#FB0000`.
  Si vede solo nelle build vere (`eas build` / `npx expo run:android`), non in Expo Go.
- **Animata** (`src/ui/Splash.tsx`): stessa grafica più la scritta, visibile anche in
  Expo Go. Prende il posto di quella nativa senza stacchi e sparisce quando l'indice
  del forum è caricato (`markAppReady()` in `src/app/index.tsx`).

## Come funziona

| Parte | Come | File |
|---|---|---|
| Indice, sezioni, discussioni | UI nativa (liste, card, rendering dei post) | `src/app/*`, `src/ui/*` |
| Recupero dati | WebView **nascosta** che scarica le pagine e le converte in JSON | `src/data/scrape/bridge.tsx`, `extractor.ts` |
| Login | Pagina di login vera di XenForo in WebView | `src/app/login.tsx` |
| Risposta | Editor vero di XenForo in WebView | `src/app/reply/[id].tsx` |
| Nuova discussione | Modulo vero di XenForo (prefisso, titolo, editor, allegati); a fine invio si apre la discussione nativa | `src/app/new-thread/[forumId].tsx` |
| Account, logout | Schermata nativa con contatori di notifiche e messaggi; logout con il token CSRF | `src/app/account.tsx` |
| Messaggi privati, notifiche, impostazioni | Pagine del forum in WebView; i link alle discussioni aprono le schermate native | `src/app/hybrid/[page].tsx` |

Perché una WebView nascosta e non `fetch`: il forum è dietro Cloudflare e blocca
i client HTTP non-browser (il `fetch` di React Native riceve 403). Una WebView è un
browser vero, quindi ottiene le pagine come un utente normale, senza falsificare
nulla. In più condivide i cookie con le WebView di login e risposta, quindi dopo
l'accesso anche la lettura avviene da utente loggato.

Il corpo dei messaggi non arriva all'app come HTML: l'estrattore lo converte in un
albero semplice (`RichNode` in `src/data/types.ts`) che `src/ui/PostBody.tsx`
disegna con componenti nativi: citazioni, spoiler apribili, codice, immagini,
liste, embed ed emoji.

## Passaggio all'API ufficiale

Tutta la UI dipende solo dall'interfaccia `ForumDataSource` (`src/data/types.ts`).
Quando arriva la chiave API:

1. implementa `src/data/api/index.ts` (la mappatura sugli endpoint è nei commenti);
2. imposta `DATA_SOURCE = 'api'` in `src/data/index.ts`: la WebView nascosta sparisce;
3. sostituisci le parti in WebView con schermate native: login (OAuth2 di XF 2.3),
   risposta (`POST /api/posts`), nuova discussione (`POST /api/threads`),
   messaggi privati (`/api/conversations`) e notifiche (`/api/alerts`).

La chiave "super user" non va mai messa nell'app: serve OAuth2 oppure un piccolo backend.

## Provare l'estrattore

Il contenuto di `EXTRACTOR_SOURCE` può essere incollato nella console del browser
su forum.tomshw.it, poi:

```js
await __xfx.load('1', 'thread', '/threads/1234745/', 1)
```

## Limiti noti del prototipo

- Se il forum cambia tema o markup, va aggiornato `extractor.ts` (un solo file).
- Messaggi privati e notifiche sono pagine del sito in WebView, non schermate native.
- Niente reazioni, ricerca o profili utente nativi (con l'API sono semplici).
- Gli allegati fuori dal corpo del messaggio (`.message-attachments`) non vengono ancora mostrati.
- La prima richiesta attende il caricamento della WebView nascosta (~1 s).

## Licenza

Codice sotto licenza [MIT](LICENSE). La licenza **non** copre nome e logo di
Tom's Hardware in `assets/brand/`, che restano dei rispettivi proprietari.
