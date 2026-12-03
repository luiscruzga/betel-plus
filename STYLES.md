# STYLES.md · Reglas de estilo de Betel+

Guía para personas y agentes de IA que toquen la interfaz. Si algo aquí contradice un gusto personal, gana este archivo.
El código de referencia vive en `apps/app/src/theme/tokens.ts` (valores) y `apps/app/src/ui/` (componentes).

## 1. La idea

Betel+ es **la libreta de notas de un colegio chileno**. Todo sale de ese mundo:

| Tema | Mundo | Fondo | Tinta | Acento |
| --- | --- | --- | --- | --- |
| Claro (por defecto), "Cuaderno" | Papel, lápiz pasta azul, lápiz rojo del profesor, destacador | `bg #F5F2EA`, `surface #FFFDF8` | `ink #16223F` | `blue #1F3FBF`, `red #C92A24`, `mark #FFDD55` |
| Oscuro, "Pizarrón" | Pizarrón verde y tiza | `bg #0F1F1A` | tiza clara | tiza azul, tiza roja, tiza amarilla |

Convención que **no se rompe nunca**: una nota aprobada (4,0 o más) es **azul**; una reprobada es **roja**. El rojo y el
azul no son decoración, son significado. No uses rojo para "peligro genérico" al lado de una nota, ni azul para adornar.

Firma visual: el **círculo a mano alzada en lápiz rojo** (`HAND_CIRCLE` en `ui/Loader.tsx`). Aparece en el isotipo, el
cargador, el promedio y las notas destacadas. Úsalo con avaricia: como mucho uno o dos por pantalla.

Segunda firma: la **pasada de destacador** (`mark`) detrás de lo nuevo (nota recién llegada, frase clave de la landing).

## 2. Colores

- Usa siempre `const { c } = useTheme()` y los nombres de la paleta: `bg`, `surface`, `sunken`, `ink`, `inkSoft`,
  `inkFaint`, `line`, `rule`, `blue`, `blueSoft`, `onBlue`, `red`, `redSoft`, `mark`, `markInk`, `green`, `greenSoft`,
  `amber`, `amberSoft`, `scrim`, `shadow`.
- **Prohibido** escribir hexadecimales en pantallas o componentes. Los únicos archivos con colores literales son
  `theme/tokens.ts`, `app.json` y `scripts/generate-icons.mjs`.
- Semántica: `green` = anotación positiva o éxito; `red` = nota roja, anotación negativa, error; `amber` = observación,
  atraso; `blue` = acción principal, nota azul, enlace; `mark` = novedad.
- Texto: `ink` para lo principal, `inkSoft` para lo secundario, `inkFaint` solo para metadatos (fechas, etiquetas).
  No bajes de `inkSoft` en texto que haya que leer.
- Cada alumno tiene un color propio (`profileColors`): se usa en su avatar y nada más.

## 3. Tipografía

- **Fraunces** (serif con carácter): títulos, cifras, notas, promedios. Variantes `hero`, `h1`, `h2`, `figure`, `figureSm`.
- **Hanken Grotesk**: todo lo demás (`h3`, `body`, `bodyStrong`, `small`, `smallStrong`, `label`).
- Usa siempre `<T v="...">` de `@/ui`. No uses `<Text>` de React Native directamente ni `fontWeight`: el peso lo da la
  familia (`fonts.bodySemi`, `fonts.displayBlack`…).
- Las cifras llevan `tabular` para que las columnas no bailen.
- Títulos en frase normal ("Hoja de vida"), no En Mayúsculas Cada Palabra ni TODO EN MAYÚSCULAS.

## 4. Espacio y forma

- Espaciado en múltiplos de 4 (`space`). Entre secciones de una pantalla: 24 en teléfono, 32 en ancho.
- Radios: `sm 6` (etiquetas), `md 10` (campos, botones, hojas), `lg 16` (diálogos), `pill` (avatares, puntos).
- Una **hoja** (`<Sheet>`) es papel sobre la mesa: `surface` con borde de 1 px `line`. Sin sombras decorativas.
- Preferir **renglones** (líneas `rule` de 1 px entre filas) antes que cajas. Una lista es un cuaderno, no un mazo de tarjetas.

## 5. Lo que no se hace

Estas cosas delatan una interfaz genérica y están vetadas:

- Degradados en textos o fondos, vidrio esmerilado, brillos, sombras de colores.
- Tarjetas dentro de tarjetas. Si necesitas agrupar dentro de una hoja, usa un renglón o un título.
- Borde izquierdo de color grueso como "acento" de una tarjeta (máximo 1 px).
- Antetítulos en versalitas espaciadas sobre cada sección ("NOVEDADES", "RESUMEN").
- Emojis como iconos. Los iconos son de `lucide-react-native`, trazo 1,7 a 2, tamaño 15 a 24.
- Rejillas de tres tarjetas idénticas con icono, título y texto. Cada bloque tiene la forma que su contenido pide.
- `alert()`, `confirm()`, `prompt()` del navegador o `Alert.alert`. Usa `useFeedback()` → `confirm`, `alert`, `toast`.
- Selectores de fecha u hora nativos. Usa `DateField`, `DateRangeField`, `TimeField`.
- Indicadores de carga giratorios genéricos (`ActivityIndicator`). Usa `Loader`/`FullScreenLoader` para esperas a
  pantalla completa y `Skeleton*` para contenido que está por llegar.

## 6. Componentes (usa estos antes de crear otros)

Todo se importa desde `@/ui`:

| Necesito… | Uso |
| --- | --- |
| Una pantalla con título, scroll, teclado y áreas seguras | `Screen` |
| Texto | `T` |
| Acción | `Button` (`primary`, `secondary`, `ghost`, `danger`; `md`, `sm`), `IconButton` |
| Campo de texto | `Field` con `kind`: `text`, `name`, `email`, `password`, `newPassword`, `number`, `run`, `search`, `multiline` |
| Número o monto | `NumberField` (miles con punto), `MoneyField` (pesos chilenos) |
| Elegir una opción | `Select` (lista), `Segmented` (2 a 5 opciones visibles), `Toggle` (sí/no) |
| Fecha, rango, hora | `DateField`, `DateRangeField`, `TimeField` |
| Ventana modal | `Dialog` (hoja inferior en teléfono, centrada en ancho) |
| Confirmar, avisar | `useFeedback()` |
| Tabla | `DataTable` (paginación, orden, columnas ajustables; `renderCard` para teléfono) |
| Una nota | `GradeMark` (`circled`, `fresh`, `muted`) |
| Estado vacío o error | `EmptyState`, `ErrorState` |
| Etiqueta de estado | `Tag` |
| Carga | `Skeleton`, `SkeletonLines`, `SkeletonRows`, `SkeletonDashboard`, `Loader` |
| Marca | `Logo`, `LogoMark` |
| Gráficos (`@/charts`) | `AverageDial`, `TrendChart`, `DumbbellChart`, `ColumnChart`, `Donut`, `Radar`, `WeekdayDots`, `Sparkline` |

Reglas de tabla: toda lista que pueda crecer usa `DataTable` con paginación del servidor, filtros en `FilterBar`
(`features/Filters.tsx`) y estado en `useListState`. En teléfono la tabla se convierte en lista con `renderCard`.

## 7. Formatos (Chile)

Todo pasa por `@/lib/format`. No formatees a mano.

| Dato | Formato | Función |
| --- | --- | --- |
| Fecha | `DD-MM-YYYY` | `fmtDate` |
| Hora | `HH:MM` en 24 h; segundos solo si aportan (`{ seconds: true }`) | `fmtTime` |
| Fecha y hora | `DD-MM-YYYY HH:MM` | `fmtDateTime`, `fmtInstant` |
| Número | miles con punto, decimales con coma (`1.234,5`) | `fmtNumber` |
| Dinero | `$1.234.567` sin decimales | `fmtCLP` |
| Nota | un decimal con coma (`6,1`) | `fmtGrade` |
| RUN | `12.345.678` | `fmtRunBody` |

## 8. Movimiento

- El movimiento explica algo: algo llegó, algo cambió, a dónde fuiste. Si no explica nada, sobra.
- Entradas: `FadeInDown` de 260 a 400 ms, escalonadas 30 a 60 ms, con tope (no más de ~12 elementos escalonados).
- Curva estándar: `Easing.bezier(0.16, 1, 0.3, 1)`. Nada de rebotes ni elásticos.
- Los gráficos se dibujan una vez al aparecer (`useDrawProgress`).
- Cambio de tema: revelado circular desde el punto del toque (View Transitions en web, círculo animado en Android).
  Es el único efecto "grande" dentro de la app; no agregues otro que compita.
- Respeta `prefers-reduced-motion`: sin animación, el contenido debe quedar en su estado final.
- La landing (`app/index.tsx`) es el único lugar con efectos ligados al scroll (hoja que se endereza, escena fija de la
  semana, destacador). Dentro de la app no hay parallax.

## 9. Responsive y plataforma

- Tres anchos (`useLayout()`): teléfono `< 720`, tableta `720 a 1079`, escritorio `≥ 1080`.
  Teléfono: pestañas inferiores y hojas desde abajo. Tableta y escritorio: barra lateral colapsable (248 ↔ 72 px).
- Diseña primero el teléfono. Los bloques usan `flexBasis` + `flexWrap` para reacomodarse solos; evita `if (isPhone)`
  salvo para cambiar de patrón (tabla ↔ lista, fila ↔ columna).
- Áreas seguras: `Screen` y `AppShell` ya aplican los *insets*. Si creas una vista a pantalla completa, usa
  `useSafeAreaInsets()`; nada puede quedar bajo la hora, la batería o la barra de gestos.
- Teclado: los formularios van dentro de `Screen` o `Dialog` (ambos usan `react-native-keyboard-controller`), que
  desplazan el campo enfocado por encima del teclado.
- Objetivos táctiles de 44 px como mínimo. Estados `pressed` y `hovered` en todo lo que se puede tocar.

## 10. Voz

- Español de Chile, de tú, directo y cálido. "Agrega a tu primer alumno", no "No se encontraron registros".
- Vocabulario del portal: Calificaciones, Hoja de vida, Atrasos, Comunicaciones, Calendario, Horario, apoderado, alumno.
- Los errores dicen qué pasó y qué hacer: "No pudimos entrar al portal. Si cambiaste la clave, actualízala con el lápiz."
- Sin signos de exclamación en serie, sin "¡Ups!", sin jerga técnica (nada de "token", "sincronización fallida 500").
- Los botones nombran la acción y su resultado coincide con el aviso posterior: "Quitar alumno" → "Dani fue quitado."

## 11. Accesibilidad

- Contraste AA como mínimo en ambos temas (los tokens ya lo cumplen; no inventes combinaciones).
- Todo control lleva `accessibilityRole` y, si no tiene texto visible, `accessibilityLabel`.
- El color nunca es la única señal: una nota roja además se anuncia como "roja"; una comunicación sin leer tiene punto y
  texto en negrita.
- Foco visible en web (definido en `global.css`).
