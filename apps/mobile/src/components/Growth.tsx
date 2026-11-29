import { StyleSheet, View } from 'react-native';
import { theme } from '../theme';
import { Text } from './Type';

export interface GrowthRow {
  key: string;
  name: string;
  /** Marks oldest first; null where this criterion was not marked on that piece. */
  values: (number | null)[];
  /** "Developing → Proficient", already worded. */
  change: string;
  /** The same data for a screen reader. */
  spoken: string;
}

const MAX_COLUMNS = 8;

/**
 * Growth as one labelled row per criterion: a column per piece, filled to its level. Rows never
 * overlap and never rely on colour to be told apart.
 */
export function Growth({ rows }: { rows: GrowthRow[] }) {
  return (
    <View>
      {rows.map((r) => (
        <View key={r.key} style={s.row} accessible accessibilityLabel={r.spoken}>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{r.name}</Text>
            <Text style={s.change}>{r.change}</Text>
          </View>
          <View style={s.cols}>
            {r.values.slice(-MAX_COLUMNS).map((v, i) => (
              <View key={i} style={s.col}>
                {[4, 3, 2, 1].map((n) => (
                  <View key={n} style={[s.cell, v !== null && n <= Math.round(v) && s.on]} />
                ))}
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.md,
    paddingVertical: theme.space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.color.border,
  },
  name: { fontSize: theme.font.body, fontWeight: '600', color: theme.color.text },
  change: { fontSize: theme.font.support, color: theme.color.textMuted },
  cols: { flexDirection: 'row', gap: 4 },
  col: { gap: 2 },
  cell: { width: 11, height: 9, borderRadius: 1, backgroundColor: theme.color.sunken },
  on: { backgroundColor: theme.color.primary },
});
