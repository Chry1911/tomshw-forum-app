// Modelli indipendenti dalla sorgente dati: sia lo scraper HTML sia la futura
// API REST di XenForo devono restituire questi tipi, così la UI non cambia.

export type LastActivity = {
  threadId?: number;
  title?: string;
  date?: number; // unix seconds
  user?: string;
};

export type ForumNode = {
  id: number;
  title: string;
  description?: string;
  threads?: string;
  messages?: string;
  unread: boolean;
  last?: LastActivity;
};

export type Category = {
  id: number;
  title: string;
  description?: string;
  forums: ForumNode[];
};

export type ThreadSummary = {
  id: number;
  title: string;
  prefix?: string;
  author: string;
  avatar?: string;
  startDate?: number;
  replies?: string;
  views?: string;
  lastDate?: number;
  lastUser?: string;
  sticky: boolean;
  locked: boolean;
  unread: boolean;
};

export type Paged<T> = {
  items: T[];
  page: number;
  totalPages: number;
};

export type ForumPage = Paged<ThreadSummary> & {
  title: string;
  subforums: ForumNode[];
  canPost: boolean; // l'utente può aprire nuove discussioni in questa sezione
};

/** Contenuto di un messaggio, già semplificato: niente HTML da interpretare nell'app. */
export type RichNode =
  | string
  | {
      tag:
        | 'br' | 'hr' | 'b' | 'i' | 'u' | 's' | 'a' | 'img' | 'smilie' | 'icode'
        | 'quote' | 'code' | 'spoiler' | 'embed' | 'ul' | 'ol' | 'li' | 'p' | 'h' | 'div';
      children?: RichNode[];
      href?: string;
      src?: string;
      title?: string;
      text?: string;
      lang?: string;
    };

export type Post = {
  id: number;
  author: string;
  authorId?: number;
  avatar?: string;
  userTitle?: string;
  date?: number;
  position?: string; // "#12"
  body: RichNode[];
  reactions?: string;
};

export type ThreadPage = Paged<Post> & {
  title: string;
  prefix?: string;
  forumId?: number;
  canReply: boolean;
};

export type Session = {
  loggedIn: boolean;
  username?: string;
  avatar?: string;
  csrf?: string;
  unreadConversations?: number;
  unreadAlerts?: number;
};

export interface ForumDataSource {
  getIndex(): Promise<Category[]>;
  getForum(forumId: number, page: number): Promise<ForumPage>;
  getThread(threadId: number, page: number): Promise<ThreadPage>;
  getSession(): Promise<Session>;
  /** Rilegge lo stato di login e i contatori (notifiche, messaggi). */
  refreshSession(): Promise<Session>;
  logout(): Promise<Session>;
}
