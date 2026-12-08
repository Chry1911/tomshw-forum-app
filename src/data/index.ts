import { apiSource } from './api';
import { scrapeSource } from './scrape';
import type { ForumDataSource } from './types';

// Unico punto da cambiare per passare dallo scraping all'API ufficiale.
// Con 'api' la WebView nascosta (ScrapeBridge) non viene più montata.
export const DATA_SOURCE = 'scrape' as 'scrape' | 'api';

export const forum: ForumDataSource = DATA_SOURCE === 'api' ? apiSource : scrapeSource;

export * from './types';
