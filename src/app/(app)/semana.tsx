import { useRouter } from 'expo-router';
import { ArrowRight, Backpack, BookOpenCheck, CalendarPlus, Check, ClipboardList, Users } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useActiveProfile } from '@/data/ActiveProfile';
import { useAgenda, useSetTask } from '@/data/hooks';
import type { Agenda, Message, StudyDay, Suggestion } from '@/data/types';
import { EventRow } from '@/features/EventRow';
import { MeetingPrepDialog } from '@/features/MeetingPrepDialog';
import { errorMessage } from '@/lib/api';
import { fmtDate, fmtRelativeDay, fmtTime, fmtWeekday, titleCase } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { Button, ErrorState, GradeMark, IconButton, Screen, SectionTitle, Sheet, Skeleton, SkeletonLines, T, Tag, useFeedback, useLayout } from '@/ui';

function Block({ children, index, basis = 340, grow = 1 }: { children: ReactNode; index: number; basis?: number; grow?: number }) {
  return (
    <Animated.View entering={FadeInDown.delay(60 + index * 50).duration(360)} style={{ flexGrow: grow, flexShrink: 1, flexBasis: basis, minWidth: 0 }}>
      {children}
    </Animated.View>
  );
}

const dayLabel = (iso: string, today: string) => {
  const rel = fmtRelativeDay(iso);
  if (rel === 'mañana' || rel === 'hoy') return rel[0]!.toUpperCase() + rel.slice(1);
  const wd = fmtWeekday(iso);
  return `${wd[0]!.toUpperCase()}${wd.slice(1)} ${fmtDate(iso).slice(0, 5)}${iso.slice(0, 4) !== today.slice(0, 4) ? `-${iso.slice(0, 4)}` : ''}`;
};

function Row({ children, onPress, label }: { children: ReactNode; onPress?: () => void; label?: string }) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={label}
      style={(s: { pressed?: boolean; hovered?: boolean }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.rule, minHeight: 48 }, onPress && (s.pressed || s.hovered) && { backgroundColor: c.sunken }]}>
      {children}
    </Pressable>
  );
}

function NextDay({ a }: { a: Agenda }) {
  const { c } = useTheme();
  const router = useRouter();
  const n = a.next;
  const empty = !n.classes.length && !n.evaluations.length && !n.events.length && !n.bring.length && !n.tasks.length;
  return (
    <Sheet style={{ gap: 16 }}>
      {n.evaluations.length || n.events.length ? (
        <View>
          {[...n.evaluations, ...n.events].map((e) => (
            <EventRow key={e.id} event={e} showDate={false} onPress={() => router.push({ pathname: '/calendario', params: { evento: e.id } })} />
          ))}
        </View>
      ) : null}
      {n.bring.length ? (
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Backpack size={18} color={c.ink} strokeWidth={1.8} />
            <T v="h3">Para la mochila</T>
          </View>
          {n.bring.map((b, i) => (
            <Pressable
              key={`${b.item}-${i}`}
              disabled={!b.messageId}
              onPress={() => b.messageId && router.push({ pathname: '/comunicaciones/[id]', params: { id: b.messageId } })}
              accessibilityRole={b.messageId ? 'link' : undefined}
              style={{ paddingLeft: 26, gap: 2 }}>
              <T v="bodyStrong">{b.item.replace(/^Llevar /, '').replace(/^m/, 'M')}</T>
              <T v="small" color="inkSoft">
                {b.details.length ? b.details.join(' · ') : b.source === 'horario' ? `Le toca ${titleCase(b.subjectName ?? '')}` : 'Lo pidió una comunicación'}
              </T>
            </Pressable>
          ))}
        </View>
      ) : null}
      {n.tasks.length ? (
        <View style={{ gap: 6 }}>
          <T v="h3">Pendientes que vencen</T>
          {n.tasks.map((t) => (
            <T key={t.id} v="small" color="inkSoft">
              {t.task?.label || t.title}
              {t.task?.dueOn && t.task.dueOn < a.today ? ' (vencido)' : t.task?.dueOn === a.today ? ' (vence hoy)' : ''}
            </T>
          ))}
        </View>
      ) : null}
      {n.classes.length ? (
        <View>
          <T v="h3" style={{ marginBottom: 4 }}>
            Horario
          </T>
          {n.classes.map((e) => (
            <View key={e.id} style={{ flexDirection: 'row', gap: 12, paddingVertical: 5 }}>
              <T v="small" tabular color="inkFaint" style={{ width: 92 }}>
                {fmtTime(e.startsAt.slice(11))}
                {e.endsAt ? ` – ${fmtTime(e.endsAt.slice(11))}` : ''}
              </T>
              <T v="small" style={{ flex: 1 }} numberOfLines={1}>
                {titleCase(e.title)}
              </T>
            </View>
          ))}
        </View>
      ) : null}
      {empty ? <T color="inkSoft">No hay clases ni evaluaciones anotadas para ese día.</T> : null}
    </Sheet>
  );
}

function TaskRow({ t, today, onDone, onOpen, busy }: { t: Message; today: string; onDone: () => void; onOpen: () => void; busy: boolean }) {
  const { c } = useTheme();
  const late = !!t.task?.dueOn && t.task.dueOn < today;
  return (
    <Row>
      <IconButton icon={Check} label={`Marcar como hecho: ${t.task?.label || t.title}`} onPress={busy ? undefined : onDone} color={c.green} />
      <Pressable onPress={onOpen} accessibilityRole="link" style={{ flex: 1, minWidth: 0 }}>
        <T v="bodyStrong" numberOfLines={2}>
          {t.task?.label || t.title}
        </T>
        <T v="small" color="inkSoft" numberOfLines={1}>
          {t.task?.dueOn ? `${late ? 'Venció' : 'Para'} ${fmtRelativeDay(t.task.dueOn)}` : 'Sin fecha'} · {t.title}
        </T>
      </Pressable>
      {late ? <Tag label="Atrasado" tone="red" /> : null}
    </Row>
  );
}

function SuggestionRow({ s, onAdd, busy }: { s: Suggestion; onAdd: () => void; busy: boolean }) {
  const router = useRouter();
  return (
    <Row>
      <Pressable onPress={() => router.push({ pathname: '/comunicaciones/[id]', params: { id: s.messageId } })} accessibilityRole="link" style={{ flex: 1, minWidth: 0 }}>
        <T v="body" numberOfLines={2}>
          {s.label}
        </T>
        <T v="small" color="inkSoft" numberOfLines={1}>
          {s.dueOn ? `Para ${fmtRelativeDay(s.dueOn)}` : 'Sin fecha'} · {s.messageTitle}
        </T>
      </Pressable>
      <Button label="Agregar" icon={CalendarPlus} variant="secondary" size="sm" onPress={onAdd} disabled={busy} />
    </Row>
  );
}

function StudyPlan({ days, today }: { days: StudyDay[]; today: string }) {
  const { c } = useTheme();
  if (!days.length) return <T color="inkSoft">No hay evaluaciones en las próximas tres semanas: un buen momento para ponerse al día con los cuadernos.</T>;
  return (
    <View>
      {days.slice(0, 12).map((d) => (
        <View key={d.date} style={{ flexDirection: 'row', gap: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.rule }}>
          <T v="smallStrong" style={{ width: 96 }}>
            {dayLabel(d.date, today)}
          </T>
          <View style={{ flex: 1, gap: 6 }}>
            {d.evaluations.map((e) => (
              <View key={e.eventId} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <BookOpenCheck size={15} color={c.red} />
                <T v="smallStrong" style={{ color: c.red, flex: 1 }}>
                  {e.title}
                </T>
              </View>
            ))}
            {d.sessions.map((s, i) => (
              <View key={`${s.eventId}-${i}`}>
                <T v="small">
                  <T v="smallStrong">{titleCase(s.subjectName)}</T> · {s.step}
                </T>
                <T v="label" color="inkFaint">
                  {s.minutes} min · evaluación {fmtRelativeDay(s.eventOn)}
                </T>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

export default function WeekScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const { isPhone } = useLayout();
  const { toast } = useFeedback();
  const { active } = useActiveProfile();
  const { data, isLoading, error, refetch, isRefetching } = useAgenda(active?.id);
  const setTask = useSetTask(active?.id);
  const [meeting, setMeeting] = useState(false);

  if (!active) return null;

  const run = async (body: Parameters<typeof setTask.mutateAsync>[0], ok: string) => {
    try {
      await setTask.mutateAsync(body);
      toast(ok, 'success');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  if (error && !data) {
    return (
      <Screen title="Mi semana">
        <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
      </Screen>
    );
  }
  if (!data) {
    return (
      <Screen title="Mi semana" subtitle={`Lo que viene para ${active.alias}.`}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 24 }}>
          {[0, 1].map((i) => (
            <Sheet key={i} style={{ flexGrow: 1, flexBasis: 320, gap: 14 }}>
              <Skeleton width={140} height={22} delay={i * 80} />
              <SkeletonLines lines={5} />
            </Sheet>
          ))}
        </View>
      </Screen>
    );
  }

  const w = data.week;
  const nextTitle = dayLabel(data.next.date, data.today);
  const lastWeekEmpty = !w.lastWeek.grades.length && !w.lastWeek.tardies && !w.lastWeek.annotations.positive && !w.lastWeek.annotations.negative && !w.lastWeek.annotations.neutral;

  return (
    <Screen title="Mi semana" subtitle={`Lo que viene para ${active.alias}: el próximo día de clases, la semana y cómo prepararse.`} onRefresh={() => void refetch()} refreshing={isRefetching && !isLoading}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: isPhone ? 24 : 32 }}>
        <Block index={0} basis={340}>
          <SectionTitle title={`${nextTitle} toca`} hint={data.next.evaluations.length ? `${data.next.evaluations.length === 1 ? 'Hay una evaluación' : `Hay ${data.next.evaluations.length} evaluaciones`}.` : 'Clases, materiales y pendientes.'} />
          <NextDay a={data} />
        </Block>
        <Block index={1} basis={340}>
          <SectionTitle title={data.tasks.length ? `Pendientes (${data.tasks.length})` : 'Pendientes'} hint="Lo que piden las comunicaciones: firmar, llevar, pagar o entregar." right={<Button label="Comunicaciones" iconRight={ArrowRight} variant="ghost" size="sm" onPress={() => router.push('/comunicaciones')} />} />
          {data.tasks.length ? (
            data.tasks.map((t) => (
              <TaskRow key={t.id} t={t} today={data.today} busy={setTask.isPending} onOpen={() => router.push({ pathname: '/comunicaciones/[id]', params: { id: t.id } })} onDone={() => void run({ messageId: t.id, status: 'done' }, 'Marcado como hecho.')} />
            ))
          ) : (
            <T color="inkSoft">{data.suggestions.length ? 'Nada pendiente todavía. Agrega lo que te sirva de las sugerencias.' : 'Nada pendiente.'}</T>
          )}
          {data.suggestions.length ? (
            <View style={{ marginTop: 20 }}>
              <T v="h3" style={{ marginBottom: 2 }}>
                Detectado en comunicaciones recientes
              </T>
              {data.suggestions.map((s) => (
                <SuggestionRow
                  key={`${s.messageId}-${s.kind}`}
                  s={s}
                  busy={setTask.isPending}
                  onAdd={() => void run({ messageId: s.messageId, status: 'pending', label: s.label, dueOn: s.dueOn }, 'Agregado a pendientes.')}
                />
              ))}
            </View>
          ) : null}
        </Block>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: isPhone ? 24 : 32 }}>
        <Block index={2} basis={340}>
          <SectionTitle title="Esta semana" hint={`Del ${fmtDate(w.from).slice(0, 5)} al ${fmtDate(w.to).slice(0, 5)}.`} right={<Button label="Calendario" iconRight={ArrowRight} variant="ghost" size="sm" onPress={() => router.push('/calendario')} />} />
          {w.evaluations.length || w.events.length ? (
            [...w.evaluations, ...w.events]
              .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
              .map((e) => <EventRow key={e.id} event={e} onPress={() => router.push({ pathname: '/calendario', params: { evento: e.id } })} />)
          ) : (
            <T color="inkSoft">Sin pruebas ni eventos en los próximos 7 días.</T>
          )}
        </Block>
        <Block index={3} basis={340}>
          <SectionTitle title="Plan de estudio" hint="Sesiones cortas repartidas antes de cada evaluación, sin cargar los domingos." />
          <StudyPlan days={data.studyPlan} today={data.today} />
        </Block>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: isPhone ? 24 : 32 }}>
        <Block index={4} basis={300}>
          <SectionTitle title="Reunión de apoderados" />
          <Sheet style={{ gap: 12 }}>
            {data.meeting ? (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Users size={20} color={c.blue} strokeWidth={1.8} />
                  <T v="bodyStrong" style={{ flex: 1 }}>
                    {fmtWeekday(data.meeting.event.startsAt)} {fmtDate(data.meeting.event.startsAt)}
                    {data.meeting.event.startsAt.slice(11, 16) !== '00:00' ? ` · ${fmtTime(data.meeting.event.startsAt.slice(11))}` : ''}
                  </T>
                  <Tag label={data.meeting.daysAway === 0 ? 'Hoy' : data.meeting.daysAway === 1 ? 'Mañana' : `En ${data.meeting.daysAway} días`} tone="blue" />
                </View>
                <T v="small" color="inkSoft">
                  Un resumen de lo que pasó desde la reunión anterior y preguntas sugeridas para el profesor jefe.
                </T>
              </>
            ) : (
              <T v="small" color="inkSoft">
                No hay una reunión en el calendario de las próximas semanas. Igual puedes revisar el resumen de los últimos 60 días.
              </T>
            )}
            <Button label="Preparar la reunión" icon={ClipboardList} variant={data.meeting ? 'primary' : 'secondary'} onPress={() => setMeeting(true)} style={{ alignSelf: 'flex-start' }} />
          </Sheet>
        </Block>
        <Block index={5} basis={340} grow={2}>
          <SectionTitle title="La semana pasada" hint={w.unread.count ? `${w.unread.count} ${w.unread.count === 1 ? 'comunicación sin leer' : 'comunicaciones sin leer'}.` : 'Comunicaciones al día.'} />
          {lastWeekEmpty ? (
            <T color="inkSoft">Una semana tranquila: sin notas, anotaciones ni atrasos nuevos.</T>
          ) : (
            <View style={{ gap: 14 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 24 }}>
                <View>
                  <T v="figureSm" tabular>
                    {w.lastWeek.grades.length}
                  </T>
                  <T v="label" color="inkFaint">
                    {w.lastWeek.grades.length === 1 ? 'nota' : 'notas'}
                  </T>
                </View>
                <View>
                  <T v="figureSm" tabular style={{ color: w.lastWeek.tardies ? c.amber : c.ink }}>
                    {w.lastWeek.tardies}
                  </T>
                  <T v="label" color="inkFaint">
                    {w.lastWeek.tardies === 1 ? 'atraso' : 'atrasos'}
                  </T>
                </View>
                <View>
                  <T v="figureSm" tabular>
                    <T v="figureSm" style={{ color: c.green }}>{w.lastWeek.annotations.positive}</T>
                    {' / '}
                    <T v="figureSm" style={{ color: c.red }}>{w.lastWeek.annotations.negative}</T>
                  </T>
                  <T v="label" color="inkFaint">
                    anotaciones + / −
                  </T>
                </View>
              </View>
              {w.lastWeek.grades.length ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {w.lastWeek.grades.slice(0, 10).map((g) => (
                    <Pressable key={g.id} onPress={() => router.push({ pathname: '/notas', params: { nota: g.id } })} accessibilityRole="link" accessibilityLabel={`${titleCase(g.subjectName)} ${g.raw}`} style={{ alignItems: 'center', width: 72, gap: 2 }}>
                      <GradeMark value={g.value} raw={g.raw} size="sm" fresh={g.isNew} />
                      <T v="label" color="inkSoft" numberOfLines={1}>
                        {titleCase(g.subjectName)}
                      </T>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          )}
        </Block>
      </View>
      <MeetingPrepDialog profileId={active.id} eventId={data.meeting?.event.id ?? null} visible={meeting} onClose={() => setMeeting(false)} />
    </Screen>
  );
}
