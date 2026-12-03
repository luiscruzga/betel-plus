import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import Animated, { Easing, FadeIn, FadeOut, SlideInDown, SlideOutDown, ZoomIn, ZoomOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

import { IconButton } from './Button';
import { T } from './Text';
import { useLayout } from './useLayout';

export type DialogProps = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Ancho máximo en pantallas anchas. */
  width?: number;
  /** Si es false, tocar fuera no cierra (confirmaciones destructivas). */
  dismissable?: boolean;
  scroll?: boolean;
};

const ease = Easing.bezier(0.16, 1, 0.3, 1);

/** Único modal de la app: hoja inferior en teléfonos, ventana centrada en pantallas anchas. */
export function Dialog({ visible, onClose, title, subtitle, children, footer, width = 460, dismissable = true, scroll = true }: DialogProps) {
  const { c } = useTheme();
  const { isPhone, height } = useLayout();
  const insets = useSafeAreaInsets();
  const Body = scroll ? ScrollView : View;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <View style={[styles.root, isPhone ? { justifyContent: 'flex-end' } : { justifyContent: 'center', alignItems: 'center', padding: 24 }]}>
          <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(140)} style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }]}>
            <Pressable style={{ flex: 1 }} onPress={dismissable ? onClose : undefined} accessibilityLabel="Cerrar" />
          </Animated.View>
          <Animated.View
            entering={isPhone ? SlideInDown.duration(320).easing(ease) : ZoomIn.duration(220).easing(ease)}
            exiting={isPhone ? SlideOutDown.duration(200) : ZoomOut.duration(140)}
            accessibilityViewIsModal
            style={[
              styles.sheet,
              { backgroundColor: c.surface, borderColor: c.line, shadowColor: c.shadow, maxHeight: height - insets.top - 24 },
              isPhone
                ? { borderTopLeftRadius: 22, borderTopRightRadius: 22, borderBottomWidth: 0, paddingBottom: Math.max(insets.bottom, 16) }
                : { width: '100%', maxWidth: width, borderRadius: radius.lg },
            ]}>
            {isPhone ? <View style={[styles.grip, { backgroundColor: c.line }]} /> : null}
            {title ? (
              <View style={styles.header}>
                <View style={{ flex: 1, gap: 2 }}>
                  <T v="h2" accessibilityRole="header">
                    {title}
                  </T>
                  {subtitle ? (
                    <T v="small" color="inkSoft">
                      {subtitle}
                    </T>
                  ) : null}
                </View>
                <IconButton icon={X} label="Cerrar" onPress={onClose} size={36} />
              </View>
            ) : null}
            <Body style={{ flexShrink: 1 }} {...(scroll ? { contentContainerStyle: styles.body, keyboardShouldPersistTaps: 'handled' as const } : { style: [styles.body, { flexShrink: 1 }] })}>
              {children}
            </Body>
            {footer ? <View style={[styles.footer, { borderTopColor: c.line }]}>{footer}</View> : null}
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  sheet: { borderWidth: 1, shadowOpacity: 0.18, shadowRadius: 32, shadowOffset: { width: 0, height: 12 }, elevation: 12, overflow: 'hidden' },
  grip: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginTop: 10 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 4 },
  body: { paddingHorizontal: 20, paddingVertical: 16, gap: 14 },
  footer: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, paddingHorizontal: 20, paddingVertical: 14, borderTopWidth: 1, flexWrap: 'wrap' },
});
