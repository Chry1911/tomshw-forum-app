import { urls } from '../config';
import type { Category, ForumDataSource, ForumPage, ThreadPage } from '../types';
import { getLastSession, load } from './bridge';

export const scrapeSource: ForumDataSource = {
  getIndex: () => load<Category[]>('index', urls.index()),
  getForum: (id, page) => load<ForumPage>('forum', urls.forum(id, page), page),
  getThread: (id, page) => load<ThreadPage>('thread', urls.thread(id, page), page),
  // Ogni pagina scaricata aggiorna già la sessione (data-logged-in di XenForo).
  async getSession() {
    const known = getLastSession();
    if (known) return known;
    await load('index', urls.index());
    return getLastSession() ?? { loggedIn: false };
  },
};
