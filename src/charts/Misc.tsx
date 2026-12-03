import { View } from 'react-native';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import Svg, { Circle, G, Line, Polygon, Text as SvgText } from 'react-native-svg';

import { fmtGrade, isRed, WEEKDAYS } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { T } from '@/ui/Text';

import { gradeRatio, Measured, useDrawProgress } from './common';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export type Slice = { label: string; value: number; color: string };

function Ring({ slice, offset, total, r, stroke, size }: { slice: Slice; offset: number; total: number; r: number; stroke: number; size: number }) {
  const progress = useDrawProgress(900, 100);
  const circumference = 2 * Math.PI * r;
  const len = (slice.value / total) * circumference;
  const props = useAnimatedProps(() => ({ strokeDasharray: [Math.max(0, len * progress.value - 2), circumference] as unknown as string }));
  return <AnimatedCircle cx={size / 2} cy={size / 2} r={r} stroke={slice.color} strokeWidth={stroke} fill="none" strokeDashoffset={-offset} transform={`rotate(-90 ${size / 2} ${size / 2})`} animatedProps={props} />;
}

/** Anillo de proporciones con el total al centro y leyenda con cifras. */
export function Donut({ slices, size = 132, centerLabel }: { slices: Slice[]; size?: number; centerLabel: string }) {
  const { c } = useTheme();
  const total = slices.reduce((s, x) => s + x.value, 0);
  const stroke = 16;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  let acc = 0;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20, flexWrap: 'wrap' }} accessible accessibilityRole="image" accessibilityLabel={`${centerLabel}: ${total}. ${slices.map((s) => `${s.label} ${s.value}`).join(', ')}`}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} style={{ position: 'absolute' }}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.sunken} strokeWidth={stroke} fill="none" />
          {total > 0
            ? slices.map((s) => {
                const offset = (acc / total) * circumference;
                acc += s.value;
                return s.value > 0 ? <Ring key={s.label} slice={s} offset={offset} total={total} r={r} stroke={stroke} size={size} /> : null;
              })
            : null}
        </Svg>
        <T v="figureSm" tabular>
          {total}
        </T>
        <T v="label" color="inkFaint">
          {centerLabel}
        </T>
      </View>
      <View style={{ gap: 8, flexGrow: 1 }}>
        {slices.map((s) => (
          <View key={s.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: s.color }} />
            <T v="small" color="inkSoft" style={{ flex: 1 }}>
              {s.label}
            </T>
            <T v="smallStrong" tabular>
              {s.value}
            </T>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Atrasos por día de la semana: un punto por atraso, apilados como palotes en la pizarra. */
export function WeekdayDots({ data }: { data: { weekday: number; count: number }[] }) {
  const { c } = useTheme();
  const max = Math.max(1, ...data.map((d) => d.count));
  const byDay = new Map(data.map((d) => [d.weekday, d.count]));
  return (
    <View style={{ flexDirection: 'row', gap: 6 }} accessible accessibilityRole="image" accessibilityLabel={`Atrasos por día: ${[1, 2, 3, 4, 5].map((d) => `${WEEKDAYS[d]} ${byDay.get(d) ?? 0}`).join(', ')}`}>
      {[1, 2, 3, 4, 5].map((d) => {
        const count = byDay.get(d) ?? 0;
        return (
          <View key={d} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
            <View style={{ height: Math.min(max, 8) * 14, justifyContent: 'flex-end', gap: 4 }}>
              {Array.from({ length: Math.min(count, 8) }).map((_, i) => (
                <View key={i} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: count === max && count > 1 ? c.red : c.amber }} />
              ))}
            </View>
            <View style={{ alignSelf: 'stretch', height: 1, backgroundColor: c.line }} />
            <T v="label" color="inkFaint" style={{ textTransform: 'capitalize' }}>
              {WEEKDAYS[d].slice(0, 3)}
            </T>
            <T v="smallStrong" tabular color={count ? 'ink' : 'inkFaint'}>
              {count}
            </T>
          </View>
        );
      })}
    </View>
  );
}

/** Perfil por asignatura: qué tan parejo es el rendimiento entre ramos. */
export function Radar({ data, size = 260 }: { data: { label: string; value: number | null }[]; size?: number }) {
  const { c } = useTheme();
  const items = data.filter((d) => d.value !== null).slice(0, 10) as { label: string; value: number }[];
  if (items.length < 3) return null;
  return (
    <Measured height={size}>
      {(width) => {
        const cx = width / 2;
        const cy = size / 2;
        const r = Math.min(width, size) / 2 - 44;
        const pt = (i: number, ratio: number) => {
          const a = (Math.PI * 2 * i) / items.length - Math.PI / 2;
          return { x: cx + Math.cos(a) * r * ratio, y: cy + Math.sin(a) * r * ratio };
        };
        const ring = (ratio: number) => items.map((_, i) => pt(i, ratio)).map((p) => `${p.x},${p.y}`).join(' ');
        const shape = items.map((d, i) => pt(i, gradeRatio(d.value))).map((p) => `${p.x},${p.y}`).join(' ');
        return (
          <Svg width={width} height={size} accessibilityLabel={`Perfil por asignatura: ${items.map((d) => `${d.label} ${fmtGrade(d.value)}`).join(', ')}`}>
            {[1, 0.75, gradeRatio(4), 0.25].map((ratio, i) => (
              <Polygon key={i} points={ring(ratio)} fill="none" stroke={i === 2 ? c.red : c.rule} strokeWidth={1} strokeDasharray={i === 2 ? '4 4' : undefined} />
            ))}
            {items.map((_, i) => {
              const p = pt(i, 1);
              return <Line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke={c.rule} strokeWidth={1} />;
            })}
            <Polygon points={shape} fill={c.blue} fillOpacity={0.14} stroke={c.blue} strokeWidth={2} strokeLinejoin="round" />
            {items.map((d, i) => {
              const p = pt(i, gradeRatio(d.value));
              const l = pt(i, 1.2);
              return (
                <G key={d.label}>
                  <Circle cx={p.x} cy={p.y} r={3.5} fill={isRed(d.value) ? c.red : c.blue} stroke={c.surface} strokeWidth={1.5} />
                  <SvgText x={l.x} y={l.y + 4} fontSize={10.5} fontFamily={fonts.bodyMedium} fill={c.inkSoft} textAnchor="middle">
                    {d.label.length > 12 ? `${d.label.slice(0, 11)}…` : d.label}
                  </SvgText>
                </G>
              );
            })}
          </Svg>
        );
      }}
    </Measured>
  );
}

/** Mini serie de notas de una asignatura dentro de una fila. */
export function Sparkline({ values, width = 84, height = 28 }: { values: number[]; width?: number; height?: number }) {
  const { c } = useTheme();
  if (values.length < 2) return <View style={{ width, height }} />;
  const x = (i: number) => 3 + (i / (values.length - 1)) * (width - 6);
  const y = (v: number) => 3 + (1 - gradeRatio(v)) * (height - 6);
  const last = values[values.length - 1];
  return (
    <Svg width={width} height={height} accessibilityLabel={`Tendencia: ${values.map((v) => fmtGrade(v)).join(', ')}`}>
      <Line x1={0} x2={width} y1={y(4)} y2={y(4)} stroke={c.red} strokeWidth={1} strokeDasharray="2 3" opacity={0.5} />
      {values.slice(1).map((v, i) => (
        <Line key={i} x1={x(i)} y1={y(values[i])} x2={x(i + 1)} y2={y(v)} stroke={c.inkFaint} strokeWidth={1.5} strokeLinecap="round" />
      ))}
      <Circle cx={x(values.length - 1)} cy={y(last)} r={3} fill={isRed(last) ? c.red : c.blue} />
    </Svg>
  );
}
