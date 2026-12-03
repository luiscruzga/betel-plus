import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, type Palette } from '@/theme/tokens';

import { Button, type ButtonProps } from './Button';
import { T } from './Text';

type Tone = 'neutral' | 'blue' | 'red' | 'green' | 'amber' | 'mark';

function toneColors(c: Palette, tone: Tone) {
  return {
    neutral: { bg: c.sunken, fg: c.inkSoft },
    blue: { bg: c.blueSoft, fg: c.blue },
    red: { bg: c.redSoft, fg: c.red },
    green: { bg: c.greenSoft, fg: c.green },
    amber: { bg: c.amberSoft, fg: c.amber },
    mark: { bg: c.mark, fg: c.markInk },
  }[tone];
}

export function Tag({ label, tone = 'neutral', icon: Icon }: { label: string; tone?: Tone; icon?: LucideIcon }) {
  const { c } = useTheme();
  const t = toneColors(c, tone);
  return (
    <View style={[styles.tag, { backgroundColor: t.bg }]}>
      {Icon ? <Icon size={12} color={t.fg} strokeWidth={2.2} /> : null}
      <T v="label" style={{ color: t.fg }}>
        {label}
      </T>
    </View>
  );
}

/** Selector de una opción entre pocas (periodos, tipos de vista). */
export function Segmented<K extends string>({ options, value, onChange, style }: { options: { value: K; label: string }[]; value: K; onChange: (v: K) => void; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <View style={[styles.segmented, { backgroundColor: c.sunken }, style]} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={[styles.segment, on && { backgroundColor: c.surface, shadowColor: c.shadow, shadowOpacity: 0.1, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1 }]}>
            <T v="smallStrong" color={on ? 'ink' : 'inkSoft'} numberOfLines={1}>
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Toggle({ value, onChange, label, description, disabled }: { value: boolean; onChange: (v: boolean) => void; label: string; description?: string; disabled?: boolean }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={() => !disabled && onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value, disabled }} accessibilityLabel={label} style={[styles.toggleRow, disabled && { opacity: 0.5 }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <T v="bodyStrong">{label}</T>
        {description ? (
          <T v="small" color="inkSoft">
            {description}
          </T>
        ) : null}
      </View>
      <View style={[styles.track, { backgroundColor: value ? c.blue : c.line }]}>
        <View style={[styles.thumb, { backgroundColor: c.surface, transform: [{ translateX: value ? 20 : 0 }] }]} />
      </View>
    </Pressable>
  );
}

/** Estado vacío: dice qué falta y qué hacer, sin ilustración de relleno. */
export function EmptyState({ icon: Icon, title, message, action }: { icon?: LucideIcon; title: string; message?: string; action?: ButtonProps }) {
  const { c } = useTheme();
  return (
    <Animated.View entering={FadeInDown.duration(280)} style={styles.empty}>
      {Icon ? <Icon size={30} color={c.inkFaint} strokeWidth={1.5} /> : null}
      <T v="h3" center>
        {title}
      </T>
      {message ? (
        <T color="inkSoft" center style={{ maxWidth: 380 }}>
          {message}
        </T>
      ) : null}
      {action ? <Button {...action} style={{ alignSelf: 'center', marginTop: 6 }} /> : null}
    </Animated.View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <EmptyState title="No pudimos cargar esto" message={message} action={onRetry ? { label: 'Reintentar', onPress: onRetry, variant: 'secondary' } : undefined} />;
}

/** Título de sección con acción opcional a la derecha. */
export function SectionTitle({ title, hint, right }: { title: string; hint?: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginBottom: 12 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <T v="h2" accessibilityRole="header">
          {title}
        </T>
        {hint ? (
          <T v="small" color="inkSoft">
            {hint}
          </T>
        ) : null}
      </View>
      {right}
    </View>
  );
}

/** Hoja: la única superficie elevada. No se anida. */
export function Sheet({ children, style, pad = 20 }: { children: ReactNode; style?: StyleProp<ViewStyle>; pad?: number }) {
  const { c } = useTheme();
  return <View style={[{ backgroundColor: c.surface, borderColor: c.line, borderWidth: 1, borderRadius: radius.lg, padding: pad }, style]}>{children}</View>;
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return <View style={[{ height: 1, backgroundColor: c.line }, style]} />;
}

const styles = StyleSheet.create({
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm, alignSelf: 'flex-start' },
  segmented: { flexDirection: 'row', padding: 3, borderRadius: radius.md, alignSelf: 'flex-start' },
  segment: { paddingHorizontal: 14, minHeight: 36, justifyContent: 'center', borderRadius: radius.md - 3 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 12, minHeight: 56 },
  track: { width: 46, height: 26, borderRadius: 13, padding: 3 },
  thumb: { width: 20, height: 20, borderRadius: 10 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24 },
});
