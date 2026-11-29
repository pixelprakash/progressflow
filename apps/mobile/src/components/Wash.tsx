import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { theme } from '../theme';

/**
 * The opening wash: morning blue and pale marigold fading into white. Only behind a screen's
 * title or greeting, never behind a child's artwork. Drawn with SVG, so no extra native code.
 */
export function Wash() {
  // Measured, because an SVG sized only by its style can stop short of a view that grows later.
  const [size, setSize] = useState({ w: 0, h: 0 });
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      <Svg key={`${size.w}x${size.h}`} width={size.w} height={size.h}>
        <Defs>
          <RadialGradient id="cool" cx="8%" cy="0%" rx="85%" ry="120%" fx="8%" fy="0%">
            <Stop offset="0" stopColor={theme.color.washCool} stopOpacity="1" />
            <Stop offset="1" stopColor={theme.color.washCool} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="warm" cx="96%" cy="4%" rx="70%" ry="110%" fx="96%" fy="4%">
            <Stop offset="0" stopColor={theme.color.washWarm} stopOpacity="1" />
            <Stop offset="1" stopColor={theme.color.washWarm} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width={size.w} height={size.h} fill="url(#cool)" />
        <Rect x="0" y="0" width={size.w} height={size.h} fill="url(#warm)" />
      </Svg>
    </View>
  );
}
