import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';

import type { AppNotification, DeviceCalendarItem, Paged } from '@/data/types';
import { config } from '@/lib/config';
import { KEYS, kv, secret } from '@/lib/storage';

import { refreshWidget } from '@/widget/register';

import { syncAllDeviceCalendars } from './deviceCalendar';
import { presentLocal } from './notifications';

export const BACKGROUND_SYNC_TASK = 'betelplus-novedades';

/** Token de sesión sin árbol de React: el sondeo corre con la app cerrada. */
const backgroundToken = () => secret.get(KEYS.sessionToken);

/**
 * Sondeo en segundo plano (WorkManager en Android, ~cada 15 minutos como mínimo, cuando el sistema lo permite).
 * Pregunta a la API por las notificaciones sin leer y muestra las que aún no se han avisado en este teléfono.
 * Es el respaldo para instalaciones sin Firebase; con push remoto, la API ya entrega el aviso al instante.
 */
TaskManager.defineTask(BACKGROUND_SYNC_TASK, async () => {
  try {
    await refreshWidget();
    const token = await backgroundToken();
    if (!token) return BackgroundTask.BackgroundTaskResult.Success;
    // Calendario del teléfono: como mucho cada 6 horas con la app cerrada.
    await syncAllDeviceCalendars(async (profileId) => {
      const res = await fetch(`${config.apiUrl}/v1/profiles/${profileId}/calendar-items`, { headers: { Accept: 'application/json', Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error(String(res.status));
      return ((await res.json()) as { items: DeviceCalendarItem[] }).items;
    }, 6 * 3600_000).catch(() => {});
    if (await kv.get<string | null>(KEYS.pushToken, null)) return BackgroundTask.BackgroundTaskResult.Success;
    const res = await fetch(`${config.apiUrl}/v1/notifications?unread=true&pageSize=5`, { headers: { Accept: 'application/json', Authorization: `Bearer ${token}` } });
    if (!res.ok) return BackgroundTask.BackgroundTaskResult.Failed;
    const page = (await res.json()) as Paged<AppNotification>;
    const lastSeen = await kv.get<string>(KEYS.lastNotifiedId, '');
    const fresh = page.items.filter((n) => n.createdAt > lastSeen);
    if (fresh.length) {
      await kv.set(KEYS.lastNotifiedId, fresh[0].createdAt);
      for (const n of fresh.slice(0, 3)) await presentLocal(n);
    }
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function registerBackgroundSync() {
  try {
    const status = await BackgroundTask.getStatusAsync();
    if (status !== BackgroundTask.BackgroundTaskStatus.Available) return false;
    if (!(await TaskManager.isTaskRegisteredAsync(BACKGROUND_SYNC_TASK))) await BackgroundTask.registerTaskAsync(BACKGROUND_SYNC_TASK, { minimumInterval: 15 });
    return true;
  } catch {
    return false;
  }
}

export async function unregisterBackgroundSync() {
  try {
    if (await TaskManager.isTaskRegisteredAsync(BACKGROUND_SYNC_TASK)) await BackgroundTask.unregisterTaskAsync(BACKGROUND_SYNC_TASK);
  } catch {}
}
