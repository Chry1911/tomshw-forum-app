import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Post } from '../data/types';
import { Avatar, Badge } from './common';
import { relTime } from './format';
import { PostBody } from './PostBody';
import { useTheme } from './theme';

export const PostCard = memo(function PostCard({ post, isOp }: { post: Post; isOp?: boolean }) {
  const t = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: t.card }]}>
      <View style={styles.head}>
        <Avatar uri={post.avatar} name={post.author} size={40} />
        <View style={styles.who}>
          <View style={styles.nameRow}>
            <Text style={[styles.author, { color: t.text }]} numberOfLines={1}>
              {post.author}
            </Text>
            {isOp ? <Badge label="AUTORE" /> : null}
          </View>
          <Text style={[styles.small, { color: t.muted }]} numberOfLines={1}>
            {[post.userTitle, relTime(post.date)].filter(Boolean).join(' · ')}
          </Text>
        </View>
        {post.position ? (
          <Text style={[styles.position, { color: t.muted }]}>{post.position}</Text>
        ) : null}
      </View>
      <PostBody nodes={post.body} />
      {post.reactions ? (
        <View style={[styles.reactions, { backgroundColor: t.cardAlt }]}>
          <Text style={[styles.small, { color: t.textSoft }]} numberOfLines={2}>
            👍 {post.reactions}
          </Text>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 8,
    marginTop: 8,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 18,
    gap: 14,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  who: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  author: { fontWeight: '700', fontSize: 15.5, flexShrink: 1 },
  small: { fontSize: 12.5 },
  position: { fontSize: 12.5, fontWeight: '600', alignSelf: 'flex-start', marginTop: 2 },
  reactions: { alignSelf: 'flex-start', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5 },
});
