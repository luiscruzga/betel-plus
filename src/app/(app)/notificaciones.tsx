import { useRouter } from 'expo-router';
import { AlarmClock, Bell, CalendarCheck, CalendarDays, CheckCheck, ClipboardList, Mail, NotebookPen, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useActiveProfile } from '@/data/ActiveProfile';
import { useMarkRead, useNotifications } from '@/data/hooks';
import type { AppNotification, NotificationKind } from '@/data/types';
import { errorMessage } from '@/lib/api';
import { fmtAgo, fmtInstant, fmtNumber } from '@/lib/format';
import { routeForKind } from '@/shell/nav';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { Button, EmptyState, ErrorState, IconButton, Screen, Segmented, Select, SkeletonRows, T, Tag, useFeedback } from '@/ui';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';

const KIND: Record<NotificationKind, { label: string; icon: LucideIcon }> = {
  grade: { label: 'Notas', icon: NotebookPen },
  annotation: { label: 'Hoja de vida', icon: ClipboardList },
  tardy: { label: 'Atrasos', icon: AlarmClock },
  message: { label: 'Comunicaciones', icon: Mail },
  event: { label: 'Calendario', icon: CalendarDays },
  digest: { label: 'Resúmenes', icon: CalendarCheck },
  system: { label: 'Sistema', icon: Bell },
};

export default function NotificationsScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const { toast } = useFeedback();
  const { profiles, setActive } = useActiveProfile();
  const [scope, setScope] = useState<'unread' | 'all'>('unread');
  const [kind, setKind] = useState<string>('');
  const [profileId, setProfileId] = useState<string>('');
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const { data, isLoading, error, refetch, isRefetching } = useNotifications({ page, pageSize, unread: scope === 'unread' || undefined, kind: kind || undefined, profileId: profileId || undefined });
  const mark = useMarkRead();

  const open = (n: AppNotification) => {
    if (!n.readAt) mark.mutate({ ids: [n.id] });
    if (n.profileId) setActive(n.profileId);
    const messageId = typeof n.payload.messageId === 'string' ? n.payload.messageId : null;
    const eventId = typeof n.payload.eventId === 'string' ? n.payload.eventId : null;
    if (n.kind === 'message' && messageId) router.push({ pathname: '/comunicaciones/[id]', params: { id: messageId } });
    else if (n.kind === 'event' && eventId) router.push({ pathname: '/calendario', params: { evento: eventId } });
    else router.push((routeForKind[n.kind] ?? '/inicio') as never);
  };

  const markAll = async () => {
    try {
      await mark.mutateAsync({ all: true, profileId: profileId || undefined });
      toast('Todo marcado como leído.', 'success');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const totalPages = data?.totalPages ?? 1;

  return (
    <Screen
      title="Notificaciones"
      subtitle="Lo que cambió en el portal desde la última vez."
      maxWidth={820}
      onRefresh={() => void refetch()}
      refreshing={isRefetching}
      right={<Button label="Marcar todo como leído" icon={CheckCheck} variant="secondary" size="sm" onPress={markAll} loading={mark.isPending} disabled={!data?.items.some((n) => !n.readAt)} />}>
      <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <Segmented options={[{ value: 'unread', label: 'Sin leer' }, { value: 'all', label: 'Todas' }]} value={scope} onChange={(v) => { setScope(v); setPage(1); }} />
        <Select compact title="Tipo" value={kind} onChange={(v) => { setKind(v); setPage(1); }} options={[{ value: '', label: 'Todos los tipos' }, ...Object.entries(KIND).map(([value, k]) => ({ value, label: k.label }))]} style={{ width: 190 }} />
        {profiles.length > 1 ? <Select compact title="Alumno" value={profileId} onChange={(v) => { setProfileId(v); setPage(1); }} options={[{ value: '', label: 'Todos los alumnos' }, ...profiles.map((p) => ({ value: p.id, label: p.alias }))]} style={{ width: 190 }} /> : null}
      </View>

      {isLoading && !data ? (
        <SkeletonRows rows={6} />
      ) : error && !data ? (
        <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
      ) : !data?.items.length ? (
        <EmptyState icon={Bell} title={scope === 'unread' ? 'Estás al día' : 'Sin notificaciones'} message={scope === 'unread' ? 'No hay novedades sin leer. Cuando aparezca una nota, anotación, atraso, comunicación o evento, lo verás aquí.' : 'Aún no se ha generado ninguna notificación con estos filtros.'} action={scope === 'unread' ? { label: 'Ver todas', variant: 'secondary', onPress: () => setScope('all') } : undefined} />
      ) : (
        <View>
          {data.items.map((n, i) => {
            const k = KIND[n.kind] ?? KIND.system;
            const Icon = k.icon;
            return (
              <Animated.View key={n.id} entering={FadeInDown.delay(Math.min(i, 10) * 30).duration(260)}>
                <Pressable onPress={() => open(n)} accessibilityRole="button" accessibilityLabel={`${n.readAt ? '' : 'Sin leer. '}${n.title}. ${n.body}`} style={(s) => [{ flexDirection: 'row', gap: 14, paddingVertical: 14, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: c.line, borderRadius: radius.sm }, (s.pressed || (s as { hovered?: boolean }).hovered) && { backgroundColor: c.sunken }]}>
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: n.readAt ? c.sunken : c.mark, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={18} color={n.readAt ? c.inkFaint : c.markInk} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                    <T v={n.readAt ? 'body' : 'bodyStrong'}>{n.title}</T>
                    {n.body ? (
                      <T v="small" color="inkSoft" numberOfLines={3}>
                        {n.body}
                      </T>
                    ) : null}
                    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 2 }}>
                      {n.profileAlias ? <Tag label={n.profileAlias} tone="blue" /> : null}
                      <T v="label" color="inkFaint" tabular accessibilityLabel={fmtInstant(n.createdAt)}>
                        {fmtAgo(n.createdAt)} · {fmtInstant(n.createdAt)}
                      </T>
                    </View>
                  </View>
                </Pressable>
              </Animated.View>
            );
          })}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12 }}>
            <T v="small" color="inkSoft" tabular>
              {fmtNumber(data.total)} {data.total === 1 ? 'notificación' : 'notificaciones'}
            </T>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <IconButton icon={ChevronLeft} label="Página anterior" size={36} onPress={() => page > 1 && setPage(page - 1)} color={page > 1 ? c.ink : c.line} />
              <T v="smallStrong" tabular>
                {page} / {totalPages}
              </T>
              <IconButton icon={ChevronRight} label="Página siguiente" size={36} onPress={() => page < totalPages && setPage(page + 1)} color={page < totalPages ? c.ink : c.line} />
            </View>
          </View>
        </View>
      )}
    </Screen>
  );
}
