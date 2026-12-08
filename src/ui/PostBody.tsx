// Renderer nativo per RichNode[]: testo, citazioni, spoiler, codice, immagini, embed.
import { Image } from 'expo-image';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type TextStyle } from 'react-native';
import type { RichNode } from '../data/types';
import { openLink } from './links';
import { useReading } from './reading';
import { useTheme, type Theme } from './theme';

type El = Exclude<RichNode, string>;

const BLOCK_TAGS = new Set<El['tag']>([
  'quote', 'code', 'spoiler', 'embed', 'img', 'ul', 'ol', 'li', 'p', 'h', 'hr', 'div',
]);

const isBlock = (n: RichNode): boolean =>
  typeof n !== 'string' && (BLOCK_TAGS.has(n.tag) || !!n.children?.some(isBlock));

const isBlank = (n: RichNode) => (typeof n === 'string' ? n.trim() === '' : n.tag === 'br');

/** Toglie spazi e <br> all'inizio e alla fine di una riga di testo. */
function trimRun(run: RichNode[]): RichNode[] {
  let a = 0;
  let b = run.length;
  while (a < b && isBlank(run[a])) a++;
  while (b > a && isBlank(run[b - 1])) b--;
  const out = run.slice(a, b);
  if (typeof out[0] === 'string') out[0] = out[0].trimStart();
  const last = out.length - 1;
  if (typeof out[last] === 'string') out[last] = (out[last] as string).trimEnd();
  return out;
}

/** Stili tipografici calcolati una volta per post in base a tema e dimensione testo. */
type Typo = { t: Theme; body: TextStyle; small: TextStyle; mono: TextStyle; heading: TextStyle };
const TypoCtx = createContext<Typo | null>(null);
const useTypo = () => useContext(TypoCtx)!;

export function PostBody({ nodes }: { nodes: RichNode[] }) {
  const t = useTheme();
  const { scale } = useReading();
  const size = 16.5 * scale;
  const typo: Typo = {
    t,
    body: { fontSize: size, lineHeight: Math.round(size * 1.62), color: t.text, letterSpacing: 0.1 },
    small: { fontSize: 13 * scale, lineHeight: Math.round(13 * scale * 1.4) },
    mono: { fontFamily: 'monospace', fontSize: 13.5 * scale, lineHeight: Math.round(13.5 * scale * 1.5) },
    heading: { fontSize: size * 1.2, lineHeight: Math.round(size * 1.6), fontWeight: '700' },
  };
  return (
    <TypoCtx.Provider value={typo}>
      <Blocks nodes={nodes} />
    </TypoCtx.Provider>
  );
}

function Blocks({ nodes, style }: { nodes: RichNode[]; style?: TextStyle }) {
  const { body } = useTypo();
  const out: ReactNode[] = [];
  let run: RichNode[] = [];
  const flush = () => {
    const trimmed = trimRun(run);
    if (trimmed.length) {
      out.push(
        <Text key={out.length} style={[body, style]}>
          {trimmed.map((n, i) => (
            <Inline key={i} node={n} />
          ))}
        </Text>,
      );
    }
    run = [];
  };
  for (const n of nodes) {
    if (isBlock(n)) {
      flush();
      out.push(<Block key={out.length} node={n as El} />);
    } else {
      run.push(n);
    }
  }
  flush();
  return <View style={styles.blocks}>{out}</View>;
}

function Inline({ node }: { node: RichNode }): ReactNode {
  const { t, mono } = useTypo();
  if (typeof node === 'string') return node;
  const kids = node.children?.map((c, i) => <Inline key={i} node={c} />);
  switch (node.tag) {
    case 'br':
      return '\n';
    case 'b':
      return <Text style={styles.bold}>{kids}</Text>;
    case 'i':
      return <Text style={styles.italic}>{kids}</Text>;
    case 'u':
      return <Text style={styles.underline}>{kids}</Text>;
    case 's':
      return <Text style={styles.strike}>{kids}</Text>;
    case 'a':
      return (
        <Text style={[styles.link, { color: t.link }]} onPress={() => openLink(node.href)}>
          {kids}
        </Text>
      );
    case 'smilie':
      return node.title ?? '';
    case 'icode':
      return (
        <Text style={[mono, { backgroundColor: t.cardAlt, color: t.accent }]}> {node.text} </Text>
      );
    default:
      return kids;
  }
}

function Block({ node }: { node: El }) {
  const { t, small, mono, heading, body } = useTypo();
  const kids = node.children ?? [];
  switch (node.tag) {
    case 'quote':
      return <Quote node={node} />;
    case 'spoiler':
      return <Spoiler node={node} />;
    case 'code':
      return (
        <View style={[styles.code, { backgroundColor: t.codeBg }]}>
          <Text style={[styles.codeLang, { color: '#8D929B' }]}>{node.lang || 'Codice'}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Text selectable style={[mono, { color: t.codeText }]}>
              {node.text}
            </Text>
          </ScrollView>
        </View>
      );
    case 'img':
      return <AutoImage uri={node.src} />;
    case 'embed':
      return (
        <Pressable
          onPress={() => openLink(node.href)}
          style={({ pressed }) => [
            styles.embed,
            { borderColor: t.border, backgroundColor: pressed ? t.border : t.cardAlt },
          ]}
        >
          <View style={[styles.embedIcon, { backgroundColor: t.accent }]}>
            <Text style={styles.embedIconText}>▶</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.bold, body, { fontSize: 14.5 }]} numberOfLines={2}>
              {node.title ?? 'Contenuto incorporato'}
            </Text>
            <Text style={[small, { color: t.muted }]} numberOfLines={1}>
              {hostOf(node.href)}
            </Text>
          </View>
        </Pressable>
      );
    case 'hr':
      return <View style={[styles.hr, { backgroundColor: t.border }]} />;
    case 'h':
      return <Blocks nodes={kids} style={heading} />;
    case 'ul':
    case 'ol': {
      const items = kids.filter((k) => typeof k !== 'string' || k.trim());
      return (
        <View style={styles.list}>
          {items.map((k, i) => (
            <View key={i} style={styles.li}>
              <Text style={[body, styles.bullet, { color: t.accent }]}>
                {node.tag === 'ol' ? `${i + 1}.` : '•'}
              </Text>
              <View style={{ flex: 1 }}>
                <Blocks nodes={typeof k !== 'string' && k.tag === 'li' ? (k.children ?? []) : [k]} />
              </View>
            </View>
          ))}
        </View>
      );
    }
    case 'a':
      // Link che contiene blocchi (tipicamente un'immagine cliccabile).
      return (
        <Pressable onPress={() => openLink(node.href)}>
          <Blocks nodes={kids} />
        </Pressable>
      );
    default:
      return <Blocks nodes={kids} />;
  }
}

// ── Altezze stabili ───────────────────────────────────────────────────────────
// La FlatList smonta i messaggi fuori schermo e li ricrea quando ci torni. Se un
// messaggio, ricreato, ha un'altezza diversa da quella misurata la prima volta
// (immagine che riparte da 16:9, citazione che si ri-misura, spoiler richiuso),
// la lista salta e i messaggi si sovrappongono. Per questo lo stato visivo vive
// fuori dai componenti: legato al nodo (gli oggetti restano gli stessi nella
// cache di react-query) o all'URL dell'immagine.
const openState = new WeakMap<El, boolean>();
const imageRatios = new Map<string, number>();

function useNodeToggle(node: El): [boolean, () => void] {
  const [open, setOpen] = useState(() => openState.get(node) ?? false);
  const toggle = () =>
    setOpen((o) => {
      openState.set(node, !o);
      return !o;
    });
  return [open, toggle];
}

/** Stima deterministica della "lunghezza" di un contenuto, senza misurarlo. */
function weight(nodes: RichNode[]): number {
  let w = 0;
  for (const n of nodes) {
    if (typeof n === 'string') w += n.length;
    else if (n.tag === 'br') w += 45;
    else if (n.tag === 'img' || n.tag === 'embed' || n.tag === 'code') w += 400;
    else w += weight(n.children ?? []) + (n.tag === 'quote' ? 120 : 0);
  }
  return w;
}

const QUOTE_COLLAPSED = 190;
const QUOTE_LONG = 420; // circa 6-7 righe di testo

function Quote({ node }: { node: El }) {
  const { t, small } = useTypo();
  const [expanded, toggle] = useNodeToggle(node);
  // Decisione presa dal contenuto, non da una misura: stessa altezza a ogni rimontaggio.
  const long = weight(node.children ?? []) > QUOTE_LONG;
  const clip = long && !expanded;
  return (
    <View style={[styles.quote, { backgroundColor: t.quoteBg, borderLeftColor: t.quote }]}>
      {node.title ? (
        <View style={[styles.quoteHead, { backgroundColor: t.quoteTitleBg }]}>
          <Text style={[small, styles.bold, { color: t.quote }]}>{node.title} ha scritto:</Text>
        </View>
      ) : null}
      <View style={[styles.quoteBody, clip && { height: QUOTE_COLLAPSED, overflow: 'hidden' }]}>
        <Blocks nodes={node.children ?? []} style={{ color: t.textSoft }} />
      </View>
      {long ? (
        <Pressable onPress={toggle} style={styles.quoteMore} hitSlop={6}>
          <Text style={[small, styles.bold, { color: t.quote }]}>
            {expanded ? 'Riduci ▴' : 'Mostra tutta la citazione ▾'}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Spoiler({ node }: { node: El }) {
  const { t, body } = useTypo();
  const [open, toggle] = useNodeToggle(node);
  return (
    <View style={[styles.spoiler, { borderColor: t.border, backgroundColor: t.cardAlt }]}>
      <Pressable onPress={toggle} style={styles.spoilerHead}>
        <Text style={[body, styles.bold, { fontSize: 14.5 }]}>
          {open ? '▾' : '▸'}  Spoiler{node.title && node.title !== 'Spoiler' ? `: ${node.title}` : ''}
        </Text>
      </Pressable>
      {open ? (
        <View style={styles.spoilerBody}>
          <Blocks nodes={node.children ?? []} />
        </View>
      ) : null}
    </View>
  );
}

function AutoImage({ uri }: { uri?: string }) {
  const { t } = useTypo();
  // Proporzioni ricordate per URL: un'immagine già vista si ricrea subito alla misura giusta.
  const [ratio, setRatio] = useState(() => (uri && imageRatios.get(uri)) || 16 / 9);
  if (!uri) return null;
  return (
    <Pressable onPress={() => openLink(uri)}>
      <Image
        source={{ uri }}
        // Altezza limitata via proporzioni (tra 3:4 e 3:1), non con maxHeight: con
        // width 100% + aspectRatio + maxHeight Yoga può calcolare altezze incoerenti.
        style={[styles.image, { aspectRatio: ratio, backgroundColor: t.cardAlt }]}
        contentFit="contain"
        transition={200}
        onLoad={(e) => {
          const { width, height } = e.source;
          if (!width || !height) return;
          const r = Math.min(Math.max(width / height, 0.75), 3);
          imageRatios.set(uri, r);
          // Ignora variazioni minime: evitano un secondo ricalcolo dell'altezza della cella.
          if (Math.abs(r - ratio) > 0.02) setRatio(r);
        }}
      />
    </Pressable>
  );
}

function hostOf(href?: string) {
  const m = href?.match(/^https?:\/\/([^/]+)/);
  return m ? m[1].replace(/^www\./, '') : (href ?? '');
}

const styles = StyleSheet.create({
  blocks: { gap: 12 },
  bold: { fontWeight: '700' },
  italic: { fontStyle: 'italic' },
  underline: { textDecorationLine: 'underline' },
  strike: { textDecorationLine: 'line-through' },
  link: { textDecorationLine: 'underline' },
  quote: { borderLeftWidth: 3, borderRadius: 8, overflow: 'hidden' },
  quoteHead: { paddingHorizontal: 12, paddingVertical: 6 },
  quoteBody: { paddingHorizontal: 12, paddingVertical: 10 },
  quoteMore: { paddingHorizontal: 12, paddingBottom: 10 },
  code: { borderRadius: 10, padding: 12, gap: 6 },
  codeLang: { fontSize: 10.5, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  spoiler: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 10, overflow: 'hidden' },
  spoilerHead: { paddingHorizontal: 12, paddingVertical: 10 },
  spoilerBody: { paddingHorizontal: 12, paddingBottom: 12 },
  embed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: 12,
  },
  embedIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  embedIconText: { color: '#fff', fontSize: 13 },
  image: { width: '100%', borderRadius: 10 },
  hr: { height: StyleSheet.hairlineWidth, marginVertical: 6 },
  list: { gap: 6 },
  li: { flexDirection: 'row', gap: 10 },
  bullet: { fontWeight: '700', minWidth: 14 },
});
