import { useRouter } from 'expo-router';
import { Search } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { useActiveProfile } from '@/data/ActiveProfile';
import { useMessages, useSubjects, useSummary } from '@/data/hooks';
import type { Message } from '@/data/types';
import { FilterBar } from '@/features/Filters';
import { useDebounced } from '@/features/useDebounced';
import { useListState } from '@/features/useListState';
import { YearSelect } from '@/features/YearSelect';
import { errorMessage } from '@/lib/api';
import { fmtDate, fmtDateTime, fmtTime, titleCase } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { DataTable, DateRangeField, ErrorState, Field, Screen, Select, T, Tag, Toggle, type Column } from '@/ui';

type Filters = { subject: string | null; q: string; unread: boolean; task: '' | 'pending' | 'done'; from: string | null; to: string | null };

function Unread({ on }: { on: boolean }) {
  const { c } = useTheme();
  return <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: on ? c.red : 'transparent' }} accessibilityLabel={on ? 'Sin leer' : undefined} />;
}

/** Estado del pendiente asociado a la comunicación, si lo tiene. */
function TaskTag({ m }: { m: Message }) {
  if (!m.task) return null;
  if (m.task.status === 'done') return <Tag label="Hecho" tone="green" />;
  return <Tag label={m.task.dueOn ? `Pendiente · ${fmtDate(m.task.dueOn).slice(0, 5)}` : 'Pendiente'} tone="amber" />;
}

export default function MessagesScreen() {
  const router = useRouter();
  const { active } = useActiveProfile();
  const [year, setYear] = useState<number | undefined>(undefined);
  const { data: summary } = useSummary(active?.id, year);
  const { data: subjects } = useSubjects(active?.id, year);
  const list = useListState<Filters>({ sort: { key: 'sentAt', order: 'desc' }, filters: { subject: null, q: '', unread: false, task: '', from: null, to: null } });
  const q = useDebounced(list.filters.q);
  const { data, isLoading, isFetching, error, refetch } = useMessages(active?.id, { ...list.query, q, year, unread: list.filters.unread || undefined, task: list.filters.task || undefined });
  const pendingTasks = data?.summary?.pendingTasks ?? 0;

  if (!active) return null;
  const open = (m: Message) => router.push({ pathname: '/comunicaciones/[id]', params: { id: m.id } });

  const columns: Column<Message>[] = [
    { key: 'unread', title: '', width: 36, render: (m) => <Unread on={!m.readAt} /> },
    { key: 'title', title: 'Asunto', width: 380, minWidth: 160, sortKey: 'title', render: (m) => <View style={{ gap: 4 }}><T v={m.readAt ? 'small' : 'smallStrong'} numberOfLines={2}>{m.title || 'Sin asunto'}</T><TaskTag m={m} /></View> },
    { key: 'subject', title: 'Asignatura', width: 230, sortKey: 'subjectName', render: (m) => <T v="small" color="inkSoft" numberOfLines={1}>{titleCase(m.subjectName)}</T> },
    { key: 'sender', title: 'Enviada por', width: 200, render: (m) => <T v="small" color="inkSoft" numberOfLines={1}>{m.senderName ? titleCase(m.senderName) : '—'}</T> },
    { key: 'sentAt', title: 'Fecha y hora', width: 170, sortKey: 'sentAt', render: (m) => <T v="small" tabular>{fmtDateTime(m.sentAt)}</T> },
  ];

  return (
    <Screen
      title="Comunicaciones"
      subtitle={summary ? (summary.counts.unreadMessages ? `${summary.counts.unreadMessages} sin leer en Betel+` : 'Todas leídas') : undefined}
      right={summary ? <YearSelect years={summary.years} value={year ?? summary.year} onChange={setYear} /> : null}>
      <View style={{ gap: 16 }}>
        <FilterBar active={list.activeFilters} onReset={list.reset} primary={<Field kind="search" icon={Search} placeholder="Buscar por asunto" value={list.filters.q} onChangeText={(t) => list.setFilter('q', t)} accessibilityLabel="Buscar comunicaciones por asunto" />}>
          <Select label="Asignatura" value={list.filters.subject ?? ''} onChange={(v) => list.setFilter('subject', v || null)} options={[{ value: '', label: 'Todas' }, ...(subjects ?? []).map((x) => ({ value: x.name, label: titleCase(x.name) }))]} style={{ minWidth: 200 }} />
          <DateRangeField from={list.filters.from} to={list.filters.to} onChange={(r) => list.patchFilters(r)} />
          <Select label="Pendientes" badge={pendingTasks} value={list.filters.task} onChange={(v) => list.setFilter('task', v)} options={[{ value: '' as const, label: 'Todas' }, { value: 'pending' as const, label: 'Pendientes', count: pendingTasks }, { value: 'done' as const, label: 'Hechas' }]} style={{ minWidth: 160 }} />
          <View style={{ minWidth: 190 }}>
            <Toggle label="Solo sin leer" value={list.filters.unread} onChange={(v) => list.setFilter('unread', v)} />
          </View>
        </FilterBar>
        {error && !data ? (
          <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
        ) : (
          <DataTable
            columns={columns}
            rows={data?.items ?? []}
            rowKey={(m) => m.id}
            loading={isLoading || isFetching}
            sort={list.sort}
            onSort={list.setSort}
            page={list.page}
            pageSize={list.pageSize}
            total={data?.total ?? 0}
            onPage={list.setPage}
            onPageSize={list.setPageSize}
            onRowPress={open}
            emptyTitle={list.activeFilters ? 'Ninguna comunicación coincide' : 'Sin comunicaciones'}
            emptyMessage={list.activeFilters ? 'Prueba con otro asunto o quita filtros.' : 'El colegio no ha enviado comunicaciones este año.'}
            renderCard={(m) => (
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <Unread on={!m.readAt} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T v={m.readAt ? 'body' : 'bodyStrong'} numberOfLines={2}>{m.title || 'Sin asunto'}</T>
                  <T v="small" color="inkSoft" numberOfLines={1}>{titleCase(m.subjectName)}</T>
                  {m.task ? <View style={{ marginTop: 4 }}><TaskTag m={m} /></View> : null}
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <T v="small" color="inkFaint" tabular>{fmtDate(m.sentAt)}</T>
                  <T v="label" color="inkFaint" tabular>{fmtTime(m.sentAt?.slice(11))}</T>
                </View>
              </View>
            )}
          />
        )}
      </View>
    </Screen>
  );
}
