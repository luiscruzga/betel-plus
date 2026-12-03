import { Redirect, useRouter } from 'expo-router';
import Head from 'expo-router/head';
import { ArrowRight, BellRing, CalendarDays, ChartNoAxesCombined, Moon, Sun, Table2, Users, Zap, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, View, useWindowDimensions, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import Animated, { Extrapolation, interpolate, runOnJS, useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';

import { useAuth } from '@/auth';
import { BigGrade, Marked, Page, Reveal } from '@/features/landing/parts';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { Button, IconButton, Logo, LogoMark, T, Tag, useLayout } from '@/ui';

const REPORT = [
  { subject: 'Lengua y Literatura', grades: ['6,1', '5,4', '6,6'], avg: '6,0' },
  { subject: 'Matemática', grades: ['5,8', '4,9', '6,3'], avg: '5,7' },
  { subject: 'Historia y Geografía', grades: ['3,6', '5,0'], avg: '4,3', red: 0 },
  { subject: 'Ciencias Naturales', grades: ['6,8', '7,0', '6,4'], avg: '6,7' },
  { subject: 'Inglés', grades: ['6,5', '6,9'], avg: '6,7' },
];

const WEEK = [
  { when: 'Lunes 08:14', push: 'Nota nueva: 5,8 en Matemática', title: 'Aparece una nota', text: 'El profesor la sube al portal y a los minutos vibra tu teléfono. Con la asignatura, la evaluación y cómo queda el promedio.', row: 'Matemática · Prueba de fracciones', grade: '5,8' },
  { when: 'Martes 16:40', push: 'Anotación positiva en Ciencias', title: 'Queda algo en la hoja de vida', text: 'Positiva, negativa u observación: la lees completa sin entrar a buscarla.', row: 'Hoja de vida · Ayudó a ordenar el laboratorio', tag: 'Positiva' },
  { when: 'Miércoles 07:58', push: 'Atraso registrado: 08:07', title: 'Llegó tarde', text: 'La hora exacta de llegada, y con las semanas, qué día se les hace más difícil salir a tiempo.', row: 'Atraso · Llegada a las 08:07', tag: '7 min' },
  { when: 'Jueves 12:30', push: 'Comunicación: Reunión de apoderados', title: 'El colegio escribe', text: 'Las comunicaciones llegan con su texto y adjuntos. Las no leídas quedan marcadas hasta que las abras.', row: 'Comunicación · Reunión de apoderados, 19:00', tag: 'Sin leer' },
  { when: 'Viernes 18:00', push: 'Promedio del semestre: 6,1', title: 'Y el promedio se mueve solo', text: 'Semestre y año siempre arriba, en la cabecera. Sin sacar cuentas, sin esperar el informe.', row: 'Promedio del semestre', grade: '6,1', final: true },
];

const FEATURES: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: BellRing, title: 'Avisos en el teléfono y el navegador', text: 'Notas, anotaciones, atrasos, comunicaciones y eventos. Eliges cuáles y a qué horas no molestar.' },
  { icon: Users, title: 'Todos tus hijos, un toque', text: 'Guarda el usuario de cada alumno una vez, de cualquier colegio Betel, y cambia entre ellos desde la cabecera.' },
  { icon: ChartNoAxesCombined, title: 'Gráficos que responden preguntas', text: 'Qué ramo subió, cuál bajó, cómo va el año mes a mes y en qué tramo se concentran las notas.' },
  { icon: Table2, title: 'Tablas para buscar en serio', text: 'Filtra por asignatura, periodo y fechas. Ordena, pagina y ajusta el ancho de cada columna.' },
  { icon: CalendarDays, title: 'Pruebas y horario en un calendario', text: 'El mes completo con las evaluaciones marcadas en rojo y el horario de clases de la semana.' },
  { icon: Zap, title: 'Abre al instante', text: 'Los datos quedan guardados: lo último que viste aparece de inmediato y se actualiza por debajo.' },
];

function Nav({ scrollY, onTheme }: { scrollY: SharedValue<number>; onTheme: (e: GestureResponderEvent) => void }) {
  const { c, name } = useTheme();
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const { isPhone } = useLayout();
  const line = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.value, [0, 80], [0, 1], Extrapolation.CLAMP) }));
  return (
    <View style={{ position: 'sticky' as never, top: 0, zIndex: 20, backgroundColor: c.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: isPhone ? 16 : 40, height: 68, maxWidth: 1240, width: '100%', alignSelf: 'center' }}>
        <Logo size={isPhone ? 24 : 28} />
        <View style={{ flex: 1 }} />
        <IconButton icon={name === 'dark' ? Sun : Moon} label={name === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'} onPress={onTheme} />
        {isSignedIn ? (
          <Button label="Ir a mi libreta" size="sm" onPress={() => router.push('/inicio')} style={{ alignSelf: 'center' }} />
        ) : (
          <>
            <Button label="Ingresar" size="sm" onPress={() => router.push('/ingresar')} style={{ alignSelf: 'center' }} />
          </>
        )}
      </View>
      <Animated.View style={[{ height: 1, backgroundColor: c.line }, line]} />
    </View>
  );
}

function Hero({ scrollY }: { scrollY: SharedValue<number> }) {
  const { c } = useTheme();
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const { isPhone, isDesktop } = useLayout();
  const { height } = useWindowDimensions();
  // La hoja parte ladeada sobre la mesa y se endereza mientras bajas.
  const sheet = useAnimatedStyle(() => {
    const p = interpolate(scrollY.value, [0, height * 0.7], [0, 1], Extrapolation.CLAMP);
    return { transform: [{ perspective: 1400 }, { rotateX: `${(1 - p) * 14}deg` }, { rotateZ: `${(1 - p) * -3.5}deg` }, { translateY: -p * 40 }, { scale: 0.96 + p * 0.04 }] };
  });
  const headline = isPhone ? { fontSize: 44, lineHeight: 46, letterSpacing: -1.2 } : isDesktop ? { fontSize: 84, lineHeight: 82, letterSpacing: -3 } : { fontSize: 64, lineHeight: 64, letterSpacing: -2 };
  const H = ({ children }: { children: string }) => (
    <T accessibilityRole="header" style={{ fontFamily: fonts.displayBlack, color: c.ink, ...headline }}>
      {children}
    </T>
  );
  return (
    <View style={{ paddingHorizontal: isPhone ? 20 : 40, paddingTop: isPhone ? 36 : 72, paddingBottom: isPhone ? 56 : 110, maxWidth: 1240, width: '100%', alignSelf: 'center', gap: isPhone ? 44 : 72 }}>
      <View style={{ gap: 26, maxWidth: 980 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: headline.fontSize * 0.26, alignItems: 'flex-end' }}>
          <H>La libreta de notas,</H>
          <Marked delay={500} active>
            <H>sin esperar</H>
          </Marked>
          <H>la reunión.</H>
        </View>
        <T style={{ fontSize: isPhone ? 17 : 21, lineHeight: isPhone ? 26 : 32, color: c.inkSoft, maxWidth: 620 }}>
          Betel+ revisa el portal de tu colegio por ti y te avisa cuando aparece una nota, una anotación, un atraso o una comunicación. El promedio, siempre a la vista.
        </T>
        <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Button label={isSignedIn ? 'Ir a mi libreta' : 'Ingresar con mi clave del portal'} iconRight={ArrowRight} onPress={() => router.push(isSignedIn ? '/inicio' : '/ingresar')} />
        </View>
        <T v="small" color="inkFaint">
          Para apoderados de colegios que usan Betel Colegios. Web y Android.
        </T>
      </View>

      <Animated.View style={sheet}>
        <Page style={{ paddingVertical: isPhone ? 20 : 34, paddingLeft: isPhone ? 52 : 76, paddingRight: isPhone ? 16 : 44 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, marginBottom: 14 }}>
            <View style={{ flex: 1 }}>
              <T v={isPhone ? 'h2' : 'h1'}>Informe de notas</T>
              <T v="small" color="inkSoft">
                Primer semestre · 7.º básico B
              </T>
            </View>
            <View style={{ alignItems: 'center' }}>
              <BigGrade text="6,1" size={isPhone ? 84 : 124} circled delay={900} />
              <T v="label" color="inkFaint">
                Promedio
              </T>
            </View>
          </View>
          {REPORT.map((r) => (
            <View key={r.subject} style={{ flexDirection: 'row', alignItems: 'center', minHeight: isPhone ? 46 : 54, borderTopWidth: 1, borderTopColor: c.rule, gap: 12 }}>
              <T v={isPhone ? 'small' : 'body'} style={{ flex: 1 }} numberOfLines={1}>
                {r.subject}
              </T>
              {isPhone
                ? null
                : r.grades.map((g, i) => (
                    <T key={i} tabular style={{ fontFamily: fonts.display, fontSize: 19, width: 44, textAlign: 'center', color: r.red === i ? c.red : c.blue }}>
                      {g}
                    </T>
                  ))}
              <T tabular style={{ fontFamily: fonts.display, fontSize: isPhone ? 19 : 23, width: 56, textAlign: 'right', color: c.ink }}>
                {r.avg}
              </T>
            </View>
          ))}
        </Page>
      </Animated.View>
    </View>
  );
}

/** Escena fija: una semana de novedades escrita renglón a renglón mientras se hace scroll. */
function WeekScene({ scrollY }: { scrollY: SharedValue<number> }) {
  const { c } = useTheme();
  const { isPhone, isDesktop } = useLayout();
  const { height } = useWindowDimensions();
  const top = useSharedValue(0);
  const [step, setStep] = useState(0);
  const sectionHeight = height * (WEEK.length + 0.6);
  const travel = sectionHeight - height;

  useAnimatedReaction(
    () => Math.min(WEEK.length - 1, Math.max(0, Math.floor(((scrollY.value - top.value) / travel) * WEEK.length))),
    (next, prev) => {
      if (next !== prev) runOnJS(setStep)(next);
    },
  );
  const pencil = useAnimatedStyle(() => ({ transform: [{ scaleX: interpolate(scrollY.value - top.value, [0, travel], [0, 1], Extrapolation.CLAMP) }] }));
  const current = WEEK[step];
  const rowH = isPhone ? 58 : 66;

  return (
    <View onLayout={(e: LayoutChangeEvent) => (top.value = e.nativeEvent.layout.y)} style={{ height: sectionHeight, backgroundColor: c.sunken }}>
      <View style={{ position: 'sticky' as never, top: 0, height, justifyContent: 'center', paddingTop: 68, overflow: 'hidden' }}>
        <View style={{ flexDirection: isDesktop ? 'row' : 'column', gap: isPhone ? 20 : 56, paddingHorizontal: isPhone ? 20 : 40, maxWidth: 1240, width: '100%', alignSelf: 'center', alignItems: isDesktop ? 'center' : 'stretch' }}>
          <View style={{ flex: isDesktop ? 1 : undefined, gap: isPhone ? 10 : 18 }}>
            <T v={isPhone ? 'h2' : 'h1'} color="inkSoft">
              Una semana cualquiera
            </T>
            {isDesktop ? (
              WEEK.map((w, i) => (
                <View key={w.when} style={{ opacity: i === step ? 1 : 0.32, gap: 4, transitionProperty: 'opacity', transitionDuration: '260ms' } as never}>
                  <T v="label" color="inkFaint" tabular>
                    {w.when}
                  </T>
                  <T style={{ fontFamily: fonts.display, fontSize: 30, lineHeight: 36, letterSpacing: -0.6, color: c.ink }}>{w.title}</T>
                  {i === step ? (
                    <T color="inkSoft" style={{ maxWidth: 440, fontSize: 16, lineHeight: 25 }}>
                      {w.text}
                    </T>
                  ) : null}
                </View>
              ))
            ) : (
              <View style={{ gap: 4, minHeight: isPhone ? 150 : 120 }}>
                <T v="label" color="inkFaint" tabular>
                  {current.when}
                </T>
                <T style={{ fontFamily: fonts.display, fontSize: isPhone ? 28 : 34, lineHeight: isPhone ? 33 : 40, letterSpacing: -0.6, color: c.ink }}>{current.title}</T>
                <T color="inkSoft" style={{ fontSize: 16, lineHeight: 24 }}>
                  {current.text}
                </T>
              </View>
            )}
          </View>

          <View style={{ flex: isDesktop ? 1.1 : undefined, gap: 14 }}>
            <View key={step} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: isDesktop ? 'flex-end' : 'stretch', backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14, maxWidth: 380, animationName: 'bp-push-in', animationDuration: '420ms', animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' } as never} accessibilityLiveRegion="polite">
              <LogoMark size={30} />
              <View style={{ flex: 1 }}>
                <T v="label" color="inkFaint">
                  Betel+ · ahora
                </T>
                <T v="smallStrong" numberOfLines={1}>
                  {current.push}
                </T>
              </View>
            </View>
            <Page lines={WEEK.length} lineHeight={rowH} style={{ height: rowH * WEEK.length + 1 }}>
              {WEEK.map((w, i) => {
                const on = i <= step;
                return (
                  <View key={w.when} style={{ height: rowH, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 52, paddingRight: isPhone ? 10 : 20, opacity: on ? 1 : 0, transform: [{ translateX: on ? 0 : -14 }], transitionProperty: 'opacity, transform', transitionDuration: '380ms', transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' } as never}>
                    <T v={w.final ? 'bodyStrong' : isPhone ? 'small' : 'body'} style={{ flex: 1 }} numberOfLines={2}>
                      {w.row}
                    </T>
                    {w.tag ? (
                      <View style={{ alignSelf: 'center' }}>
                        <Tag label={w.tag} tone={i === 1 ? 'green' : i === 2 ? 'amber' : 'red'} />
                      </View>
                    ) : null}
                    {w.grade ? (
                      w.final ? (
                        <BigGrade text={w.grade} size={rowH - 4} circled active={on} delay={200} />
                      ) : (
                        <Marked active={on} delay={250}>
                          <T tabular style={{ fontFamily: fonts.display, fontSize: 24, lineHeight: 30, color: c.blue }}>
                            {w.grade}
                          </T>
                        </Marked>
                      )
                    ) : null}
                  </View>
                );
              })}
            </Page>
            <View style={{ height: 3, backgroundColor: c.line, borderRadius: 2, overflow: 'hidden' }} accessibilityElementsHidden>
              <Animated.View style={[{ flex: 1, backgroundColor: c.red, transformOrigin: 'left center' }, pencil]} />
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

function Features() {
  const { c } = useTheme();
  const { isPhone } = useLayout();
  return (
    <View style={{ paddingHorizontal: isPhone ? 20 : 40, paddingVertical: isPhone ? 64 : 120, maxWidth: 1240, width: '100%', alignSelf: 'center', gap: isPhone ? 28 : 56 }}>
      <Reveal>
        <T accessibilityRole="header" style={{ fontFamily: fonts.displayBlack, fontSize: isPhone ? 34 : 56, lineHeight: isPhone ? 38 : 60, letterSpacing: isPhone ? -0.8 : -1.8, color: c.ink, maxWidth: 820 }}>
          Todo lo del portal. Ordenado como lo leería un apoderado.
        </T>
      </Reveal>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 56 }}>
        {FEATURES.map((f, i) => (
          <Reveal key={f.title} delay={(i % 2) * 90} style={{ flexGrow: 1, flexBasis: 420, maxWidth: '100%', flexDirection: 'row', gap: 18, paddingVertical: 24, borderTopWidth: 1, borderTopColor: c.line }}>
            <f.icon size={24} color={c.blue} strokeWidth={1.7} />
            <View style={{ flex: 1, gap: 6 }}>
              <T style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 28, letterSpacing: -0.3, color: c.ink }}>{f.title}</T>
              <T color="inkSoft" style={{ fontSize: 16, lineHeight: 25, maxWidth: 460 }}>
                {f.text}
              </T>
            </View>
          </Reveal>
        ))}
      </View>
    </View>
  );
}

function DayNight({ onTheme }: { onTheme: (e: GestureResponderEvent) => void }) {
  const { c, name } = useTheme();
  const { isPhone } = useLayout();
  return (
    <View style={{ backgroundColor: c.sunken }}>
      <View style={{ paddingHorizontal: isPhone ? 20 : 40, paddingVertical: isPhone ? 56 : 104, maxWidth: 1240, width: '100%', alignSelf: 'center', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: isPhone ? 28 : 64 }}>
        <Reveal style={{ flexGrow: 1, flexBasis: 380, gap: 16 }}>
          <T accessibilityRole="header" style={{ fontFamily: fonts.displayBlack, fontSize: isPhone ? 32 : 48, lineHeight: isPhone ? 36 : 52, letterSpacing: -1.2, color: c.ink }}>
            {name === 'dark' ? 'De noche, pizarrón.' : 'De día, cuaderno.'}
          </T>
          <T color="inkSoft" style={{ fontSize: 17, lineHeight: 27, maxWidth: 480 }}>
            {name === 'dark' ? 'Tiza sobre verde oscuro, para revisar las notas con la luz apagada. Vuelve al papel cuando quieras.' : 'Papel, tinta azul y lápiz rojo. Y cuando oscurece, la misma libreta se vuelve pizarrón con tiza.'}
          </T>
          <View style={{ flexDirection: 'row' }}>
            <Button label={name === 'dark' ? 'Volver al cuaderno' : 'Pasar al pizarrón'} icon={name === 'dark' ? Sun : Moon} variant="secondary" onPress={onTheme} />
          </View>
        </Reveal>
        <Reveal delay={120} style={{ flexGrow: 1, flexBasis: 320, flexDirection: 'row', justifyContent: 'center', gap: isPhone ? 8 : 20 }}>
          {[
            { text: '7,0', circled: true },
            { text: '5,4' },
            { text: '3,8', red: true },
          ].map((g) => (
            <BigGrade key={g.text} text={g.text} size={isPhone ? 100 : 148} red={g.red} circled={g.circled} />
          ))}
        </Reveal>
      </View>
    </View>
  );
}

function Closing() {
  const { c } = useTheme();
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const { isPhone } = useLayout();
  return (
    <View style={{ paddingHorizontal: isPhone ? 20 : 40, paddingTop: isPhone ? 72 : 140, paddingBottom: 40, maxWidth: 1240, width: '100%', alignSelf: 'center', gap: isPhone ? 56 : 110 }}>
      <Reveal style={{ alignItems: 'flex-start', gap: 26 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, alignItems: 'flex-end' }}>
          <T accessibilityRole="header" style={{ fontFamily: fonts.displayBlack, fontSize: isPhone ? 40 : 76, lineHeight: isPhone ? 44 : 78, letterSpacing: isPhone ? -1 : -2.6, color: c.ink }}>
            Entérate
          </T>
          <Marked delay={200}>
            <T style={{ fontFamily: fonts.displayBlack, fontSize: isPhone ? 40 : 76, lineHeight: isPhone ? 44 : 78, letterSpacing: isPhone ? -1 : -2.6, color: c.ink }}>el mismo día.</T>
          </Marked>
        </View>
        <T color="inkSoft" style={{ fontSize: 18, lineHeight: 28, maxWidth: 560 }}>
          Entra con el usuario y la clave del portal de tu colegio, sin crear otra cuenta, y deja que Betel+ haga la revisión diaria.
        </T>
        <Button label={isSignedIn ? 'Ir a mi libreta' : 'Ingresar con mi clave del portal'} iconRight={ArrowRight} onPress={() => router.push(isSignedIn ? '/inicio' : '/ingresar')} />
      </Reveal>
      <View style={{ borderTopWidth: 1, borderTopColor: c.line, paddingTop: 24, flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between' }}>
        <Logo size={20} />
        <T v="small" color="inkFaint" style={{ maxWidth: 640 }}>
          Betel+ es un proyecto independiente, sin relación con Betel Colegios ni con los establecimientos. Usa el usuario y la clave del alumno solo para leer sus datos del portal.
        </T>
      </View>
    </View>
  );
}

export default function Landing() {
  const { c, toggle } = useTheme();
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  if (Platform.OS !== 'web') return <Redirect href="/inicio" />;
  const onTheme = (e: GestureResponderEvent) => toggle({ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY });
  return (
    <>
      <Head>
        <title>Betel+ · La libreta de notas, sin esperar la reunión</title>
        <meta name="description" content="Betel+ revisa el portal Betel Colegios por ti y te avisa de notas, anotaciones, atrasos y comunicaciones. Promedios siempre a la vista. Web y Android." />
      </Head>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} style={{ flex: 1, backgroundColor: c.bg }} stickyHeaderIndices={undefined}>
        <Nav scrollY={scrollY} onTheme={onTheme} />
        <Hero scrollY={scrollY} />
        <WeekScene scrollY={scrollY} />
        <Features />
        <DayNight onTheme={onTheme} />
        <Closing />
      </Animated.ScrollView>
    </>
  );
}
