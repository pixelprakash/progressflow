import { View } from 'react-native';
import { theme } from '../theme';

/** The ProgressFlow mark: four steps, the last still open. */
export function BrandMark({ size = 24 }: { size?: number }) {
  const unit = size / 26;
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2.5 * unit, height: size }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {[8, 14, 20, 26].map((h, i) => (
        <View
          key={h}
          style={{
            width: 9 * unit,
            height: h * unit,
            borderRadius: 1.5,
            ...(i < 3
              ? { backgroundColor: theme.color.primary }
              : { borderWidth: 1.5, borderColor: theme.color.primary }),
          }}
        />
      ))}
    </View>
  );
}
