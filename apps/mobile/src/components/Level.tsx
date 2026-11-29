import { StyleSheet, View } from 'react-native';
import { theme } from '../theme';

/**
 * The one brand shape: four segments, one per rubric level. Decorative on its own, so a number
 * or level name is always written beside it.
 */
export function LevelMark({ value }: { value: number | null | undefined }) {
  const filled =
    value === null || value === undefined ? 0 : Math.min(4, Math.max(1, Math.round(value)));
  return (
    <View style={s.row} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[1, 2, 3, 4].map((n) => (
        <View key={n} style={[s.cell, n <= filled && s.on]} />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 2 },
  cell: {
    width: 13,
    height: 10,
    borderRadius: 1,
    borderWidth: 1,
    borderColor: theme.color.control,
  },
  on: { backgroundColor: theme.color.primary, borderColor: theme.color.primary },
});
