import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';
import { HAND_CIRCLE, T } from '@/ui';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const EASE = Easing.bezier(0.16, 1, 0.3, 1);

export const reducedMotion = () => Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** true cuando el elemento entra al viewport (una sola vez). Fuera de web, siempre visible. */
export function useInView(threshold = 0.35) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [seen, setSeen] = useState(Platform.OS !== 'web');
  useEffect(() => {
    if (Platform.OS !== 'web' || seen) return;
    const node = ref.current as unknown as Element | null;
    if (!node || typeof IntersectionObserver === 'undefined') return setSeen(true);
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [seen, threshold]);
  return { ref, seen };
}

/** Aparece subiendo unos píxeles al entrar en pantalla. */
export function Reveal({ children, delay = 0, style, distance = 26 }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle>; distance?: number }) {
  const { ref, seen } = useInView(0.2);
  const p = useSharedValue(reducedMotion() ? 1 : 0);
  useEffect(() => {
    if (seen) p.value = withDelay(delay, withTiming(1, { duration: 700, easing: EASE }));
  }, [seen, delay, p]);
  const anim = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: (1 - p.value) * distance }] }));
  return (
    <Animated.View ref={ref as never} style={[style, anim]}>
      {children}
    </Animated.View>
  );
}

/** Pasada de destacador detrás del contenido, de izquierda a derecha. */
export function Marked({ children, delay = 0, active }: { children: ReactNode; delay?: number; active?: boolean }) {
  const { c } = useTheme();
  const { ref, seen } = useInView(0.9);
  const on = active ?? seen;
  const p = useSharedValue(reducedMotion() ? 1 : 0);
  useEffect(() => {
    if (on) p.value = withDelay(delay, withTiming(1, { duration: 620, easing: Easing.bezier(0.65, 0, 0.35, 1) }));
  }, [on, delay, p]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scaleX: p.value }] }));
  return (
    <View ref={ref}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: -6, right: -6, top: '18%', bottom: '8%', backgroundColor: c.mark, borderRadius: 4, transformOrigin: 'left center', transform: [{ rotate: '-0.6deg' }] }, anim]} />
      {children}
    </View>
  );
}

/** El círculo de lápiz rojo dibujándose alrededor de lo que envuelve. */
export function PencilCircle({ size, active, delay = 0, strokeWidth = 4 }: { size: number; active: boolean; delay?: number; strokeWidth?: number }) {
  const { c } = useTheme();
  const p = useSharedValue(reducedMotion() ? 1 : 0);
  useEffect(() => {
    p.value = active ? withDelay(delay, withTiming(1, { duration: 900, easing: Easing.bezier(0.6, 0, 0.2, 1) })) : withTiming(0, { duration: 200 });
  }, [active, delay, p]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: 290 * (1 - p.value) }));
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }} pointerEvents="none">
      <AnimatedPath d={HAND_CIRCLE} stroke={c.red} strokeWidth={strokeWidth} strokeLinecap="round" fill="none" strokeDasharray={290} animatedProps={props} />
    </Svg>
  );
}

/** Una nota grande escrita a mano: cifra en serif y círculo rojo opcional. */
export function BigGrade({ text, size, red, circled, active = true, delay = 0 }: { text: string; size: number; red?: boolean; circled?: boolean; active?: boolean; delay?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {circled ? <PencilCircle size={size} active={active} delay={delay} /> : null}
      <T tabular style={{ fontFamily: 'Fraunces_600SemiBold', fontSize: size * 0.46, lineHeight: size * 0.56, letterSpacing: -size * 0.012, color: red ? c.red : c.blue }}>
        {text}
      </T>
    </View>
  );
}

/** Hoja de cuaderno: papel, margen rojo y renglones. */
export function Page({ children, style, lines = 0, lineHeight = 44 }: { children: ReactNode; style?: StyleProp<ViewStyle>; lines?: number; lineHeight?: number }) {
  const { c, name } = useTheme();
  return (
    <View style={[{ backgroundColor: c.surface, borderRadius: 6, borderWidth: 1, borderColor: c.line, overflow: 'hidden', boxShadow: name === 'dark' ? '0 30px 60px -30px rgba(0,0,0,0.7)' : '0 1px 0 rgba(20,30,60,0.04), 0 30px 60px -34px rgba(20,30,60,0.35)' }, style]}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 38, top: 0, bottom: 0, width: 1, backgroundColor: c.red, opacity: 0.4 }} />
      {lines ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0 }}>
          {Array.from({ length: lines }, (_, i) => (
            <View key={i} style={{ height: lineHeight, borderBottomWidth: 1, borderBottomColor: c.rule }} />
          ))}
        </View>
      ) : null}
      {children}
    </View>
  );
}
