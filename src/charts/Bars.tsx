import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { fmtGrade, isRed } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { T } from '@/ui/Text';

import { gradeRatio } from './common';

function Bar({ ratio, color, delay, height }: { ratio: number; color: string; delay: number; height: number }) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(delay, withTiming(ratio, { duration: 700, easing: Easing.bezier(0.16, 1, 0.3, 1) }));
  }, [delay, ratio, v]);
  const style = useAnimatedStyle(() => ({ height: Math.max(2, v.value * height) }));
  return <Animated.View style={[{ width: '100%', backgroundColor: color, borderTopLeftRadius: 4, borderTopRightRadius: 4 }, style]} />;
}

export type BarDatum = { label: string; value: number; tone?: 'blue' | 'red' | 'ink' | 'amber' };

/** Columnas con el valor escrito encima; sin ejes, la cifra es la etiqueta. */
export function ColumnChart({ data, height = 140, summary }: { data: BarDatum[]; height?: number; summary: string }) {
  const { c } = useTheme();
  const max = Math.max(1, ...data.map((d) => d.value));
  const tone = { blue: c.blue, red: c.red, ink: c.inkSoft, amber: c.amber };
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${summary}: ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
      {data.map((d, i) => (
        <View key={d.label} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
          <T v="smallStrong" color={d.value ? 'ink' : 'inkFaint'} tabular>
            {d.value}
          </T>
          <View style={{ height, width: '100%', maxWidth: 44, justifyContent: 'flex-end', borderBottomWidth: 1, borderBottomColor: c.line }}>
            <Bar ratio={d.value / max} color={tone[d.tone ?? 'blue']} delay={i * 50} height={height} />
          </View>
          <T v="label" color="inkFaint" numberOfLines={1}>
            {d.label}
          </T>
        </View>
      ))}
    </View>
  );
}

function Dumbbell({ from, to, delay }: { from: number | null; to: number | null; delay: number }) {
  const { c } = useTheme();
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(delay, withTiming(1, { duration: 800, easing: Easing.bezier(0.16, 1, 0.3, 1) }));
  }, [delay, v]);
  const a = from === null ? null : gradeRatio(from);
  const b = to === null ? null : gradeRatio(to);
  const start = a ?? b ?? 0;
  const end = b ?? a ?? 0;
  const up = end >= start;
  const barStyle = useAnimatedStyle(() => {
    const cur = start + (end - start) * v.value;
    return { left: `${Math.min(start, cur) * 100}%`, width: `${Math.abs(cur - start) * 100}%` };
  });
  const dotStyle = useAnimatedStyle(() => ({ left: `${(start + (end - start) * v.value) * 100}%` }));
  return (
    <View style={{ height: 22, justifyContent: 'center' }}>
      <View style={{ height: 1, backgroundColor: c.rule }} />
      {/* Marca del 4,0 */}
      <View style={{ position: 'absolute', left: `${gradeRatio(4) * 100}%`, top: 3, bottom: 3, width: 1, backgroundColor: c.red, opacity: 0.55 }} />
      {a !== null && b !== null ? <Animated.View style={[{ position: 'absolute', height: 3, borderRadius: 2, backgroundColor: up ? c.blue : c.red, opacity: 0.45 }, barStyle]} /> : null}
      {a !== null ? <View style={{ position: 'absolute', left: `${a * 100}%`, marginLeft: -5, width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: c.inkFaint, backgroundColor: c.surface }} /> : null}
      {b !== null ? <Animated.View style={[{ position: 'absolute', marginLeft: -6, width: 12, height: 12, borderRadius: 6, backgroundColor: isRed(to) ? c.red : c.blue }, dotStyle]} /> : null}
    </View>
  );
}

export type DumbbellRow = { label: string; from: number | null; to: number | null; toRaw?: string; indent?: boolean; muted?: boolean };

/**
 * Comparación por asignatura entre dos periodos: el aro es el primer semestre, el punto lleno el segundo.
 * Deja ver de un vistazo qué ramo subió y cuál bajó.
 */
export function DumbbellChart({ rows, fromLabel, toLabel }: { rows: DumbbellRow[]; fromLabel: string; toLabel: string }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', gap: 16, marginBottom: 6, flexWrap: 'wrap' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: c.inkFaint }} />
          <T v="small" color="inkSoft">
            {fromLabel}
          </T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: c.blue }} />
          <T v="small" color="inkSoft">
            {toLabel}
          </T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 1, height: 12, backgroundColor: c.red }} />
          <T v="small" color="inkSoft">
            4,0
          </T>
        </View>
      </View>
      {rows.map((r, i) => {
        const delta = r.from !== null && r.to !== null ? r.to - r.from : null;
        return (
          <View key={r.label} accessible accessibilityLabel={`${r.label}: ${fromLabel} ${fmtGrade(r.from)}, ${toLabel} ${fmtGrade(r.to, r.toRaw)}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 34, opacity: r.muted ? 0.6 : 1 }}>
            <T v="small" color={r.indent ? 'inkSoft' : 'ink'} numberOfLines={1} style={{ width: '34%', paddingLeft: r.indent ? 12 : 0 }}>
              {r.label}
            </T>
            <View style={{ flex: 1 }}>
              <Dumbbell from={r.from} to={r.to} delay={i * 35} />
            </View>
            <T v="smallStrong" tabular style={{ width: 34, textAlign: 'right', color: isRed(r.to ?? r.from) ? c.red : c.ink }}>
              {fmtGrade(r.to ?? r.from, r.toRaw)}
            </T>
            <T v="label" tabular style={{ width: 34, textAlign: 'right', color: delta === null || Math.abs(delta) < 0.05 ? c.inkFaint : delta > 0 ? c.green : c.red }}>
              {delta === null || Math.abs(delta) < 0.05 ? '=' : `${delta > 0 ? '+' : '−'}${Math.abs(delta).toFixed(1).replace('.', ',')}`}
            </T>
          </View>
        );
      })}
    </View>
  );
}
