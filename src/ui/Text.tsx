import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { type, type Palette, type TypeVariant } from '@/theme/tokens';

type ColorKey = Exclude<keyof Palette, 'name'>;

export type TProps = RNTextProps & {
  v?: TypeVariant;
  color?: ColorKey;
  center?: boolean;
  /** Cifras alineadas en columnas (tablas, horas). */
  tabular?: boolean;
};

/** Texto de la app. Siempre pasa por la escala tipográfica de tokens.ts. */
export function T({ v = 'body', color = 'ink', center, tabular, style, ...rest }: TProps) {
  const { c } = useTheme();
  return (
    <RNText
      {...rest}
      style={[type[v], { color: c[color] }, center && { textAlign: 'center' }, tabular && { fontVariant: ['tabular-nums'] }, style]}
    />
  );
}
