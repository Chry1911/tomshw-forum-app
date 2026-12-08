import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from './theme';

const AVATAR_COLORS = ['#FB0000', '#1474B8', '#F27C0D', '#08910C', '#7B3FE4', '#0E9AA7', '#C2185B'];

export function Avatar({ uri, name, size = 40 }: { uri?: string; name: string; size?: number }) {
  const t = useTheme();
  const style = { width: size, height: size, borderRadius: size / 2 };
  if (uri) return <Image source={{ uri }} style={[style, { backgroundColor: t.cardAlt }]} transition={120} />;
  // Come XenForo: iniziale su colore derivato dal nome.
  const color = AVATAR_COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length];
  return (
    <View style={[style, styles.fallback, { backgroundColor: color }]}>
      <Text style={[styles.initial, { fontSize: size * 0.45 }]}>{name.slice(0, 1).toUpperCase()}</Text>
    </View>
  );
}

export function Loading() {
  const t = useTheme();
  return (
    <View style={styles.center}>
      <ActivityIndicator color={t.accent} size="large" />
    </View>
  );
}

export function ErrorView({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const t = useTheme();
  return (
    <View style={styles.center}>
      <Text style={[styles.errTitle, { color: t.text }]}>Impossibile caricare</Text>
      <Text style={{ color: t.muted, textAlign: 'center' }}>
        {error instanceof Error ? error.message : 'Qualcosa è andato storto.'}
      </Text>
      <Pressable onPress={onRetry} style={[styles.button, { backgroundColor: t.accent }]}>
        <Text style={styles.buttonText}>Riprova</Text>
      </Pressable>
    </View>
  );
}

export function Prefix({ label }: { label?: string }) {
  const t = useTheme();
  if (!label) return null;
  return (
    <View style={[styles.prefix, { backgroundColor: t.accentSoft }]}>
      <Text style={[styles.prefixText, { color: t.accent }]}>{label}</Text>
    </View>
  );
}

export function Badge({ label, color }: { label: string; color?: string }) {
  const t = useTheme();
  const c = color ?? t.accent;
  return (
    <View style={[styles.badge, { borderColor: c }]}>
      <Text style={[styles.badgeText, { color: c }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { alignItems: 'center', justifyContent: 'center' },
  initial: { color: '#fff', fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  errTitle: { fontSize: 17, fontWeight: '700' },
  button: { marginTop: 8, paddingHorizontal: 22, paddingVertical: 11, borderRadius: 22 },
  buttonText: { color: '#fff', fontWeight: '700' },
  prefix: { borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2, alignSelf: 'flex-start' },
  prefixText: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 },
  badge: { borderWidth: 1, borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1 },
  badgeText: { fontSize: 9.5, fontWeight: '800', letterSpacing: 0.5 },
});
