import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/auth';
import { api, type Query } from '@/lib/api';

import type { AdminStats, AdminUser, Annotation, AppNotification, AuditEntry, CalendarEvent, Grade, GradeDetail, GradeMatrix, Me, Message, MessageDetail, Paged, Period, Profile, PublicConfig, Role, Settings, Summary, Tardy, User, EventDetail } from './types';

const p = (id: string | null | undefined) => `/v1/profiles/${id}`;

export function usePublicConfig() {
  return useQuery({ queryKey: ['config'], queryFn: () => api.pub.get<PublicConfig>('/v1/config'), staleTime: 3_600_000 });
}

export function useMe() {
  const { isSignedIn, user } = useAuth();
  return useQuery({ queryKey: ['me', user?.id], queryFn: () => api.get<Me>('/v1/me'), enabled: isSignedIn, staleTime: 30_000 });
}

export function useProfiles() {
  const { isSignedIn, user } = useAuth();
  return useQuery({ queryKey: ['profiles', user?.id], queryFn: () => api.get<{ items: Profile[] }>('/v1/profiles').then((r) => r.items), enabled: isSignedIn });
}


/**
 * Conserva los datos anteriores mientras carga la consulta nueva (paginar, filtrar, cambiar de periodo), pero solo
 * si es el mismo alumno: al cambiar de alumno no se muestran sus datos y la pantalla presenta su esqueleto de carga.
 */
const keepSameProfile =
  (profileId: string | null | undefined) =>
  <T,>(prev: T | undefined, prevQuery: { queryKey: readonly unknown[] } | undefined): T | undefined =>
    prevQuery && prevQuery.queryKey[1] === profileId ? prev : undefined;

export function useSummary(profileId: string | null | undefined, year?: number) {
  return useQuery({ queryKey: ['summary', profileId, year ?? null], queryFn: () => api.get<Summary>(`${p(profileId)}/summary`, { year }), enabled: !!profileId, placeholderData: keepSameProfile(profileId) });
}

export function usePeriods(profileId: string | null | undefined, year?: number) {
  return useQuery({ queryKey: ['periods', profileId, year ?? null], queryFn: () => api.get<{ items: Period[] }>(`${p(profileId)}/periods`, { year }).then((r) => r.items), enabled: !!profileId, staleTime: 3_600_000 });
}

export function useGradeMatrix(profileId: string | null | undefined, year: number | undefined, period: string | null) {
  return useQuery({ queryKey: ['matrix', profileId, year ?? null, period], queryFn: () => api.get<GradeMatrix>(`${p(profileId)}/grades/matrix`, { year, period }), enabled: !!profileId && !!period, placeholderData: keepSameProfile(profileId) });
}

function usePaged<T, Extra = object>(name: string, profileId: string | null | undefined, path: string, query: Query) {
  return useQuery({ queryKey: [name, profileId, query], queryFn: () => api.get<Paged<T> & Extra>(`${p(profileId)}${path}`, query), enabled: !!profileId, placeholderData: keepSameProfile(profileId) });
}

export const useGrades = (profileId: string | null | undefined, query: Query) => usePaged<Grade>('grades', profileId, '/grades', query);
export const useAnnotations = (profileId: string | null | undefined, query: Query) => usePaged<Annotation, { summary: { positive: number; negative: number; neutral: number } }>('annotations', profileId, '/annotations', query);
export const useTardies = (profileId: string | null | undefined, query: Query) => usePaged<Tardy, { summary: { total: number; averageMinutesLate: number | null } }>('tardies', profileId, '/tardies', query);
export const useMessages = (profileId: string | null | undefined, query: Query) => usePaged<Message>('messages', profileId, '/messages', query);

export function useGradeDetail(profileId: string | null | undefined, gradeId: string | null) {
  return useQuery({ queryKey: ['gradeDetail', profileId, gradeId], queryFn: () => api.get<GradeDetail>(`${p(profileId)}/grades/${gradeId}/detail`), enabled: !!profileId && !!gradeId, staleTime: 600_000 });
}

export function useMessage(profileId: string | null | undefined, messageId: string | null | undefined) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: ['message', profileId, messageId],
    queryFn: async () => {
      const detail = await api.get<MessageDetail>(`${p(profileId)}/messages/${messageId}`);
      // Abrirla la marca como leída: la lista y los contadores cambian.
      qc.invalidateQueries({ queryKey: ['messages', profileId] });
      qc.invalidateQueries({ queryKey: ['summary', profileId] });
      return detail;
    },
    enabled: !!profileId && !!messageId,
    staleTime: 3_600_000,
  });
}

export function useEvents(profileId: string | null | undefined, kind: 'event' | 'class', from: string, to: string) {
  return useQuery({ queryKey: ['events', profileId, kind, from, to], queryFn: () => api.get<{ items: CalendarEvent[] }>(`${p(profileId)}/events`, { kind, from, to }).then((r) => r.items), enabled: !!profileId, placeholderData: keepSameProfile(profileId) });
}

export function useEventDetail(profileId: string | null | undefined, eventId: string | null | undefined) {
  return useQuery({ queryKey: ['event', profileId, eventId], queryFn: () => api.get<EventDetail>(`${p(profileId)}/events/${eventId}`), enabled: !!profileId && !!eventId });
}

export function useSubjects(profileId: string | null | undefined, year?: number) {
  return useQuery({ queryKey: ['subjects', profileId, year ?? null], queryFn: () => api.get<{ items: { name: string; parentName: string | null }[] }>(`${p(profileId)}/subjects`, { year }).then((r) => r.items), enabled: !!profileId, staleTime: 3_600_000 });
}

// ── Notificaciones ────────────────────────────────────────────────────────────

export function useNotifications(query: Query) {
  const { isSignedIn } = useAuth();
  return useQuery({ queryKey: ['notifications', query], queryFn: () => api.get<Paged<AppNotification>>('/v1/notifications', query), enabled: isSignedIn, placeholderData: keepPreviousData });
}

export function useUnreadCount() {
  const { isSignedIn } = useAuth();
  return useQuery({ queryKey: ['unread'], queryFn: () => api.get<{ count: number }>('/v1/notifications/unread-count').then((r) => r.count), enabled: isSignedIn, refetchInterval: 60_000, staleTime: 20_000 });
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { ids?: string[]; all?: boolean; profileId?: string }) => (input.all ? api.post('/v1/notifications/read-all', { profileId: input.profileId }) : api.post('/v1/notifications/read', { ids: input.ids })),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['unread'] });
    },
  });
}

// ── Perfiles ──────────────────────────────────────────────────────────────────

function invalidateProfileData(qc: ReturnType<typeof useQueryClient>, profileId?: string) {
  for (const key of ['summary', 'matrix', 'grades', 'annotations', 'tardies', 'messages', 'events', 'periods', 'subjects']) {
    qc.invalidateQueries({ queryKey: profileId ? [key, profileId] : [key] });
  }
  qc.invalidateQueries({ queryKey: ['profiles'] });
  qc.invalidateQueries({ queryKey: ['notifications'] });
  qc.invalidateQueries({ queryKey: ['unread'] });
  qc.invalidateQueries({ queryKey: ['me'] });
}

export function useCreateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { alias?: string; schoolHost: string; username: string; password: string; color?: string; avatar?: string | null }) => api.post<Profile>('/v1/profiles', input),
    onSuccess: () => invalidateProfileData(qc),
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...patch }: { id: string; alias?: string; color?: string; avatar?: string | null; password?: string; schoolLat?: number | null; schoolLng?: number | null }) => api.patch<Profile>(`/v1/profiles/${id}`, patch),
    onSuccess: (_, v) => invalidateProfileData(qc, v.id),
  });
}

export function useDeleteProfile() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => api.del<void>(`/v1/profiles/${id}`), onSuccess: () => invalidateProfileData(qc) });
}

export function useReorderProfiles() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (ids: string[]) => api.put<void>('/v1/profiles/order', { ids }), onSuccess: () => qc.invalidateQueries({ queryKey: ['profiles'] }) });
}

export type SyncResult = { profile: Profile; created: { grades: number; annotations: number; tardies: number; messages: number; events: number } };

export function useSyncProfile() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => api.post<SyncResult>(`/v1/profiles/${id}/sync`), onSettled: (_, __, id) => invalidateProfileData(qc, id) });
}

// ── Cuenta y ajustes ──────────────────────────────────────────────────────────

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<Settings>) => api.patch<Settings>('/v1/me/settings', patch),
    onSuccess: (settings) => qc.setQueriesData<Me>({ queryKey: ['me'] }, (old) => (old ? { ...old, settings } : old)),
  });
}

// ── Administración ────────────────────────────────────────────────────────────

export function useAdminUsers(query: Query) {
  return useQuery({ queryKey: ['admin', 'users', query], queryFn: () => api.get<Paged<AdminUser>>('/v1/admin/users', query), placeholderData: keepPreviousData });
}

export function useAdminStats() {
  return useQuery({ queryKey: ['admin', 'stats'], queryFn: () => api.get<AdminStats>('/v1/admin/stats') });
}

export function useAdminAudit(query: Query) {
  return useQuery({ queryKey: ['admin', 'audit', query], queryFn: () => api.get<Paged<AuditEntry>>('/v1/admin/audit', query), placeholderData: keepPreviousData });
}

export function useSetRole() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: ({ id, role }: { id: string; role: Role }) => api.patch<User>(`/v1/admin/users/${id}`, { role }), onSuccess: () => qc.invalidateQueries({ queryKey: ['admin'] }) });
}
