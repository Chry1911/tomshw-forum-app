import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ThreadSummary } from '../data/types';
import { Avatar, Prefix } from './common';
import { relTime } from './format';
import { useTheme } from './theme';

export const ThreadRow = memo(function ThreadRow({ thread }: { thread: ThreadSummary }) {
  const t = useTheme();
  const flags = [thread.sticky ? '📌' : '', thread.locked ? '🔒' : ''].join(' ').trim();
  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: '/thread/[id]',
          params: { id: String(thread.id), title: thread.title, author: thread.author },
        })
      }
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: pressed ? t.cardAlt : t.card, borderBottomColor: t.border },
      ]}
    >
      <View style={[styles.unreadBar, { backgroundColor: thread.unread ? t.unread : 'transparent' }]} />
      <Avatar uri={thread.avatar} name={thread.author} size={40} />
      <View style={styles.main}>
        {thread.prefix || flags ? (
          <View style={styles.tags}>
            <Prefix label={thread.prefix} />
            {flags ? <Text style={styles.flags}>{flags}</Text> : null}
          </View>
        ) : null}
        <Text
          style={[
            styles.title,
            { color: thread.unread ? t.text : t.textSoft, fontWeight: thread.unread ? '700' : '600' },
          ]}
          numberOfLines={3}
        >
          {thread.title}
        </Text>
        <Text style={[styles.meta, { color: t.muted }]} numberOfLines={1}>
          {thread.author}
          {thread.lastDate ? `  ·  ${relTime(thread.lastDate)}` : ''}
          {thread.lastUser && thread.lastUser !== thread.author ? ` da ${thread.lastUser}` : ''}
        </Text>
      </View>
      <View style={[styles.replies, { backgroundColor: t.cardAlt }]}>
        <Text style={[styles.repliesNum, { color: t.text }]}>{thread.replies ?? '0'}</Text>
        <Text style={[styles.repliesLabel, { color: t.muted }]}>risp.</Text>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 14,
    paddingRight: 14,
    paddingLeft: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  unreadBar: { position: 'absolute', left: 0, top: 14, bottom: 14, width: 3, borderRadius: 2 },
  main: { flex: 1, gap: 5 },
  tags: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  flags: { fontSize: 11 },
  title: { fontSize: 16, lineHeight: 21.5 },
  meta: { fontSize: 12.5 },
  replies: {
    minWidth: 44,
    alignItems: 'center',
    borderRadius: 10,
    paddingVertical: 5,
    paddingHorizontal: 6,
  },
  repliesNum: { fontSize: 13.5, fontWeight: '700' },
  repliesLabel: { fontSize: 9.5 },
});
