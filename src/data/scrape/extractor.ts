// Script iniettato nella WebView nascosta (vedi bridge.tsx).
// Gira dentro un browser vero sull'origine del forum: scarica le pagine con
// fetch same-origin (cookie di login inclusi), le analizza con DOMParser e
// restituisce JSON all'app. Selettori per XenForo 2.3 / tema di forum.tomshw.it.
//
// È una stringa e non una funzione perché Hermes, in release, non conserva il
// sorgente delle funzioni (fn.toString() non funziona). Niente template literal
// qui dentro. Per provarlo in un browser: incolla il contenuto nella console di
// forum.tomshw.it ed esegui  await __xfx.load('t', 'index', '/', 1)

export const EXTRACTOR_SOURCE = String.raw`
(function () {
  if (window.__xfx) {
    // Già iniettato (es. onLoadEnd ripetuto): basta riconfermare.
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage('{"type":"ready"}');
    return;
  }
  var clean = function (s) { return (s || '').replace(/\s+/g, ' ').trim(); };
  var abs = function (h) {
    if (!h) return undefined;
    try { return new URL(h, location.origin).href; } catch (e) { return h; }
  };
  var idFrom = function (href, kind) {
    var m = (href || '').match(new RegExp('/' + kind + '/(?:[^/]*\\.)?(\\d+)'));
    return m ? Number(m[1]) : undefined;
  };
  var ts = function (el) {
    var t = el && el.getAttribute('data-timestamp');
    return t ? Number(t) : undefined;
  };
  var q = function (el, sel) { return el ? el.querySelector(sel) : null; };
  var qa = function (el, sel) { return el ? Array.prototype.slice.call(el.querySelectorAll(sel)) : []; };
  var txt = function (el) { return clean(el && el.textContent) || undefined; };
  var avatar = function (el) { var img = q(el, 'img'); return img ? abs(img.getAttribute('src')) : undefined; };
  var pairs = function (el) {
    var out = {};
    qa(el, 'dl.pairs').forEach(function (dl) {
      var k = txt(q(dl, 'dt'));
      if (k) out[k] = txt(q(dl, 'dd'));
    });
    return out;
  };
  var pageInfo = function (doc, fallback) {
    var nav = q(doc, '.pageNav-main');
    if (!nav) return { page: fallback, totalPages: 1 };
    var cur = Number(txt(q(nav, '.pageNav-page--current'))) || fallback;
    var total = cur;
    qa(nav, '.pageNav-page').forEach(function (p) { total = Math.max(total, Number(txt(p)) || 0); });
    return { page: cur, totalPages: total };
  };
  var compact = function (arr) { return arr.filter(function (x) { return !!x; }); };

  function node(el) {
    var link = q(el, '.node-title a');
    var id = idFrom(link && link.getAttribute('href'), 'forums');
    if (!id) return null;
    var stats = pairs(q(el, '.node-stats') || q(el, '.node-statsMeta'));
    var extra = q(el, '.node-extra');
    var last = q(extra, '.node-extra-title');
    return {
      id: id,
      title: txt(link),
      description: txt(q(el, '.node-description')),
      threads: stats['Discussioni'],
      messages: stats['Messaggi'],
      unread: el.classList.contains('node--unread'),
      last: last ? {
        threadId: idFrom(last.getAttribute('href'), 'threads'),
        title: clean(last.getAttribute('title') || last.textContent),
        date: ts(q(extra, 'time')),
        user: txt(q(extra, '.node-extra-user'))
      } : undefined
    };
  }

  function index(doc) {
    return qa(doc, '.block--category').map(function (b) {
      var head = q(b, '.block-header');
      var a = q(head, 'a');
      var m = ((a && a.getAttribute('href')) || '').match(/\.(\d+)$/);
      return {
        id: m ? Number(m[1]) : 0,
        title: txt(a) || '',
        description: txt(q(head, '.block-desc')),
        forums: compact(qa(b, '.node--depth2').map(node))
      };
    });
  }

  function threadItem(el) {
    var link = q(el, '.structItem-title a[data-tp-primary]') || qa(el, '.structItem-title a').pop();
    var m = el.className.match(/js-threadListItem-(\d+)/);
    var id = (m && Number(m[1])) || idFrom(link && link.getAttribute('href'), 'threads');
    if (!link || !id) return null;
    var dd = qa(q(el, '.structItem-cell--meta'), 'dd').map(txt);
    var latest = q(el, '.structItem-cell--latest');
    var has = function (c) { return !!q(el, '.structItem-status--' + c); };
    return {
      id: id,
      title: txt(link) || '',
      prefix: txt(q(el, '.structItem-title .label')),
      author: el.getAttribute('data-author') || txt(q(el, '.structItem-parts .username')) || '',
      avatar: avatar(q(el, '.structItem-cell--icon:not(.structItem-cell--iconEnd)')),
      startDate: ts(q(el, '.structItem-startDate time')),
      replies: dd[0],
      views: dd[1],
      lastDate: ts(q(latest, 'time')),
      lastUser: txt(q(latest, '.username')),
      sticky: has('sticky'),
      locked: has('locked'),
      unread: el.classList.contains('is-unread')
    };
  }

  function forum(doc, page) {
    var r = pageInfo(doc, page);
    r.title = txt(q(doc, 'h1.p-title-value')) || '';
    r.subforums = compact(qa(doc, '.node--forum').map(node));
    r.items = compact(qa(doc, '.structItem--thread').map(threadItem));
    // Il pulsante "Crea discussione" compare anche agli ospiti: conta solo da loggati.
    r.canPost = !!q(doc, 'a[href$="/post-thread"]') && session(doc).loggedIn;
    return r;
  }

  // HTML del messaggio -> albero RichNode (vedi types.ts), renderizzato con
  // componenti nativi da PostBody.tsx.
  var INLINE = { B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', S: 's', STRIKE: 's', DEL: 's' };
  var SKIP = /customads|bbCodeBlock-expandLink|js-selectToQuoteEnd|bbCodeSpoiler-button/;
  function kids(el) {
    var out = [];
    Array.prototype.forEach.call(el ? el.childNodes : [], function (c) {
      var r = rich(c);
      if (Array.isArray(r)) out.push.apply(out, r); else if (r !== null && r !== undefined) out.push(r);
    });
    return out;
  }
  function rich(n) {
    if (n.nodeType === 3) return n.nodeValue.replace(/\s+/g, ' ');
    if (n.nodeType !== 1) return null;
    var tag = n.tagName, cls = n.className && n.className.baseVal === undefined ? n.className : '';
    if (tag === 'SCRIPT' || tag === 'NOSCRIPT' || tag === 'STYLE' || SKIP.test(cls)) return null;
    if (tag === 'BR') return { tag: 'br' };
    if (tag === 'HR') return { tag: 'hr' };
    if (INLINE[tag]) return { tag: INLINE[tag], children: kids(n) };
    if (tag === 'A') return { tag: 'a', href: abs(n.getAttribute('href')), children: kids(n) };
    if (tag === 'IMG') {
      if (/smilie/.test(cls)) return { tag: 'smilie', title: n.getAttribute('alt') || '' };
      return { tag: 'img', src: abs(n.getAttribute('data-src') || n.getAttribute('src')) };
    }
    if (tag === 'IFRAME') return { tag: 'embed', href: abs(n.getAttribute('src')) };
    if (tag === 'CODE' && /bbCodeInline/.test(cls)) return { tag: 'icode', text: n.textContent };
    if (/bbCodeBlock--quote/.test(cls)) {
      return { tag: 'quote', title: n.getAttribute('data-quote') || undefined,
        children: kids(q(n, '.bbCodeBlock-expandContent') || q(n, '.bbCodeBlock-content')) };
    }
    if (/bbCodeBlock--code/.test(cls)) {
      return { tag: 'code', lang: txt(q(n, '.bbCodeBlock-title')),
        text: (q(n, 'code') || q(n, 'pre') || n).textContent.replace(/\n$/, '') };
    }
    if (/bbCodeSpoiler/.test(cls) && !/bbCodeSpoiler-/.test(cls)) {
      return { tag: 'spoiler', title: txt(q(n, '.bbCodeSpoiler-button-title')) || 'Spoiler',
        children: kids(q(n, '.bbCodeSpoiler-content .bbCodeBlock-content') || q(n, '.bbCodeSpoiler-content')) };
    }
    if (/bbCodeBlock--unfurl/.test(cls)) {
      return { tag: 'embed', href: abs(n.getAttribute('data-url')), title: txt(q(n, '.contentRow-header')) };
    }
    if (n.hasAttribute('data-s9e-mediaembed')) {
      var f = q(n, 'iframe');
      return { tag: 'embed', href: abs((f && (f.getAttribute('data-s9e-mediaembed-src') || f.getAttribute('src'))) || n.getAttribute('data-s9e-mediaembed-src')), title: n.getAttribute('data-s9e-mediaembed') };
    }
    if (tag === 'UL' || tag === 'OL' || tag === 'LI' || tag === 'P') return { tag: tag.toLowerCase(), children: kids(n) };
    if (/^H[1-6]$/.test(tag)) return { tag: 'h', children: kids(n) };
    if (tag === 'DIV' || tag === 'TABLE' || tag === 'TR' || tag === 'BLOCKQUOTE' || tag === 'PRE') return { tag: 'div', children: kids(n) };
    return kids(n); // span, font, ecc.: tengo solo il contenuto
  }

  function post(el) {
    var id = Number((el.getAttribute('data-content') || '').replace('post-', ''));
    var body = q(el, '.bbWrapper');
    if (!id || !body) return null;
    var name = q(el, '.message-name a') || q(el, '.message-name .username');
    var pos = qa(el, '.message-attribution-opposite a').map(txt)
      .filter(function (t) { return /^#\d+/.test(t || ''); })[0];
    return {
      id: id,
      author: el.getAttribute('data-author') || txt(name) || '',
      authorId: idFrom(name && name.getAttribute('href'), 'members'),
      avatar: avatar(q(el, '.message-avatar')),
      userTitle: txt(q(el, '.message-userTitle')),
      date: ts(q(el, '.message-attribution-main time')),
      position: pos,
      body: kids(body),
      reactions: txt(q(el, '.reactionsBar .reactionsBar-link'))
    };
  }

  function thread(doc, page) {
    var r = pageInfo(doc, page);
    var h1 = q(doc, 'h1.p-title-value');
    r.prefix = txt(q(h1, '.label'));
    qa(h1, '.label, .label-append').forEach(function (x) { x.remove(); });
    r.title = txt(h1) || '';
    r.forumId = compact(qa(doc, '.p-breadcrumbs a').map(function (a) {
      return idFrom(a.getAttribute('href'), 'forums');
    })).pop();
    // Il quick reply compare anche agli ospiti: serve anche il login.
    r.canReply = !!q(doc, 'form.js-quickReply') && session(doc).loggedIn;
    r.items = compact(qa(doc, 'article.message--post').map(post));
    return r;
  }

  function session(doc) {
    var html = doc.documentElement;
    var logged = html.getAttribute('data-logged-in') === 'true';
    if (!logged) return { loggedIn: false };
    var u = q(doc, '.p-navgroup-link--user');
    var badge = function (sel) {
      var el = q(doc, sel);
      return el ? Number(el.getAttribute('data-badge')) || 0 : 0;
    };
    return {
      loggedIn: true,
      username: txt(q(u, '.p-navgroup-linkText')),
      avatar: avatar(u),
      // Token CSRF della sessione: serve per il logout (/logout/?t=...).
      csrf: html.getAttribute('data-csrf') || undefined,
      unreadConversations: badge('.p-navgroup-link--conversations'),
      unreadAlerts: badge('.p-navgroup-link--alerts')
    };
  }

  // 'session': scarica una pagina e restituisce solo lo stato di login (usato per il logout).
  var parsers = { index: index, forum: forum, thread: thread, session: session };
  var send = function (msg) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(msg));
    return msg;
  };

  window.__xfx = {
    load: async function (reqId, kind, url, page) {
      try {
        var res = await fetch(url, { credentials: 'include', headers: { Accept: 'text/html' } });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        var doc = new DOMParser().parseFromString(await res.text(), 'text/html');
        return send({
          type: 'result', id: reqId, ok: true,
          data: parsers[kind](doc, page), session: session(doc)
        });
      } catch (e) {
        return send({ type: 'result', id: reqId, ok: false, error: String((e && e.message) || e) });
      }
    }
  };
  send({ type: 'ready' });
})();
true;
`;
