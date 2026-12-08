import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { BASE_URL } from '../data/config';

/** Link interni al forum -> schermate native; tutto il resto -> browser in-app. */
export function openLink(href?: string) {
  if (!href) return;
  if (href.startsWith(BASE_URL)) {
    const path = href.slice(BASE_URL.length);
    const thread = path.match(/^\/threads\/(?:[^/]*\.)?(\d+)\/?(?:page-(\d+))?/);
    if (thread) {
      router.push({ pathname: '/thread/[id]', params: { id: thread[1], page: thread[2] ?? '1' } });
      return;
    }
    const forum = path.match(/^\/forums\/(?:[^/]*\.)?(\d+)/);
    if (forum) {
      router.push({ pathname: '/forum/[id]', params: { id: forum[1] } });
      return;
    }
  }
  WebBrowser.openBrowserAsync(href);
}
