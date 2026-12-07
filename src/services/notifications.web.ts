import type { AppNotification, PublicConfig } from '@/data/types';
import { api } from '@/lib/api';
import { KEYS, kv } from '@/lib/storage';

export type PushStatus = 'granted' | 'denied' | 'undetermined' | 'unsupported' | 'off';

export const CHANNEL_ID = 'novedades';

const supported = () => typeof window !== 'undefined' && 'Notification' in window;

export async function getPushStatus(): Promise<PushStatus> {
  if (!supported()) return 'unsupported';
  return Notification.permission === 'granted' ? 'granted' : Notification.permission === 'denied' ? 'denied' : 'undetermined';
}

/** Estado para mostrar en Ajustes: con permiso del navegador pero apagadas por el usuario cuenta como 'off'. */
export async function getPushSetting(): Promise<PushStatus> {
  const status = await getPushStatus();
  return status === 'granted' && (await kv.get<boolean>(KEYS.pushOptOut, false)) ? 'off' : status;
}

/**
 * En el navegador el permiso solo se puede pedir tras un toque del usuario (si no, el navegador lo bloquea o lo
 * silencia), así que al abrir solo se renueva la suscripción cuando ya hay permiso.
 */
export async function askPushOnLaunch(): Promise<PushStatus> {
  if (await kv.get<boolean>(KEYS.pushOptOut, false)) return 'off';
  const status = await getPushStatus();
  return status === 'granted' ? (await enablePush({ auto: true })).status : status;
}

export const PUSH_SETTINGS_STEPS = [
  'Toca el ícono a la izquierda de la dirección del sitio (candado o ajustes).',
  'Entra a «Permisos» o «Configuración del sitio».',
  'En «Notificaciones», elige «Permitir».',
  'Recarga la página: verás «Activadas en este dispositivo».',
];
export const PUSH_SETTINGS_FALLBACK = 'El navegador no deja abrir esta pantalla desde la página; los nombres cambian un poco entre navegadores.';
export const canOpenPushSettings = false;

export async function openPushSettings() {}

function urlBase64ToUint8Array(base64: string) {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(padded);
  return Uint8Array.from([...raw].map((ch) => ch.charCodeAt(0)));
}

async function registration() {
  if (!('serviceWorker' in navigator)) return null;
  try {
    return await navigator.serviceWorker.register('/sw.js');
  } catch {
    return null;
  }
}

/** Permiso del navegador + suscripción Web Push si la API publica una clave VAPID. */
export async function enablePush(opts: { auto?: boolean } = {}): Promise<{ status: PushStatus; remote: boolean }> {
  if (opts.auto && (await kv.get<boolean>(KEYS.pushOptOut, false))) return { status: await getPushStatus(), remote: false };
  await kv.remove(KEYS.pushOptOut);
  if (!supported()) return { status: 'unsupported', remote: false };
  const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (permission !== 'granted') return { status: permission === 'denied' ? 'denied' : 'undetermined', remote: false };

  let remote = false;
  try {
    const reg = await registration();
    const { webPushPublicKey } = await api.pub.get<PublicConfig>('/v1/config');
    if (reg && webPushPublicKey && 'PushManager' in window) {
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(webPushPublicKey) }));
      const json = sub.toJSON();
      await api.post('/v1/push/subscriptions', { channel: 'webpush', token: sub.endpoint, keys: json.keys, deviceName: navigator.userAgent.slice(0, 80) });
      await kv.set(KEYS.pushToken, sub.endpoint);
      remote = true;
    }
  } catch {
    // Sin VAPID o sin service worker: quedan las notificaciones locales mientras la pestaña esté abierta.
  }
  return { status: 'granted', remote };
}

export async function disablePush() {
  await kv.set(KEYS.pushOptOut, true);
  const token = await kv.get<string | null>(KEYS.pushToken, null);
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    await (await reg?.pushManager.getSubscription())?.unsubscribe();
  } catch {}
  if (token) {
    await api.del('/v1/push/subscriptions', { token }).catch(() => {});
    await kv.remove(KEYS.pushToken);
  }
}

export async function presentLocal(n: Pick<AppNotification, 'id' | 'title' | 'body' | 'kind' | 'profileId' | 'payload'>) {
  if (!supported() || Notification.permission !== 'granted') return;
  const options: NotificationOptions = { body: n.body, tag: n.id, icon: '/icon-192.png', badge: '/badge-72.png', data: { id: n.id, kind: n.kind, profileId: n.profileId } };
  const reg = await navigator.serviceWorker?.getRegistration().catch(() => undefined);
  if (reg) await reg.showNotification(n.title, options);
  else new Notification(n.title, options);
}

export function onNotificationOpened(handler: (data: Record<string, unknown>) => void) {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return () => {};
  const listener = (event: MessageEvent) => {
    if (event.data?.type === 'betelplus:notification-click') handler(event.data.data ?? {});
  };
  navigator.serviceWorker.addEventListener('message', listener);
  return () => navigator.serviceWorker.removeEventListener('message', listener);
}

export async function setBadge(count: number) {
  try {
    const nav = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
    if (count > 0) await nav.setAppBadge?.(count);
    else await nav.clearAppBadge?.();
  } catch {}
}
