import { useQueryClient } from '@tanstack/react-query';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { forum } from '../data';
import { Avatar } from '../ui/common';
import { useTheme } from '../ui/theme';
import { SESSION_KEY, useSession } from '../ui/useSession';
import type { HybridPage } from './hybrid/[page]';

export default function AccountScreen() {
  const t = useTheme();
  const qc = useQueryClient();
  const session = useSession();
  const [busy, setBusy] = useState(false);
  const s = session.data;

  // Contatori aggiornati ogni volta che si torna su questa schermata.
  useFocusEffect(
    useCallback(() => {
      forum.refreshSession().then((fresh) => qc.setQueryData(SESSION_KEY, fresh)).catch(() => {});
    }, [qc]),
  );

  const open = (page: HybridPage) => router.push({ pathname: '/hybrid/[page]', params: { page } });

  const logout = () =>
    Alert.alert('Esci', 'Vuoi uscire dal tuo account Tom’s Hardware?', [
      { text: 'Annulla', style: 'cancel' },
      {
        text: 'Esci',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            const fresh = await forum.logout();
            qc.setQueryData(SESSION_KEY, fresh);
            qc.invalidateQueries();
            router.dismissTo('/');
          } catch (e) {
            Alert.alert('Uscita non riuscita', e instanceof Error ? e.message : String(e));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);

  if (!s?.loggedIn) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: 'Account' }} />
        <Text style={{ color: t.muted }}>Non hai effettuato l&apos;accesso.</Text>
        <Pressable onPress={() => router.replace('/login')} style={[styles.cta, { backgroundColor: t.accent }]}>
          <Text style={styles.ctaText}>Accedi</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Account' }} />
      <View style={[styles.profile, { backgroundColor: t.card }]}>
        <Avatar uri={s.avatar} name={s.username ?? '?'} size={64} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.name, { color: t.text }]}>{s.username}</Text>
          <Text style={{ color: t.muted }}>Connesso a forum.tomshw.it</Text>
        </View>
      </View>

      <Group>
        <Row icon="🔔" label="Notifiche" badge={s.unreadAlerts} onPress={() => open('alerts')} />
        <Row icon="✉️" label="Messaggi privati" badge={s.unreadConversations} onPress={() => open('conversations')} />
        <Row icon="✏️" label="Nuovo messaggio privato" onPress={() => open('new-conversation')} last />
      </Group>

      <Group>
        <Row icon="⚙️" label="Impostazioni account" onPress={() => open('account')} last />
      </Group>

      <Group>
        <Row label={busy ? 'Uscita in corso…' : 'Esci'} danger onPress={busy ? undefined : logout} last right={busy ? <ActivityIndicator color={t.accent} /> : null} />
      </Group>
    </ScrollView>
  );
}

function Group({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return <View style={[styles.group, { backgroundColor: t.card }]}>{children}</View>;
}

function Row({
  icon,
  label,
  badge,
  onPress,
  last,
  danger,
  right,
}: {
  icon?: string;
  label: string;
  badge?: number;
  onPress?: () => void;
  last?: boolean;
  danger?: boolean;
  right?: React.ReactNode;
}) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { backgroundColor: t.cardAlt }]}>
      {icon ? <Text style={styles.icon}>{icon}</Text> : null}
      <View style={[styles.rowMain, !last && { borderBottomColor: t.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
        <Text style={[styles.rowLabel, { color: danger ? t.accent : t.text }]}>{label}</Text>
        {badge ? (
          <View style={[styles.badge, { backgroundColor: t.accent }]}>
            <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
          </View>
        ) : null}
        {right ?? (danger ? null : <Text style={[styles.chevron, { color: t.muted }]}>›</Text>)}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: 12, gap: 14, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  cta: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 24 },
  ctaText: { color: '#fff', fontWeight: '800' },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 14 },
  name: { fontSize: 20, fontWeight: '800' },
  group: { borderRadius: 14, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 14 },
  icon: { fontSize: 18, width: 26 },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 15, paddingRight: 14, marginLeft: 6 },
  rowLabel: { flex: 1, fontSize: 16, fontWeight: '600' },
  badge: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  chevron: { fontSize: 22, marginTop: -2 },
});
