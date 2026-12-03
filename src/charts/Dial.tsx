import { View } from 'react-native';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';

import { fmtGrade, isRed } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { T } from '@/ui/Text';

import { gradeRatio, useDrawProgress } from './common';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedLine = Animated.createAnimatedComponent(Line);

function polar(cx: number, cy: number, r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

function arc(cx: number, cy: number, r: number, from: number, to: number) {
  const a = polar(cx, cy, r, from);
  const b = polar(cx, cy, r, to);
  return `M${a.x} ${a.y} A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${b.x} ${b.y}`;
}

/**
 * Transportador de 1,0 a 7,0: el tramo bajo el 4,0 en rojo, el resto en azul, y la aguja en el promedio.
 */
export function AverageDial({ value, raw, label, size = 220 }: { value: number | null; raw?: string; label: string; size?: number }) {
  const { c } = useTheme();
  const progress = useDrawProgress(1200, 150);
  const cx = size / 2;
  const cy = size * 0.56;
  const r = size * 0.42;
  const START = 180;
  const SWEEP = 180;
  const passAngle = START + gradeRatio(4) * SWEEP;
  const ratio = value === null ? 0 : gradeRatio(value);
  const length = Math.PI * r;

  const valueProps = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - ratio * progress.value) }));
  const needle = r - 14;
  // La aguja se mueve cambiando su extremo: funciona igual en web y en Android, sin transformaciones de grupo.
  const needleProps = useAnimatedProps(() => {
    const theta = ((-90 + ratio * progress.value * 180) * Math.PI) / 180;
    return { x2: cx + needle * Math.sin(theta), y2: cy - needle * Math.cos(theta) };
  });

  return (
    <View style={{ width: size, alignItems: 'center' }} accessible accessibilityRole="image" accessibilityLabel={`${label}: ${fmtGrade(value, raw)} de 7,0`}>
      <Svg width={size} height={size * 0.62}>
        <Path d={arc(cx, cy, r, START, passAngle)} stroke={c.redSoft} strokeWidth={12} fill="none" strokeLinecap="butt" />
        <Path d={arc(cx, cy, r, passAngle, START + SWEEP)} stroke={c.blueSoft} strokeWidth={12} fill="none" strokeLinecap="butt" />
        {value !== null ? <AnimatedPath d={arc(cx, cy, r, START, START + SWEEP)} stroke={isRed(value) ? c.red : c.blue} strokeWidth={12} fill="none" strokeDasharray={length} animatedProps={valueProps} /> : null}
        {Array.from({ length: 13 }).map((_, i) => {
          const deg = START + (i / 12) * SWEEP;
          const major = i % 2 === 0;
          const a = polar(cx, cy, r + 10, deg);
          const b = polar(cx, cy, r + (major ? 18 : 14), deg);
          return <Line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={i === 6 ? c.red : c.inkFaint} strokeWidth={major ? 1.5 : 1} />;
        })}
        {value !== null ? (
          <AnimatedLine x1={cx} y1={cy} x2={cx - needle} y2={cy} stroke={c.ink} strokeWidth={2.5} strokeLinecap="round" animatedProps={needleProps} />
        ) : null}
        <Circle cx={cx} cy={cy} r={6} fill={c.ink} />
      </Svg>
      <T style={{ fontFamily: fonts.display, fontSize: size * 0.24, lineHeight: size * 0.27, letterSpacing: -1.5, color: value === null ? c.inkFaint : isRed(value) ? c.red : c.blue, marginTop: -size * 0.04 }} tabular>
        {fmtGrade(value, raw)}
      </T>
      <T v="small" color="inkSoft" center>
        {label}
      </T>
    </View>
  );
}
