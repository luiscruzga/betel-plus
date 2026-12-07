import * as Application from 'expo-application';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';

import type { AppNotification } from '@/data/types';
import { api } from '@/lib/api';
import { KEYS, kv } from '@/lib/storage';

export type PushStatus = 'granted' | 'denied' | 'undetermined' | 'unsupported' | 'off';

export const CHANNEL_ID = 'novedades';

// Con la app abierta la novedad se muestra como aviso dentro de la app (ver useNotificationWatcher), no como banner del sistema.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: true }),
});

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Novedades del colegio',
    description: 'Notas, anotaciones, atrasos, comunicaciones y eventos nuevos',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 180, 120, 180],
    lightColor: '#1F3FBF',
  });
}

export async function getPushStatus(): Promise<PushStatus> {
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted' ? 'granted' : status === 'denied' ? 'denied' : 'undetermined';
}

/**
 * Estado para mostrar en Ajustes: con permiso del sistema pero apagadas por el usuario cuenta como 'off'; un rechazo
 * que todavía se puede volver a preguntar cuenta como 'undetermined'. 'denied' queda solo para el bloqueo definitivo,
 * que únicamente se deshace desde los ajustes del sistema.
 */
export async function getPushSetting(): Promise<PushStatus> {
  const { status, canAskAgain } = await Notifications.getPermissionsAsync();
  if (status === 'granted') return (await kv.get<boolean>(KEYS.pushOptOut, false)) ? 'off' : 'granted';
  return status === 'denied' && !canAskAgain ? 'denied' : 'undetermined';
}

/**
 * Al abrir la app (recién instalada o actualizada) pide el permiso de notificaciones una vez por versión, salvo que
 * el usuario las haya apagado en Ajustes o el sistema ya no deje preguntar. Con permiso, registra el push remoto.
 */
export async function askPushOnLaunch(): Promise<PushStatus> {
  if (await kv.get<boolean>(KEYS.pushOptOut, false)) return 'off';
  const { status, canAskAgain } = await Notifications.getPermissionsAsync();
  if (status === 'granted') return (await enablePush({ auto: true })).status;
  const version = Application.nativeApplicationVersion ?? 'dev';
  if (!canAskAgain || (await kv.get<string | null>(KEYS.pushAskedVersion, null)) === version) return status === 'denied' ? 'denied' : 'undetermined';
  await kv.set(KEYS.pushAskedVersion, version);
  return (await enablePush({ auto: true })).status;
}

/** Pasos para activarlas a mano cuando el sistema las bloqueó. */
export const PUSH_SETTINGS_STEPS = [
  'Toca «Abrir ajustes de notificaciones».',
  'Activa «Mostrar notificaciones» (en algunos teléfonos dice «Permitir notificaciones»).',
  'Revisa que «Novedades del colegio» también esté activado.',
  'Vuelve a Betel+: verás «Activadas en este dispositivo».',
];
export const PUSH_SETTINGS_FALLBACK = 'Si el botón no abre la pantalla correcta, entra a Ajustes del teléfono › Apps › Betel+ › Notificaciones.';
export const canOpenPushSettings = true;

/** Abre directo los ajustes de notificaciones de Betel+ (o los de la app si el teléfono no admite esa pantalla). */
export async function openPushSettings() {
  try {
    await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.APP_NOTIFICATION_SETTINGS, {
      extra: { 'android.provider.extra.APP_PACKAGE': Application.applicationId },
    });
  } catch {
    await Linking.openSettings();
  }
}

/**
 * Pide permiso y registra el dispositivo en la API. El token de Expo necesita Firebase configurado
 * (google-services.json); si no lo está, quedan las notificaciones locales del sondeo en segundo plano.
 */
export async function enablePush(opts: { auto?: boolean } = {}): Promise<{ status: PushStatus; remote: boolean }> {
  if (opts.auto && (await kv.get<boolean>(KEYS.pushOptOut, false))) return { status: await getPushStatus(), remote: false };
  await kv.remove(KEYS.pushOptOut);
  await ensureChannel();
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return { status: status === 'denied' ? 'denied' : 'undetermined', remote: false };

  let remote = false;
  if (Device.isDevice) {
    try {
      const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
      const token = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data;
      await api.post('/v1/push/subscriptions', { channel: 'expo', token, deviceName: Device.deviceName ?? Device.modelName ?? 'Android' });
      await kv.set(KEYS.pushToken, token);
      remote = true;
    } catch {
      // Sin Firebase o sin projectId de EAS: se sigue con notificaciones locales.
    }
  }
  return { status: 'granted', remote };
}

export async function disablePush() {
  await kv.set(KEYS.pushOptOut, true);
  const token = await kv.get<string | null>(KEYS.pushToken, null);
  if (token) {
    await api.del('/v1/push/subscriptions', { token }).catch(() => {});
    await kv.remove(KEYS.pushToken);
  }
}

/** Notificación del sistema generada en el dispositivo. */
export async function presentLocal(n: Pick<AppNotification, 'id' | 'title' | 'body' | 'kind' | 'profileId' | 'payload'>) {
  await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    identifier: n.id,
    content: { title: n.title, body: n.body, data: { id: n.id, kind: n.kind, profileId: n.profileId, ...n.payload }, color: '#1F3FBF' },
    trigger: Platform.OS === 'android' ? { channelId: CHANNEL_ID } : null,
  });
}

/** Al tocar una notificación se abre la sección correspondiente. Devuelve la función para desuscribirse. */
export function onNotificationOpened(handler: (data: Record<string, unknown>) => void) {
  const sub = Notifications.addNotificationResponseReceivedListener((response) => handler((response.notification.request.content.data ?? {}) as Record<string, unknown>));
  return () => sub.remove();
}

export async function setBadge(count: number) {
  try {
    await Notifications.setBadgeCountAsync(count);
  } catch {}
}
