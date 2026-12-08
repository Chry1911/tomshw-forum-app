import { useInfiniteQuery } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { forum, type Post } from '../../data';
import { ErrorView, Loading, Prefix } from '../../ui/common';
import { HeaderButton, HeaderButtons } from '../../ui/HeaderButton';
import { PostCard } from '../../ui/PostCard';
import { useReading } from '../../ui/reading';
import { useTheme } from '../../ui/theme';

type Row = { kind: 'post'; post: Post } | { kind: 'page'; page: number; total: number };

export default function ThreadScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { scale, cycleScale } = useReading();
  const params = useLocalSearchParams<{ id: string; title?: string; page?: string; author?: string }>();
  const threadId = Number(params.id);
  const startPage = Math.max(1, Number(params.page) || 1);

  // Si parte da una pagina qualsiasi (es. l'ultima) e si scorre in entrambe le direzioni.
  const q = useInfiniteQuery({
    queryKey: ['thread', threadId, startPage],
    queryFn: ({ pageParam }) => forum.getThread(threadId, pageParam),
    initialPageParam: startPage,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    getPreviousPageParam: (first) => (first.page > 1 ? first.page - 1 : undefined),
  });

  const first = q.data?.pages[0];
  const last = q.data?.pages[q.data.pages.length - 1];
  const totalPages = last?.totalPages ?? 1;
  const onLastPage = !!last && last.page >= totalPages;

  // Autore della discussione: dal primo messaggio se abbiamo pagina 1, altrimenti dalla lista.
  const opAuthor = q.data?.pages.find((p) => p.page === 1)?.items[0]?.author ?? params.author;

  // Messaggi intervallati da separatori di pagina, per orientarsi nelle discussioni lunghe.
  const rows = useMemo(() => {
    const seen = new Set<number>();
    const out: Row[] = [];
    q.data?.pages.forEach((p, i) => {
      if (i > 0 || p.page > 1) out.push({ kind: 'page', page: p.page, total: p.totalPages });
      p.items.forEach((post) => {
        if (!seen.has(post.id)) {
          seen.add(post.id);
          out.push({ kind: 'post', post });
        }
      });
    });
    return out;
  }, [q.data]);

  const headerRight = () => (
    <HeaderButtons>
      <HeaderButton label={`Aa ${Math.round(scale * 100)}%`} onPress={cycleScale} />
      {!onLastPage && last ? (
        <HeaderButton label="Ultima ⇥" onPress={() => router.setParams({ page: String(totalPages) })} />
      ) : null}
    </HeaderButtons>
  );

  return (
    <>
      <Stack.Screen options={{ title: '', headerRight }} />
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r) => (r.kind === 'post' ? `p${r.post.id}` : `g${r.page}`)}
          renderItem={({ item }) =>
            item.kind === 'post' ? (
              <PostCard post={item.post} isOp={!!opAuthor && item.post.author === opAuthor} />
            ) : (
              <View style={styles.pageSep}>
                <View style={[styles.pageLine, { backgroundColor: t.border }]} />
                <Text style={[styles.pageText, { color: t.muted }]}>
                  PAGINA {item.page} DI {item.total}
                </Text>
                <View style={[styles.pageLine, { backgroundColor: t.border }]} />
              </View>
            )
          }
          ListHeaderComponent={
            <View>
              <View style={[styles.hero, { backgroundColor: t.card }]}>
                <Prefix label={first?.prefix} />
                <Text style={[styles.title, { color: t.text }]}>{first?.title || params.title}</Text>
                <Text style={[styles.heroMeta, { color: t.muted }]}>
                  {opAuthor ? `di ${opAuthor} · ` : ''}
                  {totalPages} {totalPages === 1 ? 'pagina' : 'pagine'}
                </Text>
              </View>
              {q.hasPreviousPage ? (
                <Pressable
                  onPress={() => !q.isFetching && q.fetchPreviousPage({ cancelRefetch: false })}
                  style={[styles.more, { backgroundColor: t.card }]}
                >
                  {q.isFetchingPreviousPage ? (
                    <ActivityIndicator color={t.accent} />
                  ) : (
                    <Text style={[styles.moreText, { color: t.link }]}>
                      ↑ Messaggi precedenti (pagina {(first?.page ?? 2) - 1})
                    </Text>
                  )}
                </Pressable>
              ) : null}
            </View>
          }
          onEndReached={() => {
            // cancelRefetch: false → una richiesta già in corso non viene annullata e ripetuta
            // (onEndReached può scattare più volte prima che isFetchingNextPage si aggiorni).
            if (q.hasNextPage && !q.isFetching) q.fetchNextPage({ cancelRefetch: false });
          }}
          onEndReachedThreshold={0.5}
          // Quando si caricano le pagine precedenti, resta fermo sul messaggio che stavi leggendo.
          maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
          // Su Android il clipping nativo con celle di altezza variabile causa sovrapposizioni.
          removeClippedSubviews={false}
          initialNumToRender={6}
          maxToRenderPerBatch={6}
          windowSize={9}
          ListFooterComponent={
            <View style={{ paddingBottom: insets.bottom + 96 }}>
              {q.isFetchingNextPage ? <ActivityIndicator style={styles.footer} color={t.accent} /> : null}
              {!q.hasNextPage ? (
                <View style={styles.endBox}>
                  <View style={[styles.endDot, { backgroundColor: t.accent }]} />
                  <Text style={[styles.end, { color: t.muted }]}>Sei in fondo alla discussione</Text>
                </View>
              ) : null}
            </View>
          }
        />
      )}
      {last?.canReply ? (
        <Pressable
          onPress={() => router.push({ pathname: '/reply/[id]', params: { id: String(threadId) } })}
          style={({ pressed }) => [
            styles.fab,
            { backgroundColor: t.accent, bottom: insets.bottom + 20, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Text style={styles.fabText}>✎  Rispondi</Text>
        </Pressable>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 18, gap: 8 },
  title: { fontSize: 23, fontWeight: '800', lineHeight: 29 },
  heroMeta: { fontSize: 13 },
  more: { marginHorizontal: 8, marginTop: 8, borderRadius: 14, padding: 14, alignItems: 'center' },
  moreText: { fontWeight: '700' },
  pageSep: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingTop: 22, paddingBottom: 12 },
  pageLine: { flex: 1, height: StyleSheet.hairlineWidth },
  pageText: { fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  footer: { padding: 24 },
  endBox: { alignItems: 'center', gap: 8, paddingTop: 28 },
  endDot: { width: 6, height: 6, borderRadius: 3 },
  end: { fontSize: 12.5 },
  fab: {
    position: 'absolute',
    right: 18,
    paddingHorizontal: 22,
    paddingVertical: 15,
    borderRadius: 30,
    elevation: 6,
    shadowColor: '#FB0000',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  fabText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
