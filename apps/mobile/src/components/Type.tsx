import { createContext, forwardRef, useContext } from 'react';
import { Text as RNText, TextInput as RNTextInput, StyleSheet } from 'react-native';
import type { StyleProp, TextInputProps, TextProps, TextStyle } from 'react-native';
import { useLang } from '../lang';
import { theme } from '../theme';

/**
 * Text and TextInput in the product's own family. Android needs one font file per weight, so the
 * weight in a style picks the file. Use these everywhere instead of the react-native ones.
 */
const Nested = createContext(false);

const step = (w: TextStyle['fontWeight']) => {
  const n = w === 'bold' ? 700 : !w || w === 'normal' ? 400 : Number(w);
  return n >= 800 ? 800 : n >= 700 ? 700 : n >= 600 ? 600 : n >= 500 ? 500 : 400;
};

function useFace(style: StyleProp<TextStyle>, nested: boolean): StyleProp<TextStyle> {
  const { lang } = useLang();
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  // A heading font or any other explicit family is left alone.
  if (flat.fontFamily) return style;
  // A nested run without its own weight inherits its parent's face.
  if (nested && !flat.fontWeight) return style;
  const face: TextStyle = {
    fontFamily: `ui-${lang}-${step(flat.fontWeight)}`,
    fontWeight: 'normal',
  };
  return [nested ? null : { color: theme.color.text, fontSize: theme.font.body }, style, face];
}

export function Text({ style, children, ...props }: TextProps) {
  const nested = useContext(Nested);
  const faced = useFace(style, nested);
  return (
    <RNText {...props} style={faced}>
      <Nested.Provider value>{children}</Nested.Provider>
    </RNText>
  );
}

export const TextInput = forwardRef<RNTextInput, TextInputProps>(function TextInput(
  { style, placeholderTextColor, ...props },
  ref,
) {
  const faced = useFace(style, false);
  return (
    <RNTextInput
      ref={ref}
      {...props}
      style={faced}
      placeholderTextColor={placeholderTextColor ?? theme.color.textMuted}
    />
  );
});
