/**
 * Tokens de diseño de Betel+. El mundo visual es el cuaderno escolar chileno:
 * papel, tinta azul, lápiz rojo de corrección y destacador en claro; pizarrón y tiza en oscuro.
 * Ver STYLES.md en la raíz del repositorio antes de añadir colores o tamaños nuevos.
 */

export type ThemeName = 'light' | 'dark';

export type Palette = {
  name: ThemeName;
  /** Fondo de página: papel / pizarrón. */
  bg: string;
  /** Superficie elevada: hoja suelta / tablero más claro. */
  surface: string;
  /** Superficie hundida: campos, filas alternas. */
  sunken: string;
  ink: string;
  inkSoft: string;
  inkFaint: string;
  /** Filete de 1 px entre zonas. */
  line: string;
  /** Renglón del cuaderno (decorativo, bajo contraste). */
  rule: string;
  /** Tinta azul: acción principal y "nota azul" (aprobada). */
  blue: string;
  blueSoft: string;
  onBlue: string;
  /** Lápiz rojo: "nota roja", anotación negativa, errores. */
  red: string;
  redSoft: string;
  /** Destacador: novedades sin leer. */
  mark: string;
  markInk: string;
  /** Anotación positiva / estado correcto. */
  green: string;
  greenSoft: string;
  /** Observación neutra. */
  amber: string;
  amberSoft: string;
  scrim: string;
  shadow: string;
};

export const palettes: Record<ThemeName, Palette> = {
  light: {
    name: 'light',
    bg: '#F5F2EA',
    surface: '#FFFDF8',
    sunken: '#ECE8DC',
    ink: '#16223F',
    inkSoft: '#46526F',
    inkFaint: '#687290',
    line: '#D9D3C4',
    rule: '#CCD8EC',
    blue: '#1F3FBF',
    blueSoft: '#E2E8FB',
    onBlue: '#FFFDF8',
    red: '#C92A24',
    redSoft: '#FBE4E0',
    mark: '#FFDD55',
    markInk: '#3A2E00',
    green: '#1B7248',
    greenSoft: '#DDF0E4',
    amber: '#8A5A00',
    amberSoft: '#F8EBCB',
    scrim: 'rgba(22,34,63,0.42)',
    shadow: '#16223F',
  },
  dark: {
    name: 'dark',
    bg: '#0F1F1A',
    surface: '#172A23',
    sunken: '#0B1814',
    ink: '#EDEFE6',
    inkSoft: '#B4C2B8',
    inkFaint: '#8C9D92',
    line: '#2B4138',
    rule: '#223A31',
    blue: '#9DB8FF',
    blueSoft: '#1E3350',
    onBlue: '#0B1730',
    red: '#FF9384',
    redSoft: '#44231F',
    mark: '#FFE27A',
    markInk: '#2E2500',
    green: '#86DBAB',
    greenSoft: '#173B2A',
    amber: '#F2CB6B',
    amberSoft: '#3D3216',
    scrim: 'rgba(3,10,8,0.62)',
    shadow: '#000000',
  },
};

/** Familias cargadas en src/app/_layout.tsx. */
export const fonts = {
  display: 'Fraunces_600SemiBold',
  displayItalic: 'Fraunces_500Medium_Italic',
  displayBlack: 'Fraunces_900Black',
  body: 'HankenGrotesk_400Regular',
  bodyMedium: 'HankenGrotesk_500Medium',
  bodySemi: 'HankenGrotesk_600SemiBold',
  bodyBold: 'HankenGrotesk_700Bold',
} as const;

/** Escala de espaciado en múltiplos de 4. */
export const space = { 0: 0, 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48, 16: 64, 20: 80 } as const;

export const radius = { sm: 6, md: 10, lg: 16, pill: 999 } as const;

/** Escala tipográfica (tamaño / interlínea). */
export const type = {
  hero: { fontFamily: fonts.displayBlack, fontSize: 56, lineHeight: 58, letterSpacing: -1.6 },
  h1: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38, letterSpacing: -0.6 },
  h2: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30, letterSpacing: -0.3 },
  h3: { fontFamily: fonts.bodySemi, fontSize: 17, lineHeight: 24 },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.bodySemi, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  smallStrong: { fontFamily: fonts.bodySemi, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fonts.bodySemi, fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
  /** Notas y cifras grandes: siempre la serif. */
  figure: { fontFamily: fonts.display, fontSize: 40, lineHeight: 44, letterSpacing: -1 },
  figureSm: { fontFamily: fonts.display, fontSize: 22, lineHeight: 26, letterSpacing: -0.4 },
} as const;

export type TypeVariant = keyof typeof type;

export const breakpoints = { tablet: 720, desktop: 1080 } as const;

/** Curvas: salida exponencial para entradas, estándar para cambios de estado. */
export const motion = {
  fast: 140,
  base: 240,
  slow: 420,
  easeOut: [0.16, 1, 0.3, 1] as const,
};

/** Color de cada perfil de alumno (clave guardada en la API). */
export const profileColors: Record<string, { light: string; dark: string; label: string }> = {
  azul: { light: '#1F3FBF', dark: '#9DB8FF', label: 'Azul' },
  rojo: { light: '#C92A24', dark: '#FF9384', label: 'Rojo' },
  verde: { light: '#1B7248', dark: '#86DBAB', label: 'Verde' },
  ambar: { light: '#9A6400', dark: '#F2CB6B', label: 'Ámbar' },
  morado: { light: '#6A3FA8', dark: '#C9A9F5', label: 'Morado' },
  tinta: { light: '#16223F', dark: '#EDEFE6', label: 'Tinta' },
};
