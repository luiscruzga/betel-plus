import { Check, ChevronDown } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

import { Dialog } from './Dialog';
import { T } from './Text';

export type Option<V extends string | number> = { value: V; label: string; hint?: string; count?: number };

/** Contador redondo (mismo estilo que el de notificaciones). No se muestra si es 0. */
export function CountBadge({ n }: { n?: number }) {
  const { c } = useTheme();
  if (!n) return null;
  return (
    <View style={{ minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 10, backgroundColor: c.mark, alignItems: 'center', justifyContent: 'center' }}>
      <T v="label" tabular style={{ color: c.markInk, fontSize: 11, lineHeight: 14 }}>
        {n > 99 ? '99+' : n}
      </T>
    </View>
  );
}

/** Lista desplegable propia (no usa el <select> del sistema): abre el modal de la app. */
export function Select<V extends string | number>({ label, title, value, options, onChange, placeholder = 'Seleccionar', style, compact, badge }: { label?: string; title?: string; value: V | null; options: Option<V>[]; onChange: (v: V) => void; placeholder?: string; style?: StyleProp<ViewStyle>; compact?: boolean; badge?: number }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? (
        <T v="label" color="inkSoft">
          {label}
        </T>
      ) : null}
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="combobox"
        accessibilityLabel={`${label ?? title ?? 'Seleccionar'}: ${current?.label ?? placeholder}${badge ? `, ${badge}` : ''}`}
        style={(s) => [
          { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: compact ? 36 : 48, paddingHorizontal: compact ? 10 : 14, borderWidth: 1, borderRadius: radius.md, borderColor: c.line, backgroundColor: c.surface },
          (s as { hovered?: boolean }).hovered && { borderColor: c.inkFaint },
        ]}>
        <T v={compact ? 'smallStrong' : 'body'} color={current ? 'ink' : 'inkFaint'} style={{ flex: 1 }} numberOfLines={1}>
          {current?.label ?? placeholder}
        </T>
        {badge ? <CountBadge n={badge} /> : null}
        <ChevronDown size={16} color={c.inkFaint} />
      </Pressable>
      <Dialog visible={open} onClose={() => setOpen(false)} title={title ?? label ?? 'Seleccionar'} width={400}>
        <View accessibilityRole="menu" style={{ gap: 2, marginHorizontal: -8 }}>
          {options.map((o) => {
            const on = o.value === value;
            return (
              <Pressable
                key={String(o.value)}
                onPress={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: on }}
                style={(s) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 12, borderRadius: radius.md }, (on || s.pressed || (s as { hovered?: boolean }).hovered) && { backgroundColor: c.sunken }]}>
                <View style={{ flex: 1 }}>
                  <T v={on ? 'bodyStrong' : 'body'}>{o.label}</T>
                  {o.hint ? (
                    <T v="small" color="inkSoft">
                      {o.hint}
                    </T>
                  ) : null}
                </View>
                <CountBadge n={o.count} />
                {on ? <Check size={18} color={c.blue} /> : null}
              </Pressable>
            );
          })}
        </View>
      </Dialog>
    </View>
  );
}
