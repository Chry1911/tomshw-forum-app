import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import type { ForumNode } from '../data/types';
import { relTime } from './format';
import { useTheme } from './theme';

/** Riga di sezione, pensata per stare in un gruppo con angoli arrotondati. */
export function ForumRow({
  forum,
  first,
  last,
}: {
  forum: ForumNode;
  first?: boolean;
  last?: boolean;
}) {
  const t = useTheme();
  const corners: ViewStyle = {
    borderTopLeftRadius: first ? 14 : 0,
    borderTopRightRadius: first ? 14 : 0,
    borderBottomLeftRadius: last ? 14 : 0,
    borderBottomRightRadius: last ? 14 : 0,
  };
  return (
    <Pressable
      onPress={() =>
        router.push({ pathname: '/forum/[id]', params: { id: String(forum.id), title: forum.title } })
      }
      style={({ pressed }) => [styles.row, corners, { backgroundColor: pressed ? t.cardAlt : t.card }]}
    >
      <View style={[styles.icon, { backgroundColor: forum.unread ? t.accent : t.cardAlt }]}>
        <Text style={[styles.iconText, { color: forum.unread ? '#fff' : t.muted }]}>
          {forum.title.replace(/[^A-Za-zÀ-ÿ0-9]/g, '').slice(0, 1).toUpperCase()}
        </Text>
      </View>
      <View style={[styles.main, !last && { borderBottomColor: t.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: t.text }]} numberOfLines={1}>
            {forum.title}
          </Text>
          {forum.messages ? (
            <Text style={[styles.count, { color: t.muted }]}>{forum.messages}</Text>
          ) : null}
        </View>
        {forum.last?.title ? (
          <Text style={[styles.last, { color: t.textSoft }]} numberOfLines={1}>
            {forum.last.title}
          </Text>
        ) : null}
        <Text style={[styles.meta, { color: t.muted }]} numberOfLines={1}>
          {forum.last?.user
            ? `${forum.last.user} · ${relTime(forum.last.date)}`
            : (forum.description ?? `${forum.threads ?? ''} discussioni`)}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 12, paddingLeft: 14 },
  icon: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  iconText: { fontSize: 16, fontWeight: '800' },
  main: { flex: 1, gap: 2, paddingVertical: 12, paddingRight: 14, marginLeft: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 16, fontWeight: '700' },
  count: { fontSize: 11.5, fontWeight: '600' },
  last: { fontSize: 13.5 },
  meta: { fontSize: 12 },
});
