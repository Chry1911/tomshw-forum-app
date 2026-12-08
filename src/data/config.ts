export const BASE_URL = 'https://forum.tomshw.it';

export function absoluteUrl(href: string | undefined | null): string | undefined {
  if (!href) return undefined;
  if (href.startsWith('//')) return 'https:' + href;
  if (/^https?:/i.test(href) || href.startsWith('data:')) return href;
  return BASE_URL + (href.startsWith('/') ? href : '/' + href);
}

/** URL "corto" per id: XenForo reindirizza all'URL canonico con lo slug. */
export const urls = {
  index: () => `${BASE_URL}/`,
  forum: (id: number, page = 1) => `${BASE_URL}/forums/${id}/${page > 1 ? `page-${page}` : ''}`,
  thread: (id: number, page = 1) => `${BASE_URL}/threads/${id}/${page > 1 ? `page-${page}` : ''}`,
  reply: (threadId: number) => `${BASE_URL}/threads/${threadId}/reply`,
  login: () => `${BASE_URL}/login/`,
  newThread: (forumId: number) => `${BASE_URL}/forums/${forumId}/post-thread`,
  conversations: () => `${BASE_URL}/conversations/`,
  newConversation: () => `${BASE_URL}/conversations/add`,
  alerts: () => `${BASE_URL}/account/alerts`,
  account: () => `${BASE_URL}/account/`,
  logout: (csrf: string) => `${BASE_URL}/logout/?t=${encodeURIComponent(csrf)}`,
};
