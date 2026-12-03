import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Dimensions, Platform, StyleSheet, useColorScheme } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { KEYS, kv } from '@/lib/storage';

import { palettes, type Palette, type ThemeName } from './tokens';

export type ThemePreference = ThemeName | 'system';

type ThemeContextValue = {
  c: Palette;
  name: ThemeName;
  preference: ThemePreference;
  /** Cambia el tema con la transición de "borrar el pizarrón" desde el punto tocado. */
  setPreference: (next: ThemePreference, origin?: { x: number; y: number }) => void;
  toggle: (origin?: { x: number; y: number }) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme debe usarse dentro de ThemeProvider');
  return ctx;
}

function prefersReducedMotion() {
  return Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  // Claro por defecto: el uso típico es de día, mirando el teléfono un momento.
  const [preference, setPref] = useState<ThemePreference>('light');
  const [overlayColor, setOverlayColor] = useState<string | null>(null);
  const progress = useSharedValue(0);
  const fade = useSharedValue(1);
  const origin = useRef({ x: 0, y: 0 });
  const [originState, setOriginState] = useState({ x: 0, y: 0, r: 0 });

  useEffect(() => {
    kv.get<ThemePreference>(KEYS.theme, 'light').then(setPref);
  }, []);

  const name: ThemeName = preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;
  const c = palettes[name];

  // En web el color de fondo del documento, la selección y las barras siguen al tema.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const root = document.documentElement;
    root.dataset.theme = name;
    root.style.setProperty('--bp-bg', c.bg);
    root.style.setProperty('--bp-ink', c.ink);
    root.style.setProperty('--bp-line', c.line);
    root.style.setProperty('--bp-blue', c.blue);
    root.style.setProperty('--bp-mark', c.mark);
    root.style.setProperty('--bp-mark-ink', c.markInk);
    root.style.setProperty('--bp-faint', c.inkFaint);
    root.style.colorScheme = name;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', c.bg);
  }, [name, c]);

  const apply = useCallback((next: ThemePreference) => {
    setPref(next);
    kv.set(KEYS.theme, next);
  }, []);

  const clearOverlay = useCallback(() => setOverlayColor(null), []);

  const setPreference = useCallback(
    (next: ThemePreference, at?: { x: number; y: number }) => {
      const nextName: ThemeName = next === 'system' ? (system === 'dark' ? 'dark' : 'light') : next;
      if (nextName === name || prefersReducedMotion()) {
        apply(next);
        return;
      }
      const { width, height } = Dimensions.get('window');
      const x = at?.x ?? width - 40;
      const y = at?.y ?? 40;
      const r = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));

      // Web moderno: View Transitions recorta la captura nueva en un círculo que crece desde el toque.
      const doc: any = Platform.OS === 'web' ? document : null;
      if (doc?.startViewTransition) {
        doc.documentElement.style.setProperty('--bp-vt-x', `${x}px`);
        doc.documentElement.style.setProperty('--bp-vt-y', `${y}px`);
        doc.documentElement.style.setProperty('--bp-vt-r', `${r}px`);
        const transition = doc.startViewTransition(() => {
          // flushSync no es necesario: React 19 aplica el estado antes de que la transición capture el siguiente frame.
          apply(next);
          // Con la pestaña en segundo plano no hay frames: el temporizador evita que la transición venza esperando.
          return new Promise<void>((resolve) => {
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
            setTimeout(resolve, 250);
          });
        });
        // Si el navegador aborta la animación, el tema ya cambió: no es un error que mostrar.
        for (const p of [transition?.ready, transition?.finished, transition?.updateCallbackDone]) p?.catch?.(() => {});
        return;
      }

      // Nativo: un círculo del color del tema nuevo cubre la pantalla, se cambia el tema debajo y se desvanece.
      origin.current = { x, y };
      setOriginState({ x, y, r });
      setOverlayColor(palettes[nextName].bg);
      progress.value = 0;
      fade.value = 1;
      progress.value = withTiming(1, { duration: 420, easing: Easing.bezier(0.16, 1, 0.3, 1) }, (done) => {
        if (!done) return;
        runOnJS(apply)(next);
        fade.value = withTiming(0, { duration: 260, easing: Easing.out(Easing.quad) }, () => runOnJS(clearOverlay)());
      });
    },
    [apply, clearOverlay, fade, name, progress, system],
  );

  const toggle = useCallback((at?: { x: number; y: number }) => setPreference(name === 'dark' ? 'light' : 'dark', at), [name, setPreference]);

  const circleStyle = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [{ scale: Math.max(progress.value, 0.001) }],
  }));

  const value = useMemo(() => ({ c, name, preference, setPreference, toggle }), [c, name, preference, setPreference, toggle]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
      {overlayColor ? (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { zIndex: 9999 },
          ]}>
          <Animated.View
            style={[
              {
                position: 'absolute',
                left: originState.x - originState.r,
                top: originState.y - originState.r,
                width: originState.r * 2,
                height: originState.r * 2,
                borderRadius: originState.r,
                backgroundColor: overlayColor,
              },
              circleStyle,
            ]}
          />
        </Animated.View>
      ) : null}
    </ThemeContext.Provider>
  );
}
