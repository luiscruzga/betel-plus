import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';

import { T } from './Text';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Trazo a mano alzada, el mismo círculo con que un profesor encierra una nota. */
export const HAND_CIRCLE = 'M52 7 C80 3 97 25 95 51 C93 79 72 96 47 95 C21 94 4 75 6 47 C8 21 28 4 58 9';
const CIRCLE_LENGTH = 290;

/**
 * Cargador propio de Betel+: el lápiz rojo encierra el "+" y lo suelta, en bucle.
 * Es el único indicador de espera a pantalla completa de la app.
 */
export function Loader({ size = 72, label }: { size?: number; label?: string }) {
  const { c } = useTheme();
  const draw = useSharedValue(0);
  const plus = useSharedValue(0);

  useEffect(() => {
    draw.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 900, easing: Easing.bezier(0.6, 0, 0.2, 1) }),
        withDelay(260, withTiming(2, { duration: 620, easing: Easing.bezier(0.6, 0, 0.8, 1) })),
        withTiming(0, { duration: 0 }),
      ),
      -1,
    );
    plus.value = withRepeat(withSequence(withTiming(1, { duration: 900 }), withDelay(260, withTiming(0, { duration: 620 }))), -1);
  }, [draw, plus]);

  // 0→1 dibuja el círculo; 1→2 lo borra desde el inicio.
  const circleProps = useAnimatedProps(() => {
    const v = draw.value;
    return { strokeDashoffset: v <= 1 ? CIRCLE_LENGTH * (1 - v) : -CIRCLE_LENGTH * (v - 1) };
  });
  const plusStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${plus.value * 90}deg` }, { scale: 0.85 + plus.value * 0.15 }] }));

  return (
    <View style={{ alignItems: 'center', gap: 14 }} accessibilityRole="progressbar" accessibilityLabel={label ?? 'Cargando'}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
          <AnimatedPath d={HAND_CIRCLE} stroke={c.red} strokeWidth={4} strokeLinecap="round" fill="none" strokeDasharray={CIRCLE_LENGTH} animatedProps={circleProps} />
        </Svg>
        <Animated.View style={plusStyle}>
          <Svg width={size * 0.36} height={size * 0.36} viewBox="0 0 24 24">
            <Path d="M12 3v18M3 12h18" stroke={c.blue} strokeWidth={3.4} strokeLinecap="round" />
          </Svg>
        </Animated.View>
      </View>
      {label ? (
        <T v="small" color="inkSoft">
          {label}
        </T>
      ) : null}
    </View>
  );
}

export function FullScreenLoader({ label }: { label?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }}>
      <Loader label={label} />
    </View>
  );
}
