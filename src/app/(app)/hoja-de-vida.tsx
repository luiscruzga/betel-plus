import { Minus, Search, ThumbsDown, ThumbsUp } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Donut } from '@/charts';
import { useActiveProfile } from '@/data/ActiveProfile';
import { useAnnotations, useAnnotationTrend, useSubjects, useSummary } from '@/data/hooks';
import type { Annotation } from '@/data/types';
import { FilterBar } from '@/features/Filters';
import { InsightList, KindByMonth } from '@/features/Insights';
import { useDebounced } from '@/features/useDebounced';
import { useListState } from '@/features/useListState';
import { YearSelect } from '@/features/YearSelect';
import { errorMessage } from '@/lib/api';
import { fmtDate, MONTHS_SHORT, titleCase } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { DataTable, DateRangeField, Dialog, ErrorState, Field, Screen, Select, Sheet, Skeleton, T, Tag, type Column } from '@/ui';

const KIND = {
  positive: { label: 'Positiva', tone: 'green', icon: ThumbsUp },
  negative: { label: 'Negativa', tone: 'red', icon: ThumbsDown },
  neutral: { label: 'Observación', tone: 'amber', icon: Minus },
} as const;

function KindTag({ kind }: { kind: Annotation['kind'] }) {
  const k = KIND[kind];
  return <Tag label={k.label} tone={k.tone} icon={k.icon} />;
}

type Filters = { kind: string | null; subject: string | null; q: string; from: string | null; to: string | null };

export default function AnnotationsScreen() {
  const { c } = useTheme();
  const { active } = useActiveProfile();
  const [year, setYear] = useState<number | undefined>(undefined);
  const { data: summary } = useSummary(active?.id, year);
  const { data: subjects } = useSubjects(active?.id, year);
  const list = useListState<Filters>({ sort: { key: 'notedOn', order: 'desc' }, filters: { kind: null, subject: null, q: '', from: null, to: null } });
  const q = useDebounced(list.filters.q);
  const { data, isLoading, isFetching, error, refetch } = useAnnotations(active?.id, { ...list.query, q, year: year ?? summary?.year });
  const [open, setOpen] = useState<Annotation | null>(null);
  const { data: trend } = useAnnotationTrend(active?.id, year);

  if (!active) return null;

  const columns: Column<Annotation>[] = [
    { key: 'notedOn', title: 'Fecha', width: 120, sortKey: 'notedOn', render: (a) => <T v="small" tabular>{fmtDate(a.notedOn)}</T> },
    { key: 'kind', title: 'Tipo', width: 140, sortKey: 'kind', render: (a) => <KindTag kind={a.kind} /> },
    { key: 'subject', title: 'Asignatura', width: 210, sortKey: 'subjectName', render: (a) => <T v="smallStrong" numberOfLines={1}>{titleCase(a.subjectName) || '—'}</T> },
    { key: 'title', title: 'Título', width: 190, render: (a) => <T v="small" numberOfLines={2}>{a.title || '—'}</T> },
    { key: 'description', title: 'Descripción', width: 380, minWidth: 160, render: (a) => <T v="small" color="inkSoft" numberOfLines={2}>{a.description || '—'}</T> },
  ];
  const s = data?.summary;

  return (
    <Screen title="Hoja de vida" subtitle={`Anotaciones de ${active.alias} registradas por sus profesores.`} right={summary ? <YearSelect years={summary.years} value={year ?? summary.year} onChange={setYear} /> : null}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 24 }}>
        <View style={{ flexGrow: 1, flexBasis: 300, maxWidth: 520, minWidth: 0 }}>
          {s ? (
            <Sheet >
              <Donut
                centerLabel="anotaciones"
                slices={[
                  { label: 'Positivas', value: s.positive, color: c.green },
                  { label: 'Negativas', value: s.negative, color: c.red },
                  { label: 'Observaciones', value: s.neutral, color: c.amber },
                ]}
              />
            </Sheet>
          ) : isLoading ? (
            <Sheet style={{ flexDirection: 'row', alignItems: 'center', gap: 24 }}>
              <Skeleton width={132} height={132} round={66} />
              <View style={{ flex: 1, gap: 12 }}>
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} width={`${80 - i * 12}%`} delay={i * 90} />
                ))}
              </View>
            </Sheet>
          ) : null}
        </View>
        {trend && trend.byMonth.length ? (
          <Sheet style={{ flexGrow: 2, flexBasis: 340, gap: 16 }}>
            <T v="h3">Cómo ha cambiado</T>
            <InsightList items={trend.insights} />
            <KindByMonth data={trend.byMonth.slice(-10)} labels={trend.byMonth.slice(-10).map((m) => MONTHS_SHORT[+m.month.slice(5, 7) - 1])} />
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <T v="label" style={{ color: c.green }}>▲ positivas</T>
              <T v="label" style={{ color: c.red }}>▼ negativas</T>
            </View>
          </Sheet>
        ) : null}
      </View>

      {trend && trend.bySubject.length ? (
        <View>
          <T v="h3" style={{ marginBottom: 4 }}>Por asignatura</T>
          {trend.bySubject.map((r) => (
            <View key={r.subjectName} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.rule }}>
              <T v="small" style={{ flex: 1 }} numberOfLines={1}>{titleCase(r.subjectName)}</T>
              <T v="smallStrong" tabular style={{ color: c.green, width: 36, textAlign: 'right' }} accessibilityLabel={`${r.positive} positivas`}>{r.positive ? `+${r.positive}` : '0'}</T>
              <T v="smallStrong" tabular style={{ color: c.red, width: 36, textAlign: 'right' }} accessibilityLabel={`${r.negative} negativas`}>{r.negative ? `−${r.negative}` : '0'}</T>
              <T v="smallStrong" tabular style={{ color: c.amber, width: 36, textAlign: 'right' }} accessibilityLabel={`${r.neutral} observaciones`}>{r.neutral}</T>
            </View>
          ))}
        </View>
      ) : null}

      <View style={{ gap: 16 }}>
        <FilterBar active={list.activeFilters} onReset={list.reset} primary={<Field kind="search" icon={Search} placeholder="Buscar en las anotaciones" value={list.filters.q} onChangeText={(t) => list.setFilter('q', t)} accessibilityLabel="Buscar en título y descripción" />}>
          <Select label="Tipo" value={list.filters.kind ?? ''} onChange={(v) => list.setFilter('kind', v || null)} options={[{ value: '', label: 'Todos' }, { value: 'positive', label: 'Positivas' }, { value: 'negative', label: 'Negativas' }, { value: 'neutral', label: 'Observaciones' }]} style={{ minWidth: 170 }} />
          <Select label="Asignatura" value={list.filters.subject ?? ''} onChange={(v) => list.setFilter('subject', v || null)} options={[{ value: '', label: 'Todas' }, ...(subjects ?? []).map((x) => ({ value: x.name, label: titleCase(x.name) }))]} style={{ minWidth: 200 }} />
          <DateRangeField from={list.filters.from} to={list.filters.to} onChange={(r) => list.patchFilters(r)} />
        </FilterBar>
        {error && !data ? (
          <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
        ) : (
          <DataTable
            columns={columns}
            rows={data?.items ?? []}
            rowKey={(a) => a.id}
            loading={isLoading || isFetching}
            sort={list.sort}
            onSort={list.setSort}
            page={list.page}
            pageSize={list.pageSize}
            total={data?.total ?? 0}
            onPage={list.setPage}
            onPageSize={list.setPageSize}
            onRowPress={setOpen}
            emptyTitle={list.activeFilters ? 'Ninguna anotación coincide' : 'Hoja de vida en blanco'}
            emptyMessage={list.activeFilters ? 'Prueba quitando filtros.' : 'No hay anotaciones registradas este año.'}
            renderCard={(a) => (
              <View style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <KindTag kind={a.kind} />
                  <T v="small" color="inkFaint" tabular style={{ marginLeft: 'auto' }}>{fmtDate(a.notedOn)}</T>
                </View>
                <T v="bodyStrong">{titleCase(a.subjectName)}{a.title ? ` · ${a.title}` : ''}</T>
                <T v="small" color="inkSoft" numberOfLines={3}>{a.description}</T>
              </View>
            )}
          />
        )}
      </View>

      <Dialog visible={!!open} onClose={() => setOpen(null)} title={open ? titleCase(open.subjectName) || 'Anotación' : ''} subtitle={open ? fmtDate(open.notedOn) : undefined} width={520}>
        {open ? (
          <>
            <KindTag kind={open.kind} />
            {open.title ? <T v="h3">{open.title}</T> : null}
            <T color="inkSoft" selectable>{open.description || 'Sin descripción.'}</T>
          </>
        ) : (
          <View />
        )}
      </Dialog>
    </Screen>
  );
}
