import { View } from 'react-native';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import { fmtGrade, isRed, MONTHS_SHORT } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { T } from '@/ui/Text';

import { GRADE_MAX, GRADE_MIN, Measured, useDrawProgress } from './common';

const AnimatedPath = Animated.createAnimatedComponent(Path);

type Point = { month: string; average: number | null; count: number };

function Chart({ width, height, data }: { width: number; height: number; data: Point[] }) {
  const { c } = useTheme();
  const progress = useDrawProgress(1100);
  const pad = { l: 30, r: 16, t: 22, b: 26 };
  const w = width - pad.l - pad.r;
  const h = height - pad.t - pad.b;
  const x = (i: number) => pad.l + (data.length === 1 ? w / 2 : (i / (data.length - 1)) * w);
  const y = (v: number) => pad.t + (1 - (v - GRADE_MIN) / (GRADE_MAX - GRADE_MIN)) * h;

  const pts = data.map((d, i) => (d.average === null ? null : { x: x(i), y: y(d.average), v: d.average, i })).filter(Boolean) as { x: number; y: number; v: number; i: number }[];
  let d = '';
  let length = 0;
  pts.forEach((p, i) => {
    if (i === 0) d += `M${p.x} ${p.y}`;
    else {
      const prev = pts[i - 1];
      const mx = (prev.x + p.x) / 2;
      d += ` C${mx} ${prev.y} ${mx} ${p.y} ${p.x} ${p.y}`;
      length += Math.hypot(p.x - prev.x, p.y - prev.y) * 1.12;
    }
  });
  const lineProps = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - progress.value) }));
  const last = pts[pts.length - 1];

  return (
    <Svg width={width} height={height}>
      {[7, 5.5, 4, 2.5, 1].map((g) => (
        <Line key={g} x1={pad.l} x2={width - pad.r} y1={y(g)} y2={y(g)} stroke={g === 4 ? c.red : c.rule} strokeWidth={1} strokeDasharray={g === 4 ? '4 4' : undefined} opacity={g === 4 ? 0.7 : 1} />
      ))}
      {[7, 4, 1].map((g) => (
        <SvgText key={g} x={pad.l - 8} y={y(g) + 4} fontSize={11} fontFamily={fonts.bodyMedium} fill={g === 4 ? c.red : c.inkFaint} textAnchor="end">
          {fmtGrade(g)}
        </SvgText>
      ))}
      {data.map((p, i) =>
        data.length <= 6 || i % 2 === 0 || i === data.length - 1 ? (
          <SvgText key={p.month} x={x(i)} y={height - 6} fontSize={11} fontFamily={fonts.bodyMedium} fill={c.inkFaint} textAnchor="middle">
            {MONTHS_SHORT[+p.month.slice(5, 7) - 1]}
          </SvgText>
        ) : null,
      )}
      {pts.length > 1 ? <AnimatedPath d={d} stroke={c.blue} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeDasharray={length} animatedProps={lineProps} /> : null}
      {pts.map((p) => (
        <Circle key={p.i} cx={p.x} cy={p.y} r={p === last ? 5 : 3.5} fill={isRed(p.v) ? c.red : c.blue} stroke={c.surface} strokeWidth={2} />
      ))}
      {last ? (
        <SvgText x={Math.min(last.x, width - pad.r - 14)} y={last.y - 12} fontSize={15} fontFamily={fonts.display} fill={isRed(last.v) ? c.red : c.blue} textAnchor="middle">
          {fmtGrade(last.v)}
        </SvgText>
      ) : null}
    </Svg>
  );
}

/** Promedio de las notas de cada mes. La línea roja punteada es el 4,0. */
export function TrendChart({ data, height = 200 }: { data: Point[]; height?: number }) {
  const withData = data.filter((d) => d.average !== null);
  if (withData.length === 0) {
    return (
      <View style={{ height, alignItems: 'center', justifyContent: 'center' }}>
        <T color="inkFaint">Aún no hay notas con fecha para dibujar la evolución.</T>
      </View>
    );
  }
  const summary = `Evolución mensual del promedio: ${withData.map((d) => `${MONTHS_SHORT[+d.month.slice(5, 7) - 1]} ${fmtGrade(d.average)}`).join(', ')}`;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={summary}>
      <Measured height={height}>{(w) => <Chart width={w} height={height} data={data} />}</Measured>
    </View>
  );
}
