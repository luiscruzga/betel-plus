import { useEffect } from 'react';
import { View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

/** Bloque de espera. Late en vez de barrer: se lee como tinta secándose, no como un brillo genérico. */
export function Skeleton({ width = '100%', height = 14, round = radius.sm, delay = 0, style }: { width?: DimensionValue; height?: number; round?: number; delay?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const o = useSharedValue(0.55);
  useEffect(() => {
    o.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }), withTiming(0.55, { duration: 700, easing: Easing.inOut(Easing.quad) })), -1));
  }, [delay, o]);
  const anim = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ width, height, borderRadius: round, backgroundColor: c.sunken }, anim, style]} />;
}

/** Renglones de cuaderno: párrafo en espera. */
export function SkeletonLines({ lines = 3, gap = 10 }: { lines?: number; gap?: number }) {
  const widths: DimensionValue[] = ['92%', '78%', '85%', '60%', '88%', '70%'];
  return (
    <View style={{ gap }}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} width={widths[i % widths.length]} delay={i * 90} />
      ))}
    </View>
  );
}

export function SkeletonRows({ rows = 6 }: { rows?: number }) {
  const { c } = useTheme();
  return (
    <View>
      {Array.from({ length: rows }).map((_, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: c.line }}>
          <Skeleton width={44} height={44} round={22} delay={i * 70} />
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton width={`${70 - (i % 3) * 12}%`} delay={i * 70} />
            <Skeleton width={`${40 + (i % 2) * 15}%`} height={10} delay={i * 70 + 60} />
          </View>
          <Skeleton width={48} height={12} delay={i * 70} />
        </View>
      ))}
    </View>
  );
}

/** Esqueleto del panel de inicio: cifras grandes, gráfico y lista. */
export function SkeletonDashboard() {
  return (
    <View style={{ gap: 28 }}>
      <View style={{ gap: 10 }}>
        <Skeleton width={180} height={30} />
        <Skeleton width={240} height={12} />
      </View>
      <View style={{ flexDirection: 'row', gap: 28, flexWrap: 'wrap' }}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ gap: 8 }}>
            <Skeleton width={72} height={44} delay={i * 100} />
            <Skeleton width={96} height={10} delay={i * 100} />
          </View>
        ))}
      </View>
      <Skeleton height={180} round={radius.lg} />
      <SkeletonRows rows={4} />
    </View>
  );
}
