import { useRouter } from 'expo-router';
import { ArrowRight, CalendarCheck, Goal } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useAuth } from '@/auth';
import { AverageDial, ColumnChart, Donut, DumbbellChart, TrendChart, WeekdayDots, type DumbbellRow } from '@/charts';
import { useActiveProfile } from '@/data/ActiveProfile';
import { useSummary } from '@/data/hooks';
import type { Grade, Summary } from '@/data/types';
import { EventRow } from '@/features/EventRow';
import { SchoolDistance } from '@/features/SchoolDistance';
import { SyncButton, useSyncNow } from '@/features/SyncButton';
import { errorMessage } from '@/lib/api';
import { fmtAgo, fmtDate, fmtDateTime, fmtGrade, fmtRelativeDay, isRed, MONTHS_SHORT, titleCase } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { Button, Divider, ErrorState, GradeMark, Screen, SectionTitle, Sheet, SkeletonDashboard, T, Tag, useLayout } from '@/ui';

function Block({ children, index, basis = 340, grow = 1 }: { children: ReactNode; index: number; basis?: number; grow?: number }) {
  return (
    <Animated.View entering={FadeInDown.delay(60 + index * 50).duration(380)} style={{ flexGrow: grow, flexShrink: 1, flexBasis: basis, minWidth: 0 }}>
      {children}
    </Animated.View>
  );
}

function MoreLink({ label, onPress }: { label: string; onPress: () => void }) {
  return <Button label={label} iconRight={ArrowRight} variant="ghost" size="sm" onPress={onPress} />;
}

function GradeLine({ grade, onPress }: { grade: Grade; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${titleCase(grade.subjectName)}: ${fmtGrade(grade.value, grade.raw)}. ${grade.description}`} style={(s) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.rule }, (s.pressed || (s as { hovered?: boolean }).hovered) && { backgroundColor: c.sunken }]}>
      <GradeMark value={grade.value} raw={grade.raw} fresh={grade.isNew} circled={grade.value === 7} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <T v="bodyStrong" numberOfLines={1}>
          {titleCase(grade.subjectName)}
        </T>
        <T v="small" color="inkSoft" numberOfLines={1}>
          {grade.description || 'Sin descripción'}
        </T>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 3 }}>
        <T v="small" color="inkFaint" tabular>
          {fmtRelativeDay(grade.gradedOn)}
        </T>
        {grade.isNew ? <Tag label="Nueva" tone="mark" /> : null}
      </View>
    </Pressable>
  );
}

function subjectRows(s: Summary): { rows: DumbbellRow[]; from: string; to: string } | null {
  const periods = [...s.periods].sort((a, b) => a.sortOrder - b.sortOrder);
  if (!periods.length) return null;
  const first = periods[0];
  const last = periods[periods.length - 1];
  const pick = (subject: Summary['subjects'][number], id: string) => subject.periodAverages.find((p) => p.periodBetelId === id) ?? null;
  const rows = s.subjects
    .map((sub) => {
      const a = periods.length > 1 ? pick(sub, first.betelId) : null;
      const b = pick(sub, last.betelId);
      return { label: titleCase(sub.subjectName), from: a?.value ?? null, to: b?.value ?? null, toRaw: b?.raw, indent: !!sub.parentName, muted: !sub.countsInAverage };
    })
    .filter((r) => r.from !== null || r.to !== null);
  return { rows, from: periods.length > 1 ? titleCase(first.name) : '', to: titleCase(last.name) };
}

export default function HomeScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const { isPhone } = useLayout();
  const { user } = useAuth();
  const { active } = useActiveProfile();
  const { data, isLoading, error, refetch, isRefetching } = useSummary(active?.id);
  const sync = useSyncNow(active);

  if (!active) return null;
  if (isLoading && !data) {
    return (
      <Screen>
        <SkeletonDashboard />
      </Screen>
    );
  }
  if (error && !data) {
    return (
      <Screen>
        <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
      </Screen>
    );
  }
  if (!data) return null;

  const fresh = data.recentGrades.filter((g) => g.isNew);
  const subjects = subjectRows(data);
  const annotationsTotal = data.counts.annotationsPositive + data.counts.annotationsNegative + data.counts.annotationsNeutral;
  const student = titleCase(data.profile.studentName || active.alias).split(' ')[0];
  const greeting = user?.firstName ? `Hola, ${user.firstName}` : 'Hola';

  return (
    <Screen
      title={greeting}
      subtitle={`${titleCase(data.profile.studentName || active.alias)} · ${titleCase(data.profile.courseName)} · sincronizado ${fmtAgo(data.profile.lastSyncAt)}`}
      right={<SyncButton profile={active} />}
      onRefresh={() => void sync.run()}
      refreshing={sync.pending || isRefetching}>
      {data.profile.lastSyncStatus === 'error' ? (
        <View style={{ backgroundColor: c.redSoft, borderRadius: 10, padding: 14, gap: 4 }} accessibilityRole="alert">
          <T v="bodyStrong" color="red">
            La última sincronización con el portal falló
          </T>
          <T v="small" style={{ color: c.red }}>
            {data.profile.lastSyncError ?? 'Revisa la clave del alumno en la sección Alumnos.'} Estás viendo los datos guardados.
          </T>
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button label="Mi semana" icon={CalendarCheck} variant="secondary" size="sm" onPress={() => router.push('/semana')} />
        <Button label="Rendimiento y metas" icon={Goal} variant="secondary" size="sm" onPress={() => router.push('/rendimiento')} />
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: isPhone ? 24 : 32 }}>
        <Block index={0} basis={300} grow={0}>
          <Sheet style={{ alignItems: 'center', gap: 18 }}>
            <AverageDial value={data.averages.currentPeriod?.value ?? data.averages.annual?.value ?? null} raw={data.averages.currentPeriod?.raw} label={data.averages.currentPeriod ? `Promedio ${titleCase(data.averages.currentPeriod.periodName).toLowerCase()}` : 'Promedio'} size={isPhone ? 230 : 250} />
            <Divider style={{ alignSelf: 'stretch' }} />
            <View style={{ flexDirection: 'row', alignSelf: 'stretch', justifyContent: 'space-around', gap: 12 }}>
              <View style={{ alignItems: 'center' }}>
                <T v="figureSm" tabular style={{ color: isRed(data.averages.annual?.value) ? c.red : c.ink }}>
                  {fmtGrade(data.averages.annual?.value ?? null, data.averages.annual?.raw)}
                </T>
                <T v="label" color="inkFaint">
                  Año {data.year}
                </T>
              </View>
              {data.averages.byPeriod.map((p) => (
                <View key={p.periodBetelId} style={{ alignItems: 'center' }}>
                  <T v="figureSm" tabular style={{ color: isRed(p.value) ? c.red : c.ink }}>
                    {fmtGrade(p.value, p.raw)}
                  </T>
                  <T v="label" color="inkFaint" numberOfLines={1}>
                    {titleCase(p.periodName).replace('Semestre', 'sem.')}
                  </T>
                </View>
              ))}
            </View>
          </Sheet>
        </Block>

        <Block index={1} basis={380} grow={2}>
          <SectionTitle
            title={fresh.length ? `${fresh.length} ${fresh.length === 1 ? 'nota nueva' : 'notas nuevas'}` : 'Últimas notas'}
            hint={fresh.length ? `Aparecieron esta semana en el portal de ${student}.` : `${data.counts.grades} notas este año, ${data.counts.redGrades} ${data.counts.redGrades === 1 ? 'roja' : 'rojas'}.`}
            right={<MoreLink label="Todas" onPress={() => router.push('/notas')} />}
          />
          <View>
            {data.recentGrades.slice(0, 6).map((g) => (
              <GradeLine key={g.id} grade={g} onPress={() => router.push({ pathname: '/notas', params: { nota: g.id } })} />
            ))}
            {data.recentGrades.length === 0 ? <T color="inkSoft">Todavía no hay notas registradas este año.</T> : null}
          </View>
        </Block>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: isPhone ? 24 : 32 }}>
        <Block index={2} basis={420} grow={2}>
          <SectionTitle title="Cómo va el año" hint="Promedio de las notas puestas cada mes." />
          <Sheet pad={14}>
            <TrendChart data={data.gradeTimeline} height={isPhone ? 190 : 230} />
          </Sheet>
        </Block>
        <Block index={3} basis={300}>
          <SectionTitle title="Lo que viene" hint={data.upcomingEvents.length ? 'Pruebas y eventos del curso.' : undefined} right={<MoreLink label="Calendario" onPress={() => router.push('/calendario')} />} />
          {data.upcomingEvents.length ? data.upcomingEvents.slice(0, 4).map((e) => <EventRow key={e.id} event={e} onPress={() => router.push({ pathname: '/calendario', params: { evento: e.id } })} />) : <T color="inkSoft">No hay pruebas ni eventos anotados para los próximos días.</T>}
        </Block>
      </View>

      {subjects && subjects.rows.length ? (
        <View style={{ flexDirection: 'row' }}>
        <Block index={4} basis={600}>
          <SectionTitle title="Asignatura por asignatura" hint={subjects.from ? 'Qué ramos subieron y cuáles bajaron entre semestres.' : 'Promedio de cada ramo en el semestre.'} right={<MoreLink label="Ver notas" onPress={() => router.push('/notas')} />} />
          <Sheet>
            <DumbbellChart rows={subjects.rows} fromLabel={subjects.from || '—'} toLabel={subjects.to} />
          </Sheet>
        </Block>
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: isPhone ? 24 : 32 }}>
        <Block index={5} basis={300}>
          <SectionTitle title="Hoja de vida" right={<MoreLink label="Ver" onPress={() => router.push('/hoja-de-vida')} />} />
          <Sheet>
            <Donut
              centerLabel="anotaciones"
              slices={[
                { label: 'Positivas', value: data.counts.annotationsPositive, color: c.green },
                { label: 'Negativas', value: data.counts.annotationsNegative, color: c.red },
                { label: 'Observaciones', value: data.counts.annotationsNeutral, color: c.amber },
              ]}
            />
            {data.recentAnnotations[0] ? (
              <View style={{ marginTop: 16, gap: 2 }}>
                <T v="label" color="inkFaint">
                  La más reciente · {fmtDate(data.recentAnnotations[0].notedOn)}
                </T>
                <T v="small" color="inkSoft" numberOfLines={3}>
                  {data.recentAnnotations[0].description || data.recentAnnotations[0].title}
                </T>
              </View>
            ) : annotationsTotal === 0 ? (
              <T v="small" color="inkSoft" style={{ marginTop: 12 }}>
                Sin anotaciones este año.
              </T>
            ) : null}
          </Sheet>
        </Block>
        <Block index={6} basis={300}>
          <SectionTitle title="Atrasos" hint={`${data.counts.tardies} en el año`} right={<MoreLink label="Ver" onPress={() => router.push('/atrasos')} />} />
          <Sheet style={{ gap: 20 }}>
            <WeekdayDots data={data.tardiesByWeekday} />
            <ColumnChart height={70} summary="Atrasos por mes" data={data.tardiesByMonth.map((m) => ({ label: MONTHS_SHORT[+m.month.slice(5, 7) - 1], value: m.count, tone: 'amber' as const }))} />
          </Sheet>
        </Block>
        <Block index={7} basis={300}>
          <SectionTitle title="Reparto de notas" hint="Cuántas notas hay en cada tramo." />
          <Sheet>
            <ColumnChart summary="Notas por tramo" data={data.gradeDistribution.map((b) => ({ label: b.bucket.replace(/\./g, ','), value: b.count, tone: parseFloat(b.bucket) < 4 ? ('red' as const) : ('blue' as const) }))} />
          </Sheet>
        </Block>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: isPhone ? 24 : 32 }}>
        <Block index={8} basis={420} grow={2}>
          <SectionTitle title="Comunicaciones" hint={data.counts.unreadMessages ? `${data.counts.unreadMessages} sin leer` : 'Todo leído'} right={<MoreLink label="Todas" onPress={() => router.push('/comunicaciones')} />} />
          <View>
            {data.recentMessages.map((m) => (
              <Pressable key={m.id} onPress={() => router.push({ pathname: '/comunicaciones/[id]', params: { id: m.id } })} accessibilityRole="link" style={(s) => [{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: c.rule }, (s.pressed || (s as { hovered?: boolean }).hovered) && { backgroundColor: c.sunken }]}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: m.readAt ? 'transparent' : c.red }} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T v={m.readAt ? 'body' : 'bodyStrong'} numberOfLines={1}>
                    {m.title || 'Sin asunto'}
                  </T>
                  <T v="small" color="inkSoft" numberOfLines={1}>
                    {titleCase(m.subjectName)} · {fmtDateTime(m.sentAt)}
                  </T>
                </View>
              </Pressable>
            ))}
            {data.recentMessages.length === 0 ? <T color="inkSoft">No hay comunicaciones este año.</T> : null}
          </View>
        </Block>
        <Block index={9} basis={300}>
          <SectionTitle title="Camino al colegio" />
          <SchoolDistance profile={data.profile} />
          {data.todayClasses.length ? (
            <View style={{ marginTop: 24 }}>
              <T v="h3" style={{ marginBottom: 4 }}>
                Clases de hoy
              </T>
              {data.todayClasses.slice(0, 8).map((e) => (
                <View key={e.id} style={{ flexDirection: 'row', gap: 12, paddingVertical: 6 }}>
                  <T v="small" tabular color="inkFaint" style={{ width: 44 }}>
                    {e.startsAt.slice(11, 16)}
                  </T>
                  <T v="small" style={{ flex: 1 }} numberOfLines={1}>
                    {titleCase(e.title)}
                  </T>
                </View>
              ))}
            </View>
          ) : null}
        </Block>
      </View>
    </Screen>
  );
}
