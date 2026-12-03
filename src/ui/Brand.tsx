import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

import { HAND_CIRCLE } from './Loader';
import { T } from './Text';

/** Isotipo: el "+" en tinta azul, encerrado con lápiz rojo como una nota destacada por el profesor. */
export function LogoMark({ size = 36 }: { size?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ width: size, height: size }} accessibilityRole="image" accessibilityLabel="Betel+">
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Path d="M50 28v44M28 50h44" stroke={c.blue} strokeWidth={11} strokeLinecap="round" />
        <Path d={HAND_CIRCLE} stroke={c.red} strokeWidth={5.5} strokeLinecap="round" fill="none" />
      </Svg>
    </View>
  );
}

/** Logotipo: "Betel" en Fraunces con el isotipo como signo más. */
export function Logo({ size = 28, markOnly }: { size?: number; markOnly?: boolean }) {
  const { c } = useTheme();
  if (markOnly) return <LogoMark size={size * 1.3} />;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.08 }} accessibilityRole="header" accessibilityLabel="Betel+">
      <T style={{ fontFamily: fonts.displayBlack, fontSize: size, lineHeight: size * 1.2, letterSpacing: -size * 0.03, color: c.ink }}>Betel</T>
      <LogoMark size={size * 1.05} />
    </View>
  );
}
