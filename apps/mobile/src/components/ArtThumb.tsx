import { Image, StyleSheet, View } from 'react-native';
import type { DimensionValue } from 'react-native';
import type { Page, Submission } from '../domain';
import { theme } from '../theme';
import { Icon } from './ui';
import { Text } from './Type';

/** The newest photographed page among these pieces of work, if any. */
export function latestPage(submissions: Submission[]): Page | undefined {
  let best: Submission | undefined;
  for (const x of submissions)
    if (x.pages.length > 0 && (!best || x.createdAt > best.createdAt)) best = x;
  return best?.pages[0];
}

/**
 * A child's work as a picture in a list. `cover` identifies a class at a glance; anywhere the
 * picture stands for one child's work it is `contain`, so nothing of it is cut off. With no
 * photograph yet, a paper mount holds the place.
 */
export function ArtThumb({
  uri,
  width = '100%',
  height,
  fit = 'contain',
  placeholder,
}: {
  uri?: string;
  width?: DimensionValue;
  height: number;
  fit?: 'cover' | 'contain';
  /** Words for the empty mount, such as a class label. */
  placeholder?: string;
}) {
  return (
    <View style={[s.mount, { width, height }]}>
      {uri ? (
        <Image
          source={{ uri }}
          style={s.image}
          resizeMode={fit}
          // The words beside it say whose work it is.
          accessible={false}
        />
      ) : placeholder ? (
        <Text style={s.label} numberOfLines={1}>
          {placeholder}
        </Text>
      ) : (
        <Icon name="image-outline" size={22} color={theme.color.textMuted} />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  mount: {
    backgroundColor: theme.color.paper,
    borderRadius: theme.radius.picture,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: '100%', height: '100%' },
  label: { fontSize: 18, fontWeight: '800', color: theme.color.textMuted },
});
