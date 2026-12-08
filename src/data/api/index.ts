// Sorgente dati basata sulla REST API di XenForo 2 (https://xenforo.com/docs/dev/rest-api/).
// Da completare quando lo staff fornirà una chiave API. Attivala in src/data/index.ts.
//
// Mappatura prevista:
//   getIndex   -> GET /api/nodes/flattened   (raggruppa per parent_node_id le Category)
//   getForum   -> GET /api/forums/{id}/threads?page=N  (+ /api/forums/{id} per titolo)
//   getThread  -> GET /api/threads/{id}/posts?page=N
//                 Post.body: convertire post.message (BBCode) in RichNode[] con un
//                 piccolo parser BBCode, oppure message_parsed (HTML) con un parser HTML.
//   getSession -> GET /api/me   (refreshSession idem; logout: revoca del token OAuth)
//   nuove discussioni -> POST /api/threads { node_id, title, message }
//   messaggi privati  -> GET/POST /api/conversations, /api/conversation-messages
//   notifiche         -> GET /api/alerts
//   risposta   -> POST /api/posts  { thread_id, message }  (rende inutile la WebView)
//
// Autenticazione: header XF-Api-Key. Con una "user key" serve XF-Api-User;
// per il login dei singoli utenti la soluzione corretta è OAuth2 (XF 2.3) oppure
// un piccolo backend che custodisce la super key (mai metterla nell'app).
import { BASE_URL } from '../config';
import type { ForumDataSource } from '../types';

const API_KEY = process.env.EXPO_PUBLIC_XF_API_KEY;

async function api<T>(path: string): Promise<T> {
  if (!API_KEY) throw new Error('EXPO_PUBLIC_XF_API_KEY non impostata');
  const res = await fetch(`${BASE_URL}/api${path}`, { headers: { 'XF-Api-Key': API_KEY } });
  if (!res.ok) throw new Error(`API ${res.status} su ${path}`);
  return res.json() as Promise<T>;
}

const todo = (what: string): never => {
  throw new Error(`apiSource.${what} non ancora implementato`);
};

export const apiSource: ForumDataSource = {
  getIndex: async () => todo('getIndex'),
  getForum: async () => todo('getForum'),
  getThread: async () => todo('getThread'),
  refreshSession: async () => todo('refreshSession'),
  logout: async () => todo('logout'),
  async getSession() {
    const me = await api<{ me?: { username: string; avatar_urls?: Record<string, string> } }>('/me');
    return { loggedIn: !!me.me, username: me.me?.username, avatar: me.me?.avatar_urls?.m };
  },
};
