import { useInfiniteQuery } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { forum, type ThreadSummary } from '../../data';
import { ErrorView, Loading } from '../../ui/common';
import { Fab } from '../../ui/Fab';
import { ForumRow } from '../../ui/ForumRow';
import { ThreadRow } from '../../ui/ThreadRow';
import { useTheme } from '../../ui/theme';
import { useSession } from '../../ui/useSession';

export default function ForumScreen() {
  const t = useTheme();
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  const forumId = Number(id);
  const session = useSession();

  const q = useInfiniteQuery({
    queryKey: ['forum', forumId],
    queryFn: ({ pageParam }) => forum.getForum(forumId, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
  });

  // Le discussioni in evidenza possono ripetersi tra le pagine: deduplico per id.
  const threads = useMemo(() => {
    const seen = new Set<number>();
    const out: ThreadSummary[] = [];
    q.data?.pages.forEach((p) =>
      p.items.forEach((th) => {
        if (!seen.has(th.id)) {
          seen.add(th.id);
          out.push(th);
        }
      }),
    );
    return out;
  }, [q.data]);

  const first = q.data?.pages[0];
  const name = first?.title || title || 'Forum';

  return (
    <>
      <Stack.Screen options={{ title: name }} />
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <FlatList
          data={threads}
          keyExtractor={(th) => String(th.id)}
          renderItem={({ item }) => <ThreadRow thread={item} />}
          ListHeaderComponent={
            <View>
              <View style={[styles.hero, { backgroundColor: t.card, borderBottomColor: t.border }]}>
                <View style={[styles.heroBar, { backgroundColor: t.accent }]} />
                <Text style={[styles.heroTitle, { color: t.text }]}>{name}</Text>
                <Text style={[styles.heroMeta, { color: t.muted }]}>
                  {first?.totalPages ?? 1} pagine di discussioni
                </Text>
              </View>
              {first?.subforums.length ? (
                <View style={styles.subs}>
                  <Text style={[styles.label, { color: t.muted }]}>SOTTOSEZIONI</Text>
                  {first.subforums.map((f, i) => (
                    <ForumRow key={f.id} forum={f} first={i === 0} last={i === first.subforums.length - 1} />
                  ))}
                  <Text style={[styles.label, { color: t.muted }]}>DISCUSSIONI</Text>
                </View>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            <Text style={[styles.empty, { color: t.muted }]}>Nessuna discussione.</Text>
          }
          onEndReached={() => q.hasNextPage && !q.isFetching && q.fetchNextPage({ cancelRefetch: false })}
          removeClippedSubviews={false}
          onEndReachedThreshold={0.6}
          ListFooterComponent={
            <View style={{ paddingBottom: 100 }}>
              {q.isFetchingNextPage ? <ActivityIndicator style={styles.footer} color={t.accent} /> : null}
            </View>
          }
          refreshControl={
            <RefreshControl
              refreshing={q.isRefetching && !q.isFetchingNextPage}
              onRefresh={() => void q.refetch()}
              tintColor={t.accent}
              colors={[t.accent]}
            />
          }
        />
      )}
      {first?.canPost ? (
        <Fab
          label="＋  Nuova discussione"
          onPress={() => router.push({ pathname: '/new-thread/[forumId]', params: { forumId: String(forumId) } })}
        />
      ) : first && !session.data?.loggedIn ? (
        <Fab label="Accedi per scrivere" secondary onPress={() => router.push('/login')} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  hero: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 16,
    gap: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  heroBar: { width: 28, height: 4, borderRadius: 2, marginBottom: 8 },
  heroTitle: { fontSize: 24, fontWeight: '800', lineHeight: 29 },
  heroMeta: { fontSize: 13 },
  subs: { paddingBottom: 4 },
  label: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 8,
  },
  empty: { textAlign: 'center', padding: 32 },
  footer: { padding: 24 },
});
