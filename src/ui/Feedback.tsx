import { AlertTriangle, Check, Info, X } from 'lucide-react-native';
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutUp, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

import { Button } from './Button';
import { Dialog } from './Dialog';
import { T } from './Text';

type ConfirmOptions = { title: string; message?: string; confirmLabel?: string; cancelLabel?: string; tone?: 'default' | 'danger' };
type AlertOptions = { title: string; message?: string; okLabel?: string };
type ToastTone = 'info' | 'success' | 'error';
type Toast = { id: number; tone: ToastTone; text: string };

type FeedbackContextValue = {
  /** Reemplazo de window.confirm: resuelve true si el usuario acepta. */
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
  /** Reemplazo de window.alert. */
  alert: (opts: AlertOptions) => Promise<void>;
  toast: (text: string, tone?: ToastTone) => void;
};

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

export function useFeedback() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error('useFeedback debe usarse dentro de FeedbackProvider');
  return ctx;
}

type Pending = { kind: 'confirm'; opts: ConfirmOptions; resolve: (v: boolean) => void } | { kind: 'alert'; opts: AlertOptions; resolve: () => void };

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [pending, setPending] = useState<Pending | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const confirm = useCallback((opts: ConfirmOptions) => new Promise<boolean>((resolve) => setPending({ kind: 'confirm', opts, resolve })), []);
  const alert = useCallback((opts: AlertOptions) => new Promise<void>((resolve) => setPending({ kind: 'alert', opts, resolve })), []);
  const toast = useCallback((text: string, tone: ToastTone = 'info') => {
    const id = nextId.current++;
    setToasts((list) => [...list.slice(-2), { id, tone, text }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), tone === 'error' ? 6000 : 3800);
  }, []);

  const close = (result: boolean) => {
    if (!pending) return;
    if (pending.kind === 'confirm') pending.resolve(result);
    else pending.resolve();
    setPending(null);
  };

  const value = useMemo(() => ({ confirm, alert, toast }), [confirm, alert, toast]);
  const danger = pending?.kind === 'confirm' && pending.opts.tone === 'danger';

  return (
    <FeedbackContext.Provider value={value}>
      {children}

      <Dialog
        visible={!!pending}
        onClose={() => close(false)}
        title={pending?.opts.title}
        width={420}
        dismissable={!danger}
        scroll={false}
        footer={
          pending?.kind === 'confirm' ? (
            <>
              <Button label={pending.opts.cancelLabel ?? 'Cancelar'} variant="secondary" onPress={() => close(false)} />
              <Button label={pending.opts.confirmLabel ?? 'Aceptar'} variant={danger ? 'danger' : 'primary'} onPress={() => close(true)} />
            </>
          ) : (
            <Button label={pending?.kind === 'alert' ? (pending.opts.okLabel ?? 'Entendido') : 'Entendido'} onPress={() => close(true)} />
          )
        }>
        {pending?.opts.message ? (
          <T color="inkSoft">{pending.opts.message}</T>
        ) : (
          <View />
        )}
      </Dialog>

      <View pointerEvents="box-none" style={[styles.toasts, { top: insets.top + 12 }]}>
        {toasts.map((t) => {
          const Icon = t.tone === 'success' ? Check : t.tone === 'error' ? AlertTriangle : Info;
          const tint = t.tone === 'success' ? c.green : t.tone === 'error' ? c.red : c.blue;
          return (
            <Animated.View
              key={t.id}
              entering={FadeInDown.duration(240)}
              exiting={FadeOutUp.duration(180)}
              layout={LinearTransition.duration(180)}
              accessibilityLiveRegion="polite"
              accessibilityRole="alert"
              style={[styles.toast, { backgroundColor: c.ink, shadowColor: c.shadow }]}>
              <Icon size={18} color={c.name === 'light' ? palettesTint(t.tone) : tint} />
              <T v="small" style={{ color: c.bg, flex: 1 }}>
                {t.text}
              </T>
              <Pressable onPress={() => setToasts((list) => list.filter((x) => x.id !== t.id))} hitSlop={10} accessibilityLabel="Descartar aviso">
                <X size={16} color={c.bg} />
              </Pressable>
            </Animated.View>
          );
        })}
      </View>
    </FeedbackContext.Provider>
  );
}

/** Sobre la tinta oscura del toast en tema claro se usan los tonos de tiza para mantener contraste. */
function palettesTint(tone: ToastTone) {
  return tone === 'success' ? '#86DBAB' : tone === 'error' ? '#FF9384' : '#9DB8FF';
}

const styles = StyleSheet.create({
  toasts: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 8, paddingHorizontal: 16, zIndex: 1000 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 10, maxWidth: 460, width: '100%', paddingHorizontal: 14, paddingVertical: 12, borderRadius: radius.md, shadowOpacity: 0.22, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
});
