import { urls } from '../config';
import type { Category, ForumDataSource, ForumPage, Session, ThreadPage } from '../types';
import { getLastSession, load } from './bridge';

export const scrapeSource: ForumDataSource = {
  getIndex: () => load<Category[]>('index', urls.index()),
  getForum: (id, page) => load<ForumPage>('forum', urls.forum(id, page), page),
  getThread: (id, page) => load<ThreadPage>('thread', urls.thread(id, page), page),
  // Ogni pagina scaricata aggiorna già la sessione (data-logged-in di XenForo).
  async getSession() {
    return getLastSession() ?? this.refreshSession();
  },
  refreshSession: () => load<Session>('session', urls.index()),
  async logout() {
    const csrf = (getLastSession() ?? (await this.refreshSession())).csrf;
    if (!csrf) return { loggedIn: false };
    // GET con il token CSRF: XenForo cancella i cookie di sessione e reindirizza all'indice.
    // I cookie sono condivisi, quindi anche le WebView di login e risposta risultano disconnesse.
    return load<Session>('session', urls.logout(csrf));
  },
};
