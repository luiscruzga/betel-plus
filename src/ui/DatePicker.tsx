import { CalendarDays, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { fmtDate, fmtTime, isoDate, MONTHS, toDate, WEEKDAYS_MIN } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

import { Button, IconButton } from './Button';
import { Dialog } from './Dialog';
import { T } from './Text';

/** Semanas del mes empezando en lunes; null = casilla fuera del mes. */
export function monthGrid(year: number, month: number): (number | null)[][] {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

function FieldButton({ label, text, placeholder, icon: Icon, onPress, onClear, style }: { label?: string; text: string | null; placeholder: string; icon: typeof CalendarDays; onPress: () => void; onClear?: () => void; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? (
        <T v="label" color="inkSoft">
          {label}
        </T>
      ) : null}
      {/* El botón de quitar va encima del campo, no dentro: en la web un <button> no puede contener otro. */}
      <View style={{ position: 'relative', justifyContent: 'center' }}>
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={`${label ?? placeholder}: ${text ?? 'sin definir'}`}
          style={(s) => [{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingLeft: 14, paddingRight: text && onClear ? 44 : 14, borderWidth: 1, borderRadius: radius.md, borderColor: c.line, backgroundColor: c.surface }, (s as { hovered?: boolean }).hovered && { borderColor: c.inkFaint }]}>
          <Icon size={18} color={c.inkFaint} strokeWidth={1.9} />
          <T color={text ? 'ink' : 'inkFaint'} style={{ flex: 1 }} tabular>
            {text ?? placeholder}
          </T>
        </Pressable>
        {text && onClear ? (
          <Pressable onPress={onClear} hitSlop={10} accessibilityLabel="Quitar fecha" accessibilityRole="button" style={{ position: 'absolute', right: 8, width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}>
            <X size={16} color={c.inkFaint} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** Fecha en DD-MM-YYYY con calendario propio. `value` y `onChange` usan YYYY-MM-DD. */
export function DateField({ label, value, onChange, min, max, placeholder = 'DD-MM-AAAA', clearable = true, style }: { label?: string; value: string | null; onChange: (iso: string | null) => void; min?: string; max?: string; placeholder?: string; clearable?: boolean; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const today = new Date();
  const selected = toDate(value);
  const [view, setView] = useState({ y: (selected ?? today).getFullYear(), m: (selected ?? today).getMonth() });
  const [mode, setMode] = useState<'days' | 'months'>('days');

  useEffect(() => {
    if (open) {
      const base = toDate(value) ?? new Date();
      setView({ y: base.getFullYear(), m: base.getMonth() });
      setMode('days');
    }
  }, [open, value]);

  const weeks = useMemo(() => monthGrid(view.y, view.m), [view]);
  const shift = (delta: number) => setView((v) => { const d = new Date(v.y, v.m + delta, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  const disabled = (iso: string) => (min !== undefined && iso < min) || (max !== undefined && iso > max);
  const todayIso = isoDate(today);

  return (
    <>
      <FieldButton label={label} text={value ? fmtDate(value) : null} placeholder={placeholder} icon={CalendarDays} onPress={() => setOpen(true)} onClear={clearable ? () => onChange(null) : undefined} style={style} />
      <Dialog
        visible={open}
        onClose={() => setOpen(false)}
        title={label ?? 'Elegir fecha'}
        width={380}
        footer={
          <>
            <Button label="Hoy" variant="ghost" onPress={() => { if (!disabled(todayIso)) { onChange(todayIso); setOpen(false); } }} />
            <Button label="Cerrar" variant="secondary" onPress={() => setOpen(false)} />
          </>
        }>
        <View style={styles.calHeader}>
          <IconButton icon={ChevronLeft} label={mode === 'days' ? 'Mes anterior' : 'Año anterior'} onPress={() => (mode === 'days' ? shift(-1) : setView((v) => ({ ...v, y: v.y - 1 })))} />
          <Pressable onPress={() => setMode((m) => (m === 'days' ? 'months' : 'days'))} accessibilityRole="button" accessibilityLabel="Cambiar entre días y meses" style={{ flex: 1, alignItems: 'center', paddingVertical: 8 }}>
            <T style={{ fontFamily: fonts.display, fontSize: 19, lineHeight: 24, textTransform: 'capitalize' }}>{mode === 'days' ? `${MONTHS[view.m]} ${view.y}` : String(view.y)}</T>
          </Pressable>
          <IconButton icon={ChevronRight} label={mode === 'days' ? 'Mes siguiente' : 'Año siguiente'} onPress={() => (mode === 'days' ? shift(1) : setView((v) => ({ ...v, y: v.y + 1 })))} />
        </View>

        {mode === 'months' ? (
          <Animated.View entering={FadeIn.duration(160)} style={styles.months}>
            {MONTHS.map((name, i) => {
              const on = i === view.m;
              return (
                <Pressable key={name} onPress={() => { setView((v) => ({ ...v, m: i })); setMode('days'); }} accessibilityRole="button" style={[styles.month, { borderColor: on ? c.blue : c.line, backgroundColor: on ? c.blueSoft : 'transparent' }]}>
                  <T v="smallStrong" color={on ? 'blue' : 'ink'} style={{ textTransform: 'capitalize' }}>
                    {name.slice(0, 3)}
                  </T>
                </Pressable>
              );
            })}
          </Animated.View>
        ) : (
          <Animated.View entering={FadeIn.duration(160)} key={`${view.y}-${view.m}`}>
            <View style={styles.week}>
              {WEEKDAYS_MIN.map((d, i) => (
                <View key={i} style={styles.day}>
                  <T v="label" color={i > 4 ? 'inkFaint' : 'inkSoft'}>
                    {d}
                  </T>
                </View>
              ))}
            </View>
            {weeks.map((week, wi) => (
              <View key={wi} style={styles.week}>
                {week.map((day, di) => {
                  if (!day) return <View key={di} style={styles.day} />;
                  const iso = `${view.y}-${String(view.m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const on = iso === value;
                  const off = disabled(iso);
                  const isToday = iso === todayIso;
                  return (
                    <Pressable
                      key={di}
                      disabled={off}
                      onPress={() => { onChange(iso); setOpen(false); }}
                      accessibilityRole="button"
                      accessibilityLabel={fmtDate(iso)}
                      accessibilityState={{ selected: on, disabled: off }}
                      style={(s) => [styles.day, styles.dayBtn, on && { backgroundColor: c.blue }, !on && (s.pressed || (s as { hovered?: boolean }).hovered) && { backgroundColor: c.sunken }, isToday && !on && { borderWidth: 1.5, borderColor: c.red }]}>
                      <T v="bodyStrong" tabular style={{ color: on ? c.onBlue : off ? c.line : di > 4 ? c.inkFaint : c.ink }}>
                        {day}
                      </T>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </Animated.View>
        )}
      </Dialog>
    </>
  );
}

/** Rango de fechas para filtros. */
export function DateRangeField({ from, to, onChange, style }: { from: string | null; to: string | null; onChange: (range: { from: string | null; to: string | null }) => void; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }, style]}>
      <DateField label="Desde" value={from} max={to ?? undefined} onChange={(v) => onChange({ from: v, to })} style={{ flexGrow: 1, flexBasis: 150 }} />
      <DateField label="Hasta" value={to} min={from ?? undefined} onChange={(v) => onChange({ from, to: v })} style={{ flexGrow: 1, flexBasis: 150 }} />
    </View>
  );
}

const ITEM = 44;

function Wheel({ count, value, onChange, step = 1, label }: { count: number; value: number; onChange: (n: number) => void; step?: number; label: string }) {
  const { c } = useTheme();
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const items = useMemo(() => Array.from({ length: Math.ceil(count / step) }, (_, i) => i * step), [count, step]);
  useEffect(() => {
    const t = setTimeout(() => ref.current?.scrollTo({ y: Math.max(0, (value / step - 2) * ITEM), animated: false }), 60);
    return () => clearTimeout(t);
    // Solo al montar: después el usuario controla el scroll.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <T v="label" color="inkSoft" center>
        {label}
      </T>
      <ScrollView ref={ref} style={{ height: ITEM * 5, borderWidth: 1, borderColor: c.line, borderRadius: radius.md }} showsVerticalScrollIndicator={false} nestedScrollEnabled>
        {items.map((n) => {
          const on = n === value;
          return (
            <Pressable key={n} onPress={() => onChange(n)} accessibilityRole="button" accessibilityLabel={`${label} ${n}`} accessibilityState={{ selected: on }} style={[{ height: ITEM, alignItems: 'center', justifyContent: 'center' }, on && { backgroundColor: c.blue }]}>
              <T tabular style={{ fontFamily: fonts.display, fontSize: 20, lineHeight: 26, color: on ? c.onBlue : c.ink }}>
                {String(n).padStart(2, '0')}
              </T>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** Hora en 24 h (HH:MM). `value` y `onChange` usan 'HH:MM:SS'. */
export function TimeField({ label, value, onChange, placeholder = 'HH:MM', minuteStep = 5, clearable = true, style }: { label?: string; value: string | null; onChange: (time: string | null) => void; placeholder?: string; minuteStep?: number; clearable?: boolean; style?: StyleProp<ViewStyle> }) {
  const [open, setOpen] = useState(false);
  const [h, setH] = useState(8);
  const [m, setM] = useState(0);

  useEffect(() => {
    if (!open) return;
    const match = /(\d{2}):(\d{2})/.exec(value ?? '');
    setH(match ? +match[1] : 8);
    setM(match ? Math.round(+match[2] / minuteStep) * minuteStep % 60 : 0);
  }, [open, value, minuteStep]);

  return (
    <>
      <FieldButton label={label} text={value ? fmtTime(value) : null} placeholder={placeholder} icon={Clock} onPress={() => setOpen(true)} onClear={clearable ? () => onChange(null) : undefined} style={style} />
      <Dialog
        visible={open}
        onClose={() => setOpen(false)}
        title={label ?? 'Elegir hora'}
        width={340}
        scroll={false}
        footer={
          <>
            <Button label="Cancelar" variant="secondary" onPress={() => setOpen(false)} />
            <Button label={`Usar ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`} onPress={() => { onChange(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`); setOpen(false); }} />
          </>
        }>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Wheel count={24} value={h} onChange={setH} label="Hora" />
          <Wheel count={60} value={m} onChange={setM} step={minuteStep} label="Minutos" />
        </View>
      </Dialog>
    </>
  );
}

const styles = StyleSheet.create({
  calHeader: { flexDirection: 'row', alignItems: 'center' },
  week: { flexDirection: 'row' },
  day: { flex: 1, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', maxHeight: 46 },
  dayBtn: { borderRadius: 999, margin: 2 },
  months: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  month: { width: '22.8%', flexGrow: 1, minHeight: 46, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: radius.md },
});
