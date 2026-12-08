import { Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './theme';

/** Pulsante flottante in basso a destra (Rispondi, Nuova discussione, Accedi…). */
export function Fab({ label, onPress, secondary }: { label: string; onPress: () => void; secondary?: boolean }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.fab,
        {
          bottom: insets.bottom + 20,
          opacity: pressed ? 0.85 : 1,
          backgroundColor: secondary ? t.card : t.accent,
          borderColor: secondary ? t.accent : 'transparent',
        },
      ]}
    >
      <Text style={[styles.text, { color: secondary ? t.accent : '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 18,
    paddingHorizontal: 22,
    paddingVertical: 15,
    borderRadius: 30,
    borderWidth: 1.5,
    elevation: 6,
    shadowColor: '#FB0000',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  text: { fontWeight: '800', fontSize: 15 },
});
