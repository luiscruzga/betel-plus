import { CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useActiveProfile } from '@/data/ActiveProfile';
import { useEvents } from '@/data/hooks';
import type { CalendarEvent } from '@/data/types';
import { CalendarLinkDialog } from '@/features/CalendarLinkDialog';
import { EventDetailDialog } from '@/features/EventDetailDialog';
import { EventRow } from '@/features/EventRow';
import { errorMessage } from '@/lib/api';
import { fmtDate, isoDate, MONTHS, titleCase, toDate, WEEKDAYS, WEEKDAYS_MIN } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';
import { Button, EmptyState, ErrorState, IconButton, monthGrid, Screen, Segmented, Sheet, Skeleton, T, useLayout } from '@/ui';

const pad = (n: number) => String(n).padStart(2, '0');

function MonthView({ profileId }: { profileId: string }) {
  const { c } = useTheme();
  const { isPhone } = useLayout();
  const today = new Date();
  const todayIso = isoDate(today);
  const [view, setView] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [selected, setSelected] = useState<string | null>(todayIso);
  const from = `${view.y}-${pad(view.m + 1)}-01`;
  const to = `${view.y}-${pad(view.m + 1)}-${pad(new Date(view.y, view.m + 1, 0).getDate())}`;
  const { data, isLoading, error, refetch } = useEvents(profileId, 'event', from, to);
  // ?evento=<id> abre el detalle directo (desde una notificación o el inicio).
  const params = useLocalSearchParams<{ evento?: string }>();
  const router = useRouter();
  const [openId, setOpenId] = useState<string | null>(typeof params.evento === 'string' ? params.evento : null);
  const closeDetail = () => {
    setOpenId(null);
    if (params.evento) router.setParams({ evento: undefined });
  };

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const e of data ?? []) {
      const key = e.startsAt.slice(0, 10);
      map.set(key, [...(map.get(key) ?? []), e]);
    }
    return map;
  }, [data]);
  const weeks = useMemo(() => monthGrid(view.y, view.m), [view]);
  const shift = (delta: number) => {
    const d = new Date(view.y, view.m + delta, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
    setSelected(null);
  };
  const shown = selected ? (byDay.get(selected) ?? []) : (data ?? []);

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: isPhone ? 20 : 32 }}>
      <Sheet style={{ flexGrow: 1, flexBasis: 360, maxWidth: 520 }} pad={isPhone ? 12 : 20}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <IconButton icon={ChevronLeft} label="Mes anterior" onPress={() => shift(-1)} />
          <T style={{ flex: 1, textAlign: 'center', fontFamily: fonts.display, fontSize: 20, lineHeight: 26, textTransform: 'capitalize' }}>
            {MONTHS[view.m]} {view.y}
          </T>
          <IconButton icon={ChevronRight} label="Mes siguiente" onPress={() => shift(1)} />
        </View>
        <View style={{ flexDirection: 'row' }}>
          {WEEKDAYS_MIN.map((d, i) => (
            <View key={i} style={{ flex: 1, alignItems: 'center', paddingVertical: 6 }}>
              <T v="label" color={i > 4 ? 'inkFaint' : 'inkSoft'}>
                {d}
              </T>
            </View>
          ))}
        </View>
        <Animated.View key={`${view.y}-${view.m}`} entering={FadeIn.duration(200)}>
          {weeks.map((week, wi) => (
            <View key={wi} style={{ flexDirection: 'row' }}>
              {week.map((day, di) => {
                if (!day) return <View key={di} style={{ flex: 1, height: 52 }} />;
                const iso = `${view.y}-${pad(view.m + 1)}-${pad(day)}`;
                const events = byDay.get(iso) ?? [];
                const on = iso === selected;
                const isToday = iso === todayIso;
                return (
                  <Pressable
                    key={di}
                    onPress={() => setSelected(on ? null : iso)}
                    accessibilityRole="button"
                    accessibilityLabel={`${fmtDate(iso)}${events.length ? `, ${events.length} ${events.length === 1 ? 'evento' : 'eventos'}` : ''}`}
                    accessibilityState={{ selected: on }}
                    style={(s) => [{ flex: 1, height: 52, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: radius.md }, on && { backgroundColor: c.blue }, !on && (s.pressed || (s as { hovered?: boolean }).hovered) && { backgroundColor: c.sunken }]}>
                    <T v="bodyStrong" tabular style={{ color: on ? c.onBlue : isToday ? c.red : di > 4 ? c.inkFaint : c.ink, textDecorationLine: isToday && !on ? 'underline' : 'none' }}>
                      {day}
                    </T>
                    <View style={{ flexDirection: 'row', gap: 3, height: 6 }}>
                      {events.slice(0, 3).map((e) => (
                        <View key={e.id} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: on ? c.onBlue : /prueba|evaluaci|control|examen/i.test(e.title) ? c.red : c.blue }} />
                      ))}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </Animated.View>
        <View style={{ flexDirection: 'row', gap: 16, marginTop: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.red }} />
            <T v="small" color="inkSoft">Prueba o evaluación</T>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.blue }} />
            <T v="small" color="inkSoft">Otro evento</T>
          </View>
          <Button label="Hoy" variant="ghost" size="sm" onPress={() => { setView({ y: today.getFullYear(), m: today.getMonth() }); setSelected(todayIso); }} style={{ marginLeft: 'auto' }} />
        </View>
      </Sheet>

      <View style={{ flexGrow: 1, flexBasis: 320, minWidth: 0 }}>
        <T v="h2" style={{ marginBottom: 4, textTransform: selected ? 'none' : 'capitalize' }}>
          {selected ? `${titleCase(WEEKDAYS[toDate(selected)!.getDay()])} ${fmtDate(selected)}` : `Todo ${MONTHS[view.m]}`}
        </T>
        {isLoading && !data ? (
          <View style={{ gap: 16, marginTop: 12 }}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={52} round={radius.md} delay={i * 80} />
            ))}
          </View>
        ) : error && !data ? (
          <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
        ) : shown.length ? (
          shown.map((e) => <EventRow key={e.id} event={e} showDate={!selected} onPress={() => setOpenId(e.id)} />)
        ) : (
          <EmptyState title={selected ? 'Nada anotado ese día' : 'Mes sin eventos'} message={selected ? 'Toca otro día o mira el mes completo.' : 'El curso no tiene pruebas ni eventos registrados este mes.'} action={selected ? { label: 'Ver todo el mes', variant: 'secondary', onPress: () => setSelected(null) } : undefined} />
        )}
      </View>
      <EventDetailDialog profileId={profileId} eventId={openId} preview={data?.find((e) => e.id === openId) ?? null} onClose={closeDetail} />
    </View>
  );
}

function mondayOf(d: Date) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

function WeekView({ profileId }: { profileId: string }) {
  const { c } = useTheme();
  const { isPhone } = useLayout();
  const today = new Date();
  const [monday, setMonday] = useState(() => mondayOf(today.getDay() === 6 || today.getDay() === 0 ? new Date(today.getTime() + 2 * 86400000) : today));
  const days = useMemo(() => Array.from({ length: 5 }, (_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return d; }), [monday]);
  const [dayIndex, setDayIndex] = useState(() => Math.min(4, Math.max(0, (today.getDay() + 6) % 7)));
  const { data, isLoading, error, refetch } = useEvents(profileId, 'class', isoDate(days[0]), isoDate(days[4]));
  const todayIso = isoDate(today);

  const classesOf = (d: Date) => (data ?? []).filter((e) => e.startsAt.startsWith(isoDate(d))).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const shift = (delta: number) => { const d = new Date(monday); d.setDate(d.getDate() + delta * 7); setMonday(d); };

  const DayColumn = ({ d }: { d: Date }) => {
    const items = classesOf(d);
    return (
      <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
        {items.length ? (
          items.map((e) => (
            <View key={e.id} style={{ borderLeftWidth: 1, borderLeftColor: c.blue, backgroundColor: c.surface, borderRadius: 6, paddingVertical: 8, paddingHorizontal: 10, borderWidth: 1, borderColor: c.line }} accessible accessibilityLabel={`${titleCase(e.title)}, ${e.startsAt.slice(11, 16)} a ${e.endsAt?.slice(11, 16) ?? ''}`}>
              <T v="label" color="inkFaint" tabular>
                {e.startsAt.slice(11, 16)}{e.endsAt ? ` a ${e.endsAt.slice(11, 16)}` : ''}
              </T>
              <T v="smallStrong" numberOfLines={2}>
                {titleCase(e.title)}
              </T>
            </View>
          ))
        ) : (
          <T v="small" color="inkFaint">Sin clases</T>
        )}
      </View>
    );
  };

  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <IconButton icon={ChevronLeft} label="Semana anterior" onPress={() => shift(-1)} />
        <T v="bodyStrong" tabular style={{ flex: 1, textAlign: 'center' }}>
          Semana del {fmtDate(isoDate(days[0]))} al {fmtDate(isoDate(days[4]))}
        </T>
        <IconButton icon={ChevronRight} label="Semana siguiente" onPress={() => shift(1)} />
      </View>
      {isLoading && !data ? (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={{ flex: 1, gap: 8 }}>
              <Skeleton height={48} delay={i * 80} />
              <Skeleton height={48} delay={i * 80 + 60} />
              <Skeleton height={48} delay={i * 80 + 120} />
            </View>
          ))}
        </View>
      ) : error && !data ? (
        <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
      ) : !data?.length ? (
        <EmptyState title="Sin horario para esta semana" message="El portal solo publica el horario de las semanas cercanas a la actual." />
      ) : isPhone ? (
        <View style={{ gap: 14 }}>
          <Segmented options={days.map((d, i) => ({ value: String(i), label: `${WEEKDAYS[d.getDay()].slice(0, 3)} ${d.getDate()}` }))} value={String(dayIndex)} onChange={(v) => setDayIndex(+v)} style={{ alignSelf: 'stretch' }} />
          <DayColumn d={days[dayIndex]} />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {days.map((d) => (
            <View key={d.getTime()} style={{ flex: 1, minWidth: 0, gap: 10 }}>
              <View style={{ borderBottomWidth: 2, borderBottomColor: isoDate(d) === todayIso ? c.red : c.line, paddingBottom: 6 }}>
                <T v="bodyStrong" style={{ textTransform: 'capitalize' }}>{WEEKDAYS[d.getDay()]}</T>
                <T v="label" color="inkFaint" tabular>{fmtDate(isoDate(d))}</T>
              </View>
              <DayColumn d={d} />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export default function CalendarScreen() {
  const { active } = useActiveProfile();
  const [tab, setTab] = useState<'eventos' | 'horario'>('eventos');
  const [subscribe, setSubscribe] = useState(false);
  if (!active) return null;
  return (
    <Screen
      title="Calendario"
      subtitle={`Pruebas, eventos y horario de ${titleCase(active.courseName) || 'su curso'}.`}
      right={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Segmented options={[{ value: 'eventos', label: 'Eventos' }, { value: 'horario', label: 'Horario' }]} value={tab} onChange={setTab} />
          <IconButton icon={CalendarPlus} label="Agregar a tu calendario" onPress={() => setSubscribe(true)} />
        </View>
      }>
      {tab === 'eventos' ? <MonthView profileId={active.id} /> : <WeekView profileId={active.id} />}
      <CalendarLinkDialog profileId={active.id} alias={active.alias} visible={subscribe} onClose={() => setSubscribe(false)} />
    </Screen>
  );
}
