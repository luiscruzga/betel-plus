import type { LucideIcon } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

import { T } from './Text';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

export type ButtonProps = {
  label: string;
  onPress?: (e: GestureResponderEvent) => void;
  variant?: Variant;
  size?: 'md' | 'sm';
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  block?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  testID?: string;
};

function Dot({ delay, color }: { delay: number; color: string }) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(delay, withRepeat(withSequence(withTiming(-4, { duration: 260 }), withTiming(0, { duration: 260 })), -1));
  }, [delay, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.View style={[{ width: 5, height: 5, borderRadius: 3, backgroundColor: color }, style]} />;
}

export function Button({ label, onPress, variant = 'primary', size = 'md', icon: Icon, iconRight: IconRight, loading, disabled, block, style, accessibilityLabel, testID }: ButtonProps) {
  const { c } = useTheme();
  const inactive = disabled || loading;

  const fg = variant === 'primary' ? c.onBlue : variant === 'danger' ? c.red : c.ink;
  const base: ViewStyle = {
    primary: { backgroundColor: c.blue, borderColor: c.blue },
    secondary: { backgroundColor: c.surface, borderColor: c.line },
    ghost: { backgroundColor: 'transparent', borderColor: 'transparent' },
    danger: { backgroundColor: c.redSoft, borderColor: c.redSoft },
  }[variant];

  return (
    <Pressable
      testID={testID}
      onPress={inactive ? undefined : onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      style={(state) => {
        const hovered = (state as { hovered?: boolean }).hovered;
        return [
          styles.base,
          size === 'sm' ? styles.sm : styles.md,
          base,
          block && { alignSelf: 'stretch' },
          hovered && !inactive && { opacity: 0.9 },
          state.pressed && !inactive && { transform: [{ scale: 0.98 }], opacity: 0.85 },
          disabled && { opacity: 0.45 },
          style,
        ];
      }}>
      {loading ? (
        <View style={styles.dots} accessibilityLabel="Cargando">
          <Dot delay={0} color={fg} />
          <Dot delay={120} color={fg} />
          <Dot delay={240} color={fg} />
        </View>
      ) : (
        <>
          {Icon ? <Icon size={size === 'sm' ? 15 : 17} color={fg} strokeWidth={2} /> : null}
          <T v={size === 'sm' ? 'smallStrong' : 'bodyStrong'} style={{ color: fg }} numberOfLines={1}>
            {label}
          </T>
          {IconRight ? <IconRight size={size === 'sm' ? 15 : 17} color={fg} strokeWidth={2} /> : null}
        </>
      )}
    </Pressable>
  );
}

export function IconButton({ icon: Icon, onPress, label, size = 40, color, badge, style }: { icon: LucideIcon; onPress?: (e: GestureResponderEvent) => void; label: string; size?: number; color?: string; badge?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge} sin leer` : label}
      hitSlop={6}
      style={(state) => [
        { width: size, height: size, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
        (state as { hovered?: boolean }).hovered && { backgroundColor: c.sunken },
        state.pressed && { backgroundColor: c.sunken, transform: [{ scale: 0.94 }] },
        style,
      ]}>
      <Icon size={Math.round(size * 0.5)} color={color ?? c.ink} strokeWidth={1.9} />
      {badge ? (
        <View style={[styles.badge, { backgroundColor: c.mark, borderColor: c.bg }]}>
          <T v="label" style={{ color: c.markInk, fontSize: 10, lineHeight: 13 }}>
            {badge > 99 ? '99+' : badge}
          </T>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderRadius: radius.md, alignSelf: 'flex-start' },
  md: { minHeight: 48, paddingHorizontal: 18 },
  sm: { minHeight: 36, paddingHorizontal: 12 },
  dots: { flexDirection: 'row', gap: 5, alignItems: 'center', height: 22 },
  badge: { position: 'absolute', top: 2, right: 0, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
