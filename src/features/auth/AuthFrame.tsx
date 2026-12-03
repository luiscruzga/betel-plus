import { Link } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { GradeMark, Logo, T, useLayout } from '@/ui';

/** Hoja de cuaderno con renglones y margen rojo: el panel de marca de las pantallas de acceso. */
function NotebookPanel() {
  const { c } = useTheme();
  const rows = [
    { subject: 'Lengua y Literatura', grade: 6.1 },
    { subject: 'Matemática', grade: 5.8 },
    { subject: 'Historia', grade: 3.6 },
    { subject: 'Inglés', grade: 6.5 },
    { subject: 'Biología', grade: 7.0 },
  ];
  return (
    <View style={{ flexBasis: '46%', flexGrow: 0, flexShrink: 0, maxWidth: 680, backgroundColor: c.surface, borderRightWidth: 1, borderRightColor: c.line, padding: 56, justifyContent: 'space-between', overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: 40, top: 0, bottom: 0, width: 1, backgroundColor: c.red, opacity: 0.45 }} />
      <Logo size={30} />
      <View style={{ gap: 0 }}>
        <T style={{ fontFamily: fonts.displayBlack, fontSize: 46, lineHeight: 50, letterSpacing: -1.4, color: c.ink, maxWidth: 440, marginBottom: 28 }}>La libreta de notas, sin esperar la reunión.</T>
        {rows.map((r, i) => (
          <Animated.View key={r.subject} entering={FadeInDown.delay(200 + i * 90).duration(420)} style={{ flexDirection: 'row', alignItems: 'center', height: 54, borderBottomWidth: 1, borderBottomColor: c.rule, maxWidth: 420 }}>
            <T color="inkSoft" style={{ flex: 1 }}>
              {r.subject}
            </T>
            <GradeMark value={r.grade} circled={i === 4} fresh={i === 1} />
          </Animated.View>
        ))}
      </View>
      <T v="small" color="inkFaint" style={{ maxWidth: 420 }}>
        Betel+ es un proyecto independiente. Lee tus datos del portal Betel Colegios con el usuario y la clave del alumno.
      </T>
    </View>
  );
}

export function AuthFrame({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  const { c } = useTheme();
  const { isDesktop, isPhone } = useLayout();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: c.bg }}>
      {isDesktop ? <NotebookPanel /> : null}
      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        bottomOffset={28}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingTop: insets.top + 32, paddingBottom: insets.bottom + 32, paddingHorizontal: isPhone ? 20 : 40 }}>
        <Animated.View entering={FadeInDown.duration(360)} style={{ width: '100%', maxWidth: 400, gap: 24 }}>
          {isDesktop ? null : (
            <Link href="/" asChild>
              <Pressable accessibilityRole="link" accessibilityLabel="Betel+, volver al inicio" style={{ alignSelf: 'flex-start' }}>
                <Logo size={28} />
              </Pressable>
            </Link>
          )}
          <View style={{ gap: 6 }}>
            <T v="h1" accessibilityRole="header">
              {title}
            </T>
            {subtitle ? <T color="inkSoft">{subtitle}</T> : null}
          </View>
          {children}
          {footer}
        </Animated.View>
      </KeyboardAwareScrollView>
    </View>
  );
}

export function TextLink({ href, label }: { href: string; label: string }) {
  const { c } = useTheme();
  return (
    <Link href={href as never} asChild>
      <Pressable accessibilityRole="link" hitSlop={8}>
        <T v="bodyStrong" style={{ color: c.blue, textDecorationLine: 'underline', textDecorationColor: c.blue }}>
          {label}
        </T>
      </Pressable>
    </Link>
  );
}
