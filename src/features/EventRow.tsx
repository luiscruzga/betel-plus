import { ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import type { CalendarEvent } from '@/data/types';
import { fmtTime, MONTHS_SHORT, parseParts, WEEKDAYS, toDate } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { T } from '@/ui';

/** Evento con la fecha como hoja de calendario de escritorio. */
/** Con `onPress` la fila se puede tocar para ver el detalle completo. */
export function EventRow({ event, showDate = true, onPress }: { event: CalendarEvent; showDate?: boolean; onPress?: () => void }) {
  const { c } = useTheme();
  const p = parseParts(event.startsAt);
  const d = toDate(event.startsAt);
  const isTest = /prueba|evaluaci|control|examen|disertaci/i.test(event.title);
  return (
    // Pressable siempre (deshabilitado sin onPress): un View no acepta estilos como función.
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityHint={onPress ? 'Abre el detalle y sus comunicaciones' : undefined}
      style={(state: { pressed?: boolean; hovered?: boolean }) => [
        { flexDirection: 'row', gap: 14, paddingVertical: 10, alignItems: 'flex-start', borderRadius: 10 },
        onPress && { marginHorizontal: -10, paddingHorizontal: 10 },
        onPress && (state.pressed || state.hovered) && { backgroundColor: c.sunken },
      ]}
      accessible
      accessibilityLabel={`${event.title}, ${d ? WEEKDAYS[d.getDay()] : ''} ${p?.d} de ${p ? MONTHS_SHORT[p.mo - 1] : ''}, ${fmtTime(event.startsAt.slice(11))}`}>
      {showDate && p ? (
        <View style={{ width: 46, alignItems: 'center', borderWidth: 1, borderColor: c.line, borderRadius: 8, overflow: 'hidden', backgroundColor: c.surface }}>
          <View style={{ alignSelf: 'stretch', backgroundColor: isTest ? c.red : c.blue, paddingVertical: 1 }}>
            <T v="label" center style={{ color: c.bg, textTransform: 'uppercase', fontSize: 10 }}>
              {MONTHS_SHORT[p.mo - 1]}
            </T>
          </View>
          <T style={{ fontFamily: fonts.display, fontSize: 20, lineHeight: 28, color: c.ink }} tabular>
            {p.d}
          </T>
        </View>
      ) : (
        <T v="smallStrong" tabular color="inkSoft" style={{ width: 46 }}>
          {fmtTime(event.startsAt.slice(11))}
        </T>
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <T v="bodyStrong">{event.title}</T>
        <T v="small" color="inkSoft" tabular>
          {showDate && d ? `${WEEKDAYS[d.getDay()]} · ` : ''}
          {fmtTime(event.startsAt.slice(11))}
          {event.endsAt ? ` a ${fmtTime(event.endsAt.slice(11))}` : ''}
        </T>
        {event.description ? (
          <T v="small" color="inkFaint" numberOfLines={2}>
            {event.description}
          </T>
        ) : null}
      </View>
      {onPress ? <ChevronRight size={18} color={c.inkFaint} style={{ marginTop: 4 }} /> : null}
    </Pressable>
  );
}
