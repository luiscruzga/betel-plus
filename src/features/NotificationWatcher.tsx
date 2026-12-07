import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';

import { useActiveProfile } from '@/data/ActiveProfile';
import { useUnreadCount } from '@/data/hooks';
import type { AppNotification, Paged } from '@/data/types';
import { api } from '@/lib/api';
import { KEYS, kv } from '@/lib/storage';
import { registerBackgroundSync } from '@/services/background';
import { enablePush, getPushStatus, onNotificationOpened, presentLocal, setBadge } from '@/services/notifications';
import { routeForKind } from '@/shell/nav';
import { useFeedback } from '@/ui';

const isBackground = () => (Platform.OS === 'web' ? typeof document !== 'undefined' && document.visibilityState === 'hidden' : AppState.currentState !== 'active');

/**
 * Vigila las novedades mientras la app está abierta. Si aparece algo nuevo:
 * en primer plano avisa dentro de la app y refresca los datos; con la pestaña o la app en segundo plano
 * lanza una notificación del sistema. También abre la sección correcta al tocar una notificación.
 */
export function NotificationWatcher() {
  const qc = useQueryClient();
  const router = useRouter();
  const { toast } = useFeedback();
  const { setActive } = useActiveProfile();
  const { data: unread } = useUnreadCount();
  const previous = useRef<number | null>(null);

  // Con permiso de notificaciones, renueva el registro del push remoto (el token puede cambiar o faltar si una
  // versión anterior no lo obtuvo) y deja programado el sondeo para cuando la app esté cerrada.
  useEffect(() => {
    void getPushStatus().then(async (status) => {
      if (status !== 'granted' || (await kv.get<boolean>(KEYS.pushOptOut, false))) return;
      await enablePush({ auto: true }).catch(() => {});
      await registerBackgroundSync();
    });
  }, []);

  useEffect(() => {
    if (unread === undefined) return;
    void setBadge(unread);
    const before = previous.current;
    previous.current = unread;
    if (before === null || unread <= before) return;

    (async () => {
      const lastSeen = await kv.get<string>(KEYS.lastNotifiedId, '');
      const page = await api.get<Paged<AppNotification>>('/v1/notifications', { unread: true, pageSize: 5 }).catch(() => null);
      const fresh = (page?.items ?? []).filter((n) => n.createdAt > lastSeen);
      if (!fresh.length) return;
      await kv.set(KEYS.lastNotifiedId, fresh[0].createdAt);
      for (const key of ['summary', 'matrix', 'grades', 'annotations', 'tardies', 'messages', 'events', 'notifications', 'profiles']) qc.invalidateQueries({ queryKey: [key] });
      if (isBackground()) {
        for (const n of fresh.slice(0, 3)) await presentLocal(n).catch(() => {});
      } else {
        toast(fresh.length === 1 ? fresh[0].title : `${fresh.length} novedades. La más reciente: ${fresh[0].title}`, 'info');
      }
    })();
  }, [qc, toast, unread]);

  useEffect(
    () =>
      onNotificationOpened((data) => {
        if (typeof data.profileId === 'string') setActive(data.profileId);
        // Las notificaciones de evento traen su id: se abre el detalle en el calendario.
        if (typeof data.eventId === 'string' && /^[0-9a-f-]{36}$/i.test(data.eventId)) router.push({ pathname: '/calendario', params: { evento: data.eventId } });
        else router.push((routeForKind[String(data.kind ?? data.type)] ?? '/notificaciones') as never);
      }),
    [router, setActive],
  );

  return null;
}
