import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { fmtGrade, isRed } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

import { HAND_CIRCLE } from './Loader';
import { T } from './Text';

const sizes = { sm: { box: 34, font: 16 }, md: { box: 46, font: 21 }, lg: { box: 72, font: 34 }, xl: { box: 112, font: 56 } } as const;

/**
 * Una nota. Azul si aprueba (4,0 o más), roja si no: la convención de todo colegio chileno.
 * `circled` la encierra con el trazo del profesor; `fresh` la marca con destacador (novedad).
 */
export function GradeMark({ value, raw, size = 'md', circled, fresh, muted }: { value: number | null; raw?: string | null; size?: keyof typeof sizes; circled?: boolean; fresh?: boolean; muted?: boolean }) {
  const { c } = useTheme();
  const s = sizes[size];
  const red = isRed(value);
  const color = muted ? c.inkFaint : red ? c.red : value === null ? c.inkSoft : c.blue;
  const text = fmtGrade(value, raw);
  return (
    <View style={{ width: s.box, height: s.box, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`Nota ${text}${red ? ', roja' : ''}${fresh ? ', nueva' : ''}`}>
      {fresh ? <View style={{ position: 'absolute', left: 2, right: 2, height: s.font * 0.62, top: s.box / 2 - s.font * 0.2, backgroundColor: c.mark, borderRadius: 3, transform: [{ rotate: '-3deg' }], opacity: c.name === 'dark' ? 0.28 : 0.85 }} /> : null}
      {circled ? (
        <Svg width={s.box} height={s.box} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
          <Path d={HAND_CIRCLE} stroke={muted ? c.inkFaint : c.red} strokeWidth={size === 'sm' ? 5 : 3.5} strokeLinecap="round" fill="none" opacity={0.9} />
        </Svg>
      ) : null}
      <T style={{ fontFamily: fonts.display, fontSize: s.font, lineHeight: s.font * 1.15, color, letterSpacing: -0.5 }} tabular>
        {text}
      </T>
    </View>
  );
}
