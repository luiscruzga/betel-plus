import { useLocalSearchParams, useRouter } from 'expo-router';
import { Printer, Search } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { DumbbellChart, Radar, Sparkline } from '@/charts';
import { useActiveProfile } from '@/data/ActiveProfile';
import { fetchReport, useGradeMatrix, useGrades, useSubjects, useSummary } from '@/data/hooks';
import type { Grade, SubjectRow } from '@/data/types';
import { FilterBar } from '@/features/Filters';
import { GradeDetailDialog } from '@/features/GradeDetailDialog';
import { reportHtml } from '@/features/report';
import { useDebounced } from '@/features/useDebounced';
import { useListState } from '@/features/useListState';
import { YearSelect } from '@/features/YearSelect';
import { errorMessage } from '@/lib/api';
import { printHtml } from '@/services/print';
import { fmtDate, fmtGrade, titleCase } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { Button, DataTable, DateRangeField, EmptyState, ErrorState, Field, GradeMark, Screen, Segmented, Select, Sheet, Skeleton, T, Tag, Toggle, useFeedback, useLayout, type Column } from '@/ui';

type View_ = 'libreta' | 'listado';

function SubjectLine({ row, onGrade, index }: { row: SubjectRow; onGrade: (g: Grade) => void; index: number }) {
  const { c } = useTheme();
  const { isPhone } = useLayout();
  const values = row.grades.map((g) => g.value).filter((v): v is number => v !== null);
  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 12) * 30).duration(300)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingLeft: row.parentName ? 16 : 0, borderBottomWidth: 1, borderBottomColor: c.rule, opacity: row.countsInAverage ? 1 : 0.75 }}>
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <T v={row.parentName ? 'body' : 'bodyStrong'} style={{ flexShrink: 1 }}>
            {titleCase(row.subjectName)}
          </T>
          {row.isComposite ? <Tag label="Compuesta" /> : null}
          {!row.countsInAverage ? <Tag label="No incide" /> : null}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 2 }}>
          {row.grades.length ? (
            row.grades.map((g) => (
              <Pressable key={g.id} onPress={() => onGrade(g)} accessibilityRole="button" accessibilityLabel={`Nota ${fmtGrade(g.value, g.raw)}: ${g.description}`} hitSlop={2} style={(s) => [{ borderRadius: 8 }, (s.pressed || (s as { hovered?: boolean }).hovered) && { backgroundColor: c.sunken }]}>
                <GradeMark value={g.value} raw={g.raw} size="sm" fresh={g.isNew} />
              </Pressable>
            ))
          ) : (
            <T v="small" color="inkFaint">
              Sin notas en este periodo
            </T>
          )}
        </View>
      </View>
      {isPhone ? null : <Sparkline values={values} />}
      <GradeMark value={row.average} raw={row.averageRaw} size="md" />
    </Animated.View>
  );
}

function Libreta({ profileId, year }: { profileId: string; year: number | undefined }) {
  const { c } = useTheme();
  const { data: summary } = useSummary(profileId, year);
  const [period, setPeriod] = useState<string | null>(null);
  const [detail, setDetail] = useState<Grade | null>(null);
  const periods = useMemo(() => [...(summary?.periods ?? [])].sort((a, b) => a.sortOrder - b.sortOrder), [summary]);

  useEffect(() => {
    if (!periods.length) return;
    if (period && (period === 'annual' || periods.some((p) => p.betelId === period))) return;
    setPeriod((periods.find((p) => p.isCurrent) ?? periods[periods.length - 1]).betelId);
  }, [periods, period]);

  const matrix = useGradeMatrix(profileId, year, period && period !== 'annual' ? period : null);
  const { toast } = useFeedback();
  const [printing, setPrinting] = useState(false);
  const printReport = async () => {
    setPrinting(true);
    try {
      const report = await fetchReport(profileId, { year, period: period ?? undefined });
      await printHtml(reportHtml(report));
    } catch (e) {
      toast(errorMessage(e, 'No pudimos generar el informe.'), 'error');
    } finally {
      setPrinting(false);
    }
  };
  const options = [...periods.map((p) => ({ value: p.betelId, label: titleCase(p.name).replace('Semestre', 'sem.') })), { value: 'annual', label: 'Año' }];

  return (
    <View style={{ gap: 20 }}>
      {periods.length ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <Segmented options={options} value={period ?? options[0].value} onChange={setPeriod} />
          <Button label="Informe PDF" icon={Printer} variant="secondary" size="sm" loading={printing} onPress={() => void printReport()} />
        </View>
      ) : null}

      {period === 'annual' && summary ? (
        <Animated.View entering={FadeIn.duration(240)} style={{ gap: 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <GradeMark value={summary.averages.annual?.value ?? null} raw={summary.averages.annual?.raw} size="xl" circled />
            <View style={{ flex: 1 }}>
              <T v="h2">Promedio general {summary.year}</T>
              <T color="inkSoft">Tal como lo publica el portal en el resumen anual.</T>
            </View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 24 }}>
            <Sheet style={{ flexGrow: 2, flexBasis: 420 }}>
              <DumbbellChart
                fromLabel={periods.length > 1 ? titleCase(periods[0].name) : '—'}
                toLabel="Promedio anual"
                rows={summary.subjects.map((s) => ({ label: titleCase(s.subjectName), from: periods.length > 1 ? (s.periodAverages.find((p) => p.periodBetelId === periods[0].betelId)?.value ?? null) : null, to: s.annual, toRaw: s.annualRaw, indent: !!s.parentName, muted: !s.countsInAverage }))}
              />
            </Sheet>
            <Sheet style={{ flexGrow: 1, flexBasis: 300 }}>
              <T v="h3">Perfil por asignatura</T>
              <Radar data={summary.subjects.filter((s) => !s.parentName && s.countsInAverage).map((s) => ({ label: titleCase(s.subjectName), value: s.annual }))} />
            </Sheet>
          </View>
        </Animated.View>
      ) : matrix.isLoading && !matrix.data ? (
        <View style={{ gap: 18 }}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <View style={{ flex: 1, gap: 8 }}>
                <Skeleton width={`${40 + (i % 3) * 12}%`} delay={i * 70} />
                <Skeleton width={`${60 + (i % 2) * 20}%`} height={22} delay={i * 70} />
              </View>
              <Skeleton width={46} height={46} round={23} delay={i * 70} />
            </View>
          ))}
        </View>
      ) : matrix.error && !matrix.data ? (
        <ErrorState message={errorMessage(matrix.error)} onRetry={() => void matrix.refetch()} />
      ) : matrix.data ? (
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 12 }}>
            <GradeMark value={matrix.data.general.value} raw={matrix.data.general.raw} size="lg" circled />
            <View style={{ flex: 1 }}>
              <T v="h2">{titleCase(matrix.data.period.name)}</T>
              <T v="small" color="inkSoft" tabular>
                {fmtDate(matrix.data.period.startsOn)} a {fmtDate(matrix.data.period.endsOn)} · promedio general del periodo
              </T>
            </View>
          </View>
          <View style={{ borderTopWidth: 1, borderTopColor: c.line }}>
            {matrix.data.subjects.length ? matrix.data.subjects.map((row, i) => <SubjectLine key={row.subjectName} row={row} index={i} onGrade={setDetail} />) : <EmptyState title="Sin asignaturas en este periodo" />}
          </View>
          <T v="small" color="inkFaint" style={{ marginTop: 12 }}>
            Toca una nota para ver su descripción y sus subcalificaciones. Las notas con destacador llegaron en los últimos 7 días.
          </T>
        </View>
      ) : null}
      <GradeDetailDialog profileId={profileId} grade={detail} onClose={() => setDetail(null)} />
    </View>
  );
}

type GradeFilters = { period: string | null; subject: string | null; q: string; from: string | null; to: string | null; onlyRed: boolean };

function Listado({ profileId, year, openId }: { profileId: string; year: number | undefined; openId?: string }) {
  const { data: summary } = useSummary(profileId, year);
  const { data: subjects } = useSubjects(profileId, year);
  const list = useListState<GradeFilters>({ sort: { key: 'gradedOn', order: 'desc' }, filters: { period: null, subject: null, q: '', from: null, to: null, onlyRed: false } });
  const q = useDebounced(list.filters.q);
  const { data, isLoading, isFetching, error, refetch } = useGrades(profileId, { ...list.query, q, year, onlyRed: list.filters.onlyRed || undefined });
  const [detail, setDetail] = useState<Grade | null>(null);

  useEffect(() => {
    if (!openId || !data) return;
    const found = data.items.find((g) => g.id === openId);
    if (found) setDetail(found);
  }, [openId, data]);

  const columns: Column<Grade>[] = [
    { key: 'gradedOn', title: 'Fecha', width: 120, sortKey: 'gradedOn', render: (g) => <T v="small" tabular>{fmtDate(g.gradedOn)}</T> },
    { key: 'subject', title: 'Asignatura', width: 220, sortKey: 'subjectName', render: (g) => <T v="smallStrong" numberOfLines={1}>{titleCase(g.subjectName)}</T> },
    { key: 'description', title: 'Evaluación', width: 340, minWidth: 140, render: (g) => <T v="small" color="inkSoft" numberOfLines={2}>{g.description || '—'}</T> },
    { key: 'period', title: 'Periodo', width: 150, render: (g) => <T v="small" color="inkSoft" numberOfLines={1}>{titleCase(g.periodName)}</T> },
    { key: 'value', title: 'Nota', width: 96, sortKey: 'value', align: 'right', render: (g) => <GradeMark value={g.value} raw={g.raw} size="sm" fresh={g.isNew} /> },
  ];

  return (
    <View style={{ gap: 16 }}>
      <FilterBar active={list.activeFilters} onReset={list.reset} primary={<Field kind="search" icon={Search} placeholder="Buscar evaluación" value={list.filters.q} onChangeText={(t) => list.setFilter('q', t)} accessibilityLabel="Buscar por descripción de la evaluación" />}>
        <Select label="Periodo" value={list.filters.period ?? ''} onChange={(v) => list.setFilter('period', v || null)} options={[{ value: '', label: 'Todos' }, ...(summary?.periods ?? []).map((p) => ({ value: p.betelId, label: titleCase(p.name) }))]} style={{ minWidth: 170 }} />
        <Select label="Asignatura" value={list.filters.subject ?? ''} onChange={(v) => list.setFilter('subject', v || null)} options={[{ value: '', label: 'Todas' }, ...(subjects ?? []).map((s) => ({ value: s.name, label: titleCase(s.name) }))]} style={{ minWidth: 200 }} />
        <DateRangeField from={list.filters.from} to={list.filters.to} onChange={(r) => list.patchFilters(r)} />
        <View style={{ minWidth: 200 }}>
          <Toggle label="Solo notas rojas" value={list.filters.onlyRed} onChange={(v) => list.setFilter('onlyRed', v)} />
        </View>
      </FilterBar>
      {error && !data ? (
        <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
      ) : (
        <DataTable
          columns={columns}
          rows={data?.items ?? []}
          rowKey={(g) => g.id}
          loading={isLoading || isFetching}
          sort={list.sort}
          onSort={list.setSort}
          page={list.page}
          pageSize={list.pageSize}
          total={data?.total ?? 0}
          onPage={list.setPage}
          onPageSize={list.setPageSize}
          onRowPress={setDetail}
          isHighlighted={(g) => g.isNew}
          emptyTitle="Ninguna nota coincide"
          emptyMessage="Cambia el periodo, la asignatura o el rango de fechas."
          renderCard={(g) => (
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <GradeMark value={g.value} raw={g.raw} fresh={g.isNew} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <T v="bodyStrong" numberOfLines={1}>{titleCase(g.subjectName)}</T>
                <T v="small" color="inkSoft" numberOfLines={2}>{g.description || 'Sin descripción'}</T>
              </View>
              <T v="small" color="inkFaint" tabular>{fmtDate(g.gradedOn)}</T>
            </View>
          )}
        />
      )}
      {data && data.total > 0 && list.filters.onlyRed ? (
        <T v="small" color="inkFaint">
          Una nota es roja cuando está bajo 4,0.
        </T>
      ) : null}
      <GradeDetailDialog profileId={profileId} grade={detail} onClose={() => setDetail(null)} />
    </View>
  );
}

export default function GradesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ nota?: string }>();
  const { active } = useActiveProfile();
  const [view, setView] = useState<View_>(params.nota ? 'listado' : 'libreta');
  const [year, setYear] = useState<number | undefined>(undefined);
  const { data: summary } = useSummary(active?.id, year);

  useEffect(() => {
    if (params.nota) setView('listado');
  }, [params.nota]);

  if (!active) return null;
  return (
    <Screen
      title="Calificaciones"
      subtitle={`${active.alias} · ${titleCase(active.courseName)}`}
      right={
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {summary ? <YearSelect years={summary.years} value={year ?? summary.year} onChange={setYear} /> : null}
          <Segmented options={[{ value: 'libreta', label: 'Libreta' }, { value: 'listado', label: 'Listado' }]} value={view} onChange={(v) => { setView(v); if (params.nota) router.setParams({ nota: undefined }); }} />
        </View>
      }>
      {view === 'libreta' ? <Libreta profileId={active.id} year={year} /> : <Listado profileId={active.id} year={year} openId={params.nota} />}
    </Screen>
  );
}
