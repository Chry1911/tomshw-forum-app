import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { forum } from '../data';
import { Avatar, ErrorView, Loading } from '../ui/common';
import { ForumRow } from '../ui/ForumRow';
import { HeaderButton } from '../ui/HeaderButton';
import { markAppReady } from '../ui/Splash';
import { useTheme } from '../ui/theme';
import { useSession } from '../ui/useSession';

const LOGO = require('../../assets/brand/tomshw-512.png');

export default function IndexScreen() {
  const t = useTheme();
  const q = useQuery({ queryKey: ['index'], queryFn: () => forum.getIndex() });
  const session = useSession();

  useEffect(() => {
    if (!q.isPending) markAppReady();
  }, [q.isPending]);

  const headerTitle = () => (
    <View style={styles.brand}>
      <Image source={LOGO} style={styles.logo} />
      <View>
        <Text style={[styles.brandTop, { color: t.muted }]}>{"TOM'S HARDWARE"}</Text>
        <Text style={[styles.brandName, { color: t.headerText }]}>Forum</Text>
      </View>
    </View>
  );

  const unread = (session.data?.unreadAlerts ?? 0) + (session.data?.unreadConversations ?? 0);
  const headerRight = () =>
    session.data?.loggedIn ? (
      <Pressable onPress={() => router.push('/account')} hitSlop={8} style={styles.user}>
        <Avatar uri={session.data.avatar} name={session.data.username ?? '?'} size={32} />
        {unread ? (
          <View style={[styles.dot, { backgroundColor: t.accent, borderColor: t.header }]}>
            <Text style={styles.dotText}>{unread > 9 ? '9+' : unread}</Text>
          </View>
        ) : null}
      </Pressable>
    ) : (
      <HeaderButton label="Accedi" filled onPress={() => router.push('/login')} />
    );

  return (
    <>
      <Stack.Screen options={{ title: 'Forum', headerTitle, headerRight }} />
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <SectionList
          sections={q.data.map((c) => ({
            key: String(c.id),
            title: c.title,
            description: c.description,
            data: c.forums,
          }))}
          keyExtractor={(f) => String(f.id)}
          renderItem={({ item, index, section }) => (
            <ForumRow forum={item} first={index === 0} last={index === section.data.length - 1} />
          )}
          renderSectionHeader={({ section }) => (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: t.text }]}>{section.title}</Text>
              {section.description ? (
                <Text style={[styles.sectionDesc, { color: t.muted }]}>{section.description}</Text>
              ) : null}
            </View>
          )}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={q.isRefetching}
              onRefresh={() => void q.refetch()}
              tintColor={t.accent}
              colors={[t.accent]}
            />
          }
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 32, height: 32, borderRadius: 8 },
  brandTop: { fontSize: 9.5, fontWeight: '800', letterSpacing: 1.2 },
  brandName: { fontSize: 19, fontWeight: '800', marginTop: -2 },
  user: { paddingHorizontal: 4 },
  dot: {
    position: 'absolute',
    top: -4,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotText: { color: '#fff', fontSize: 9.5, fontWeight: '900' },
  content: { paddingBottom: 32 },
  section: { paddingHorizontal: 18, paddingTop: 22, paddingBottom: 8, gap: 2 },
  sectionTitle: { fontSize: 20, fontWeight: '800' },
  sectionDesc: { fontSize: 13 },
});
