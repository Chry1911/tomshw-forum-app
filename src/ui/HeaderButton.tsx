import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from './theme';

export function HeaderButton({ label, onPress, filled }: { label: string; onPress: () => void; filled?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} hitSlop={8}>
      {({ pressed }) => (
        <View
          style={[
            styles.btn,
            filled ? { backgroundColor: t.accent } : { backgroundColor: t.cardAlt },
            pressed && { opacity: 0.6 },
          ]}
        >
          <Text style={[styles.text, { color: filled ? '#fff' : t.headerText }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function HeaderButtons({ children }: { children: React.ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  btn: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  text: { fontSize: 13, fontWeight: '700' },
});
