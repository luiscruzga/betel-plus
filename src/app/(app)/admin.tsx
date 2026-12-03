import { Redirect } from 'expo-router';
import { Search } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { ColumnChart, Donut } from '@/charts';
import { useAdminAudit, useAdminStats, useAdminUsers, useMe, useSetRole } from '@/data/hooks';
import type { AdminProfile, AdminUser, AuditEntry, Role } from '@/data/types';
import { FilterBar } from '@/features/Filters';
import { useDebounced } from '@/features/useDebounced';
import { useListState } from '@/features/useListState';
import { errorMessage } from '@/lib/api';
import { fmtAgo, fmtDate, fmtInstant, fmtNumber, fmtRunBody, titleCase } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { Avatar, Button, DataTable, Dialog, ErrorState, Field, FullScreenLoader, Screen, Segmented, Select, Sheet, T, Tag, useFeedback, type Column } from '@/ui';

const ROLES: { value: Role; label: string; hint: string }[] = [
  { value: 'admin', label: 'Administrador', hint: 'Gestiona usuarios y ve la auditoría' },
  { value: 'user', label: 'Apoderado', hint: 'Agrega alumnos y recibe notificaciones' },
  { value: 'viewer', label: 'Solo lectura', hint: 'Ve los alumnos, no puede agregar ni quitar' },
];
const roleLabel = (r: Role) => ROLES.find((x) => x.value === r)?.label ?? r;
const roleTone = (r: Role) => (r === 'admin' ? 'red' : r === 'viewer' ? 'neutral' : 'blue') as 'red' | 'neutral' | 'blue';

/** Avatares superpuestos de los alumnos de un usuario, con el total al lado. */
function StudentStack({ profiles, total }: { profiles: AdminProfile[]; total: number }) {
  const { c } = useTheme();
  if (total === 0) return <T v="small" color="inkFaint">Sin alumnos</T>;
  const shown = profiles.slice(0, 3);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} accessibilityLabel={`${total} ${total === 1 ? 'alumno' : 'alumnos'}: ${profiles.map((p) => p.alias).join(', ')}`}>
      <View style={{ flexDirection: 'row' }}>
        {shown.map((p, i) => (
          <View key={p.id} style={{ marginLeft: i === 0 ? 0 : -8, borderRadius: 999, borderWidth: 2, borderColor: c.surface }}>
            <Avatar uri={p.avatar} name={p.alias} size={26} colorKey={p.color} />
          </View>
        ))}
      </View>
      <T v="small" color="inkSoft" numberOfLines={1} style={{ flexShrink: 1 }}>
        {profiles.map((p) => p.alias).join(', ')}
      </T>
    </View>
  );
}

/** Fila de un alumno en el detalle del usuario: nombre, curso, colegio y estado de su sincronización. */
function StudentRow({ p }: { p: AdminProfile }) {
  const { c } = useTheme();
  const school = p.schoolHost === 'demo' ? 'Demostración' : p.schoolHost;
  const sync =
    p.lastSyncStatus === 'error' ? { label: 'Error al sincronizar', tone: 'red' as const }
    : p.lastSyncStatus === 'running' ? { label: 'Sincronizando', tone: 'blue' as const }
    : p.lastSyncStatus === 'never' ? { label: 'Sin sincronizar', tone: 'neutral' as const }
    : null;
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 12, borderTopWidth: 1, borderTopColor: c.line }}>
      <Avatar uri={p.avatar} name={p.alias} size={36} colorKey={p.color} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <T v="smallStrong" numberOfLines={1}>{p.alias}</T>
        <T v="small" color="inkSoft" numberOfLines={1}>{titleCase(p.studentName) || 'Nombre pendiente'}</T>
        <T v="small" color="inkFaint" numberOfLines={1}>
          {titleCase(p.courseName) || 'Sin curso'} · {school}
        </T>
        {p.lastSyncStatus === 'error' && p.lastSyncError ? (
          <T v="small" style={{ color: c.red }} numberOfLines={2}>{p.lastSyncError}</T>
        ) : null}
      </View>
      {sync ? <Tag label={sync.label} tone={sync.tone} /> : <T v="small" color="inkFaint" tabular>{fmtAgo(p.lastSyncAt)}</T>}
    </View>
  );
}

const ACTIONS: Record<string, string> = {
  'user.role_change': 'Cambió un rol',
  'profile.create': 'Agregó un alumno',
  'profile.delete': 'Quitó un alumno',
  'profile.password_change': 'Actualizó la clave de un alumno',
  'auth.sign_in_first': 'Ingresó por primera vez',
  'user.delete': 'Borró su cuenta',
};

function Users({ meId }: { meId: string }) {
  const { toast } = useFeedback();
  const list = useListState<{ q: string; role: string | null }>({ sort: { key: 'createdAt', order: 'desc' }, filters: { q: '', role: null } });
  const q = useDebounced(list.filters.q);
  const { data, isLoading, isFetching, error, refetch } = useAdminUsers({ ...list.query, q });
  const setRole = useSetRole();
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [role, setRoleValue] = useState<Role>('user');

  const open = (u: AdminUser) => {
    setEditing(u);
    setRoleValue(u.role);
  };
  const save = async () => {
    if (!editing) return;
    try {
      await setRole.mutateAsync({ id: editing.id, role });
      toast(`${editing.firstName || `RUN ${fmtRunBody(editing.username)}`} ahora es ${roleLabel(role).toLowerCase()}.`, 'success');
      setEditing(null);
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const name = (u: AdminUser) => `${u.firstName} ${u.lastName}`.trim() || 'Sin nombre';
  const login = (u: AdminUser) => `${fmtRunBody(u.username)} · ${u.schoolHost}`;
  const columns: Column<AdminUser>[] = [
    { key: 'name', title: 'Usuario', width: 280, minWidth: 160, sortKey: 'firstName', render: (u) => (
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <Avatar uri={u.avatarUrl} name={name(u)} size={32} />
        <T v="smallStrong" numberOfLines={1} style={{ flex: 1 }}>{name(u)}{u.id === meId ? ' (tú)' : ''}</T>
      </View>
    ) },
    { key: 'username', title: 'Usuario del portal', width: 240, sortKey: 'username', render: (u) => <T v="small" color="inkSoft" numberOfLines={1} tabular>{login(u)}</T> },
    { key: 'role', title: 'Rol', width: 150, sortKey: 'role', render: (u) => <Tag label={roleLabel(u.role)} tone={roleTone(u.role)} /> },
    { key: 'profiles', title: 'Alumnos', width: 260, minWidth: 140, render: (u) => <StudentStack profiles={u.profiles ?? []} total={u.profilesCount} /> },
    { key: 'createdAt', title: 'Alta', width: 130, sortKey: 'createdAt', render: (u) => <T v="small" tabular>{fmtDate(u.createdAt)}</T> },
    { key: 'lastSeenAt', title: 'Última visita', width: 190, sortKey: 'lastSeenAt', render: (u) => <T v="small" color="inkSoft" tabular>{fmtInstant(u.lastSeenAt)}</T> },
  ];

  return (
    <View style={{ gap: 16 }}>
      <FilterBar active={list.activeFilters} onReset={list.reset} primary={<Field kind="search" icon={Search} placeholder="Buscar por nombre o usuario" value={list.filters.q} onChangeText={(t) => list.setFilter('q', t)} accessibilityLabel="Buscar usuarios" />}>
        <Select label="Rol" value={list.filters.role ?? ''} onChange={(v) => list.setFilter('role', v || null)} options={[{ value: '', label: 'Todos' }, ...ROLES.map((r) => ({ value: r.value as string, label: r.label }))]} style={{ minWidth: 180 }} />
      </FilterBar>
      {error && !data ? (
        <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
      ) : (
        <DataTable
          columns={columns}
          rows={data?.items ?? []}
          rowKey={(u) => u.id}
          loading={isLoading || isFetching}
          sort={list.sort}
          onSort={list.setSort}
          page={list.page}
          pageSize={list.pageSize}
          total={data?.total ?? 0}
          onPage={list.setPage}
          onPageSize={list.setPageSize}
          onRowPress={open}
          emptyTitle="Ningún usuario coincide"
          emptyMessage="Prueba con otro nombre, correo o rol."
          renderCard={(u) => (
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Avatar uri={u.avatarUrl} name={name(u)} size={40} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <T v="bodyStrong" numberOfLines={1}>{name(u)}</T>
                <T v="small" color="inkSoft" numberOfLines={1} tabular>{login(u)}</T>
                <View style={{ marginTop: 6 }}>
                  <StudentStack profiles={u.profiles ?? []} total={u.profilesCount} />
                </View>
              </View>
              <Tag label={roleLabel(u.role)} tone={roleTone(u.role)} />
            </View>
          )}
        />
      )}
      <Dialog
        visible={!!editing}
        onClose={() => setEditing(null)}
        title={editing ? name(editing) : ''}
        subtitle={editing ? login(editing) : undefined}
        footer={
          <>
            <Button label="Cancelar" variant="secondary" onPress={() => setEditing(null)} />
            <Button label="Guardar rol" onPress={save} loading={setRole.isPending} disabled={!editing || role === editing.role || editing.id === meId} />
          </>
        }>
        <View>
          <T v="h3" style={{ marginBottom: 4 }}>
            {editing ? `${fmtNumber(editing.profilesCount)} ${editing.profilesCount === 1 ? 'alumno' : 'alumnos'}` : ''}
          </T>
          {editing?.profiles?.length ? editing.profiles.map((p) => <StudentRow key={p.id} p={p} />) : <T v="small" color="inkSoft">Este usuario aún no tiene alumnos.</T>}
        </View>
        {editing?.id === meId ? null : <Select label="Rol" value={role} onChange={setRoleValue} options={ROLES} />}
        <T v="small" color="inkSoft">
          {editing?.id === meId ? 'No puedes cambiar tu propio rol: pídeselo a otro administrador.' : 'El cambio se aplica de inmediato y queda en la auditoría.'}
        </T>
      </Dialog>
    </View>
  );
}

function Stats() {
  const { c } = useTheme();
  const { data, error, refetch } = useAdminStats();
  if (error && !data) return <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />;
  if (!data) return null;
  const figures = [
    { label: 'usuarios', value: data.users },
    { label: 'alumnos conectados', value: data.profiles },
    { label: 'notificaciones en 7 días', value: data.notifications7d },
    { label: 'alumnos con error de sincronización', value: data.syncErrors, alert: data.syncErrors > 0 },
  ];
  return (
    <View style={{ gap: 24 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 28 }}>
        {figures.map((f) => (
          <View key={f.label} style={{ minWidth: 130 }}>
            <T v="figure" tabular style={{ color: f.alert ? c.red : c.ink }}>{fmtNumber(f.value)}</T>
            <T v="small" color="inkSoft">{f.label}</T>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 24 }}>
        <Sheet style={{ flexGrow: 2, flexBasis: 360 }}>
          <T v="h3" style={{ marginBottom: 12 }}>Cuentas nuevas por día</T>
          <ColumnChart height={110} summary="Cuentas nuevas por día" data={data.signupsByDay.map((d) => ({ label: d.day.slice(8, 10), value: d.count, tone: 'blue' as const }))} />
        </Sheet>
        <Sheet style={{ flexGrow: 1, flexBasis: 280 }}>
          <Donut centerLabel="usuarios" slices={data.byRole.map((r) => ({ label: roleLabel(r.role), value: r.count, color: r.role === 'admin' ? c.red : r.role === 'viewer' ? c.amber : c.blue }))} />
        </Sheet>
      </View>
    </View>
  );
}

function Audit() {
  const list = useListState<Record<string, never>>({ sort: { key: 'createdAt', order: 'desc' }, filters: {} });
  const { data, isLoading, isFetching, error, refetch } = useAdminAudit(list.query);
  const detail = (a: AuditEntry) => Object.entries(a.detail).map(([k, v]) => `${k}: ${String(v)}`).join(' · ') || '—';
  const columns: Column<AuditEntry>[] = [
    { key: 'createdAt', title: 'Fecha y hora', width: 190, sortKey: 'createdAt', render: (a) => <T v="small" tabular>{fmtInstant(a.createdAt, { seconds: true })}</T> },
    { key: 'action', title: 'Acción', width: 200, render: (a) => <T v="smallStrong">{ACTIONS[a.action] ?? a.action}</T> },
    { key: 'actor', title: 'Quién', width: 240, render: (a) => <T v="small" color="inkSoft" numberOfLines={1}>{a.actorUsername ? fmtRunBody(a.actorUsername) : a.actorId}</T> },
    { key: 'detail', title: 'Detalle', width: 360, minWidth: 140, render: (a) => <T v="small" color="inkSoft" numberOfLines={2}>{detail(a)}</T> },
  ];
  if (error && !data) return <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />;
  return (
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
      emptyTitle="Auditoría vacía"
      emptyMessage="Aquí quedan los cambios de rol y las altas y bajas de alumnos."
      renderCard={(a) => (
        <View style={{ gap: 2 }}>
          <T v="bodyStrong">{ACTIONS[a.action] ?? a.action}</T>
          <T v="small" color="inkSoft" numberOfLines={2}>{detail(a)}</T>
          <T v="label" color="inkFaint" tabular>{fmtInstant(a.createdAt)}</T>
        </View>
      )}
    />
  );
}

export default function AdminScreen() {
  const { data: me, isLoading } = useMe();
  const [tab, setTab] = useState<'usuarios' | 'resumen' | 'auditoria'>('usuarios');
  if (isLoading && !me) return <FullScreenLoader />;
  if (!me || me.user.role !== 'admin') return <Redirect href="/inicio" />;
  return (
    <Screen title="Administración" subtitle="Usuarios, roles y actividad de Betel+." right={<Segmented options={[{ value: 'usuarios', label: 'Usuarios' }, { value: 'resumen', label: 'Resumen' }, { value: 'auditoria', label: 'Auditoría' }]} value={tab} onChange={setTab} />}>
      {tab === 'usuarios' ? <Users meId={me.user.id} /> : tab === 'resumen' ? <Stats /> : <Audit />}
    </Screen>
  );
}
