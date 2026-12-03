import type { ReactNode } from 'react';
import { RefreshControl, View, type StyleProp, type ViewStyle } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';

import { T } from './Text';
import { useLayout } from './useLayout';

/**
 * Contenedor de pantalla dentro de la app: scroll que esquiva el teclado (el campo enfocado siempre queda visible),
 * ancho máximo de lectura y "tirar para actualizar". Las zonas seguras las aplica AppShell.
 */
export function Screen({ title, subtitle, right, children, onRefresh, refreshing, maxWidth = 1120, contentStyle }: { title?: string; subtitle?: string; right?: ReactNode; children: ReactNode; onRefresh?: () => void; refreshing?: boolean; maxWidth?: number; contentStyle?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const { isPhone } = useLayout();
  return (
    <KeyboardAwareScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{ paddingHorizontal: isPhone ? 16 : 32, paddingTop: isPhone ? 16 : 28, paddingBottom: isPhone ? 32 : 56, alignItems: 'center' }}
      keyboardShouldPersistTaps="handled"
      bottomOffset={24}
      showsVerticalScrollIndicator={!isPhone}
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={c.blue} colors={[c.blue]} progressBackgroundColor={c.surface} /> : undefined}>
      <View style={[{ width: '100%', maxWidth, gap: isPhone ? 24 : 32 }, contentStyle]}>
        {title ? (
          <Animated.View entering={FadeInDown.duration(320)} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
            <View style={{ flex: 1, minWidth: 200, gap: 4 }}>
              <T v="h1" accessibilityRole="header">
                {title}
              </T>
              {subtitle ? <T color="inkSoft">{subtitle}</T> : null}
            </View>
            {right}
          </Animated.View>
        ) : null}
        {children}
      </View>
    </KeyboardAwareScrollView>
  );
}
