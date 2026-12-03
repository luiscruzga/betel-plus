import { useState } from 'react';
import { View } from 'react-native';

import { ColumnChart, WeekdayDots } from '@/charts';
import { useActiveProfile } from '@/data/ActiveProfile';
import { useSummary, useTardies, useTardyPatterns } from '@/data/hooks';
import type { Tardy } from '@/data/types';
import { FilterBar } from '@/features/Filters';
import { InsightList } from '@/features/Insights';
import { useListState } from '@/features/useListState';
import { YearSelect } from '@/features/YearSelect';
import { errorMessage } from '@/lib/api';
import { fmtDate, fmtNumber, fmtTime, fmtWeekday, MONTHS_SHORT } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { DataTable, DateRangeField, ErrorState, Screen, Sheet, Skeleton, T, type Column } from '@/ui';

/** Minutos después de las 08:00, hora de entrada. */
function minutesLate(time: string | null) {
  const m = /(\d{2}):(\d{2})/.exec(time ?? '');
  if (!m) return null;
  return Math.max(0, (+m[1] - 8) * 60 + +m[2]);
}

export default function TardiesScreen() {
  const { c } = useTheme();
  const { active } = useActiveProfile();
  const [year, setYear] = useState<number | undefined>(undefined);
  const { data: summary, isLoading: summaryLoading } = useSummary(active?.id, year);
  const list = useListState<{ from: string | null; to: string | null }>({ sort: { key: 'occurredOn', order: 'desc' }, filters: { from: null, to: null } });
  const { data, isLoading, isFetching, error, refetch } = useTardies(active?.id, { ...list.query, year: year ?? summary?.year });
  const { data: patterns } = useTardyPatterns(active?.id, year);

  if (!active) return null;

  const columns: Column<Tardy>[] = [
    { key: 'occurredOn', title: 'Fecha', width: 130, sortKey: 'occurredOn', render: (t) => <T v="small" tabular>{fmtDate(t.occurredOn)}</T> },
    { key: 'weekday', title: 'Día', width: 130, render: (t) => <T v="small" color="inkSoft" style={{ textTransform: 'capitalize' }}>{fmtWeekday(t.occurredOn)}</T> },
    { key: 'arrivedAt', title: 'Hora de llegada', width: 160, sortKey: 'arrivedAt', render: (t) => <T v="smallStrong" tabular>{fmtTime(t.arrivedAt, { seconds: true })}</T> },
    { key: 'late', title: 'Minutos tarde', width: 140, align: 'right', render: (t) => { const m = minutesLate(t.arrivedAt); return <T v="small" tabular style={{ color: m !== null && m >= 10 ? c.red : c.inkSoft }}>{m === null ? '—' : fmtNumber(m)}</T>; } },
    { key: 'note', title: 'Observación', width: 280, minWidth: 120, render: (t) => <T v="small" color="inkSoft" numberOfLines={2}>{t.note || '—'}</T> },
  ];

  return (
    <Screen title="Atrasos" subtitle={`Llegadas después de la hora de entrada de ${active.alias}.`} right={summary ? <YearSelect years={summary.years} value={year ?? summary.year} onChange={setYear} /> : null}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 24 }}>
        <View style={{ flexBasis: 180, flexGrow: 0, gap: 16, justifyContent: 'center' }}>
          <View>
            {data ? <T v="figure" tabular>{fmtNumber(data.summary.total)}</T> : isLoading ? <Skeleton width={64} height={44} style={{ marginBottom: 4 }} /> : <T v="figure" tabular>—</T>}
            <T v="small" color="inkSoft">atrasos en el año</T>
          </View>
          <View>
            {!data && isLoading ? <Skeleton width={84} height={28} style={{ marginBottom: 4 }} /> : <T v="figureSm" tabular>{data?.summary.averageMinutesLate != null ? `${fmtNumber(Math.round(data.summary.averageMinutesLate))} min` : '—'}</T>}
            <T v="small" color="inkSoft">tarde en promedio (desde las 08:00)</T>
          </View>
        </View>
        {summary ? (
          <>
            <Sheet style={{ flexGrow: 1, flexBasis: 260 }}>
              <T v="h3" style={{ marginBottom: 12 }}>Por día de la semana</T>
              <WeekdayDots data={summary.tardiesByWeekday} />
            </Sheet>
            <Sheet style={{ flexGrow: 2, flexBasis: 320 }}>
              <T v="h3" style={{ marginBottom: 12 }}>Por mes</T>
              <ColumnChart height={96} summary="Atrasos por mes" data={summary.tardiesByMonth.map((m) => ({ label: MONTHS_SHORT[+m.month.slice(5, 7) - 1], value: m.count, tone: 'amber' as const }))} />
            </Sheet>
          </>
        ) : summaryLoading ? (
          <>
            <Sheet style={{ flexGrow: 1, flexBasis: 260, gap: 12 }}>
              <Skeleton width={160} height={18} />
              <Skeleton height={96} round={8} delay={80} />
            </Sheet>
            <Sheet style={{ flexGrow: 2, flexBasis: 320, gap: 12 }}>
              <Skeleton width={90} height={18} delay={120} />
              <Skeleton height={96} round={8} delay={200} />
            </Sheet>
          </>
        ) : null}
      </View>

      {patterns && patterns.total > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 24 }}>
          <Sheet style={{ flexGrow: 2, flexBasis: 320, gap: 16 }}>
            <T v="h3">Lo que muestran los atrasos</T>
            <InsightList items={patterns.insights.length ? patterns.insights : ['No se ve un patrón claro: los atrasos están repartidos.']} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 24 }}>
              <View>
                <T v="figureSm" tabular>{patterns.averageArrival ?? '—'}</T>
                <T v="label" color="inkFaint">llegada promedio (entrada {patterns.entryTime})</T>
              </View>
              <View>
                <T v="figureSm" tabular>{fmtNumber(patterns.last30)}</T>
                <T v="label" color="inkFaint">últimos 30 días ({fmtNumber(patterns.prev30)} el mes anterior)</T>
              </View>
              {patterns.streakWeeks >= 2 ? (
                <View>
                  <T v="figureSm" tabular style={{ color: c.amber }}>{fmtNumber(patterns.streakWeeks)}</T>
                  <T v="label" color="inkFaint">semanas seguidas con atraso</T>
                </View>
              ) : null}
            </View>
          </Sheet>
          <Sheet style={{ flexGrow: 1, flexBasis: 260 }}>
            <T v="h3" style={{ marginBottom: 12 }}>Cuánto tarde</T>
            <ColumnChart height={96} summary="Atrasos según minutos de retraso" data={patterns.byDelay.map((b) => ({ label: b.label.replace(' min', ''), value: b.count, tone: 'amber' as const }))} />
          </Sheet>
        </View>
      ) : null}

      <View style={{ gap: 16 }}>
        <FilterBar active={list.activeFilters} onReset={list.reset}>
          <DateRangeField from={list.filters.from} to={list.filters.to} onChange={(r) => list.patchFilters(r)} />
        </FilterBar>
        {error && !data ? (
          <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
        ) : (
          <DataTable
            columns={columns}
            rows={data?.items ?? []}
            rowKey={(t) => t.id}
            loading={isLoading || isFetching}
            sort={list.sort}
            onSort={list.setSort}
            page={list.page}
            pageSize={list.pageSize}
            total={data?.total ?? 0}
            onPage={list.setPage}
            onPageSize={list.setPageSize}
            emptyTitle={list.activeFilters ? 'Sin atrasos en ese rango' : 'Sin atrasos'}
            emptyMessage={list.activeFilters ? 'Prueba con otras fechas.' : 'Ni un atraso registrado este año.'}
            renderCard={(t) => (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <T v="bodyStrong" tabular>{fmtDate(t.occurredOn)}</T>
                  <T v="small" color="inkSoft" style={{ textTransform: 'capitalize' }}>{fmtWeekday(t.occurredOn)}{t.note ? ` · ${t.note}` : ''}</T>
                </View>
                <T v="figureSm" tabular>{fmtTime(t.arrivedAt)}</T>
              </View>
            )}
          />
        )}
      </View>
    </Screen>
  );
}
