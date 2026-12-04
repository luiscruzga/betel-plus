import * as Calendar from 'expo-calendar';

import type { DeviceCalendarItem } from '@/data/types';
import { isoDate } from '@/lib/format';
import { KEYS, kv } from '@/lib/storage';

/**
 * Copia las pruebas, eventos y pendientes de un alumno a un calendario del teléfono (por ejemplo, el de la cuenta
 * Google: Android lo sube solo a Google Calendar). Se guarda qué evento del teléfono corresponde a cada elemento
 * para actualizarlo o quitarlo después; nunca se toca un evento que no haya creado Betel+.
 */
export const deviceCalendarSupported = true;

/** Valor del selector para crear un calendario propio en el teléfono. */
export const LOCAL_CALENDAR = 'local' as const;

export type DeviceCalendarOption = { value: string; label: string; hint: string; google: boolean; primary: boolean };
export type DeviceCalendarTarget = DeviceCalendarOption | typeof LOCAL_CALENDAR;
type Linked = { id: string; sig: string; start: string };
export type DeviceCalendarLink = { calendarId: string; calendarLabel: string; ownCalendar: boolean; alias: string; events: Record<string, Linked>; syncedAt: string | null };

const PAST_DAYS = 90;
const WRITABLE = new Set<string>([Calendar.CalendarAccessLevel.OWNER, Calendar.CalendarAccessLevel.EDITOR, Calendar.CalendarAccessLevel.CONTRIBUTOR, Calendar.CalendarAccessLevel.ROOT]);
const linkKey = (profileId: string) => `${KEYS.deviceCalendar}.${profileId}`;
const indexKey = `${KEYS.deviceCalendar}.profiles`;

export async function getDeviceCalendarLink(profileId: string) {
  return kv.get<DeviceCalendarLink | null>(linkKey(profileId), null);
}

async function saveLink(profileId: string, link: DeviceCalendarLink | null) {
  const ids = await kv.get<string[]>(indexKey, []);
  if (link) {
    await kv.set(linkKey(profileId), link);
    if (!ids.includes(profileId)) await kv.set(indexKey, [...ids, profileId]);
  } else {
    await kv.remove(linkKey(profileId));
    await kv.set(
      indexKey,
      ids.filter((id) => id !== profileId),
    );
  }
}

export async function hasCalendarPermission() {
  return (await Calendar.getCalendarPermissions()).granted;
}

/** Pide permiso si hace falta. false si el usuario lo negó. */
export async function ensureCalendarPermission() {
  const now = await Calendar.getCalendarPermissions();
  if (now.granted) return true;
  if (!now.canAskAgain) return false;
  return (await Calendar.requestCalendarPermissions()).granted;
}

/** Calendarios donde se puede escribir; primero los principales de Google. */
export async function listWritableCalendars(): Promise<DeviceCalendarOption[]> {
  const all = await Calendar.getCalendars();
  return all
    .filter((cal) => cal.allowsModifications && (!cal.accessLevel || WRITABLE.has(cal.accessLevel)))
    .map((cal) => {
      const google = cal.source?.type === 'com.google';
      const account = cal.source?.name || cal.ownerAccount || '';
      return { value: cal.id, label: cal.title || account || 'Calendario', hint: google ? `Google · ${account}` : account || 'En este teléfono', google, primary: !!cal.isPrimary };
    })
    .sort((a, b) => Number(b.google) - Number(a.google) || Number(b.primary) - Number(a.primary) || a.label.localeCompare(b.label));
}

const signature = (it: DeviceCalendarItem) => JSON.stringify([it.title, it.description, it.allDay, it.start, it.end]);

function details(it: DeviceCalendarItem, alias: string) {
  const notes = [it.description && it.description !== it.title ? it.description : '', `Agregado por Betel+ · ${alias}`].filter(Boolean).join('\n\n');
  // Android pide los eventos de día completo a medianoche UTC y con zona UTC.
  if (it.allDay) return { title: `${it.title} · ${alias}`, notes, allDay: true, startDate: new Date(`${it.start}T00:00:00Z`), endDate: new Date(`${it.end}T00:00:00Z`), timeZone: 'UTC', alarms: [] };
  return { title: `${it.title} · ${alias}`, notes, allDay: false, startDate: new Date(it.start), endDate: new Date(it.end), timeZone: 'America/Santiago', alarms: [] };
}

async function deleteEvent(id: string) {
  try {
    await (await Calendar.ExpoCalendarEvent.get(id)).delete();
  } catch {
    // El usuario ya lo borró a mano.
  }
}

// Una sincronización a la vez: dos seguidas (al abrir la app y al activar) duplicarían eventos.
let queue: Promise<unknown> = Promise.resolve();
const serial = <T>(fn: () => Promise<T>): Promise<T> => {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
};

async function syncLinked(profileId: string, link: DeviceCalendarLink, items: DeviceCalendarItem[]) {
  const calendar = await Calendar.ExpoCalendar.get(link.calendarId);
  const events: Record<string, Linked> = {};
  let failed = 0;
  for (const it of items) {
    const sig = signature(it);
    const prev = link.events[it.uid];
    try {
      if (prev && prev.sig === sig) {
        // Sin cambios. Si el usuario lo borró a mano, se respeta y no se vuelve a crear.
        events[it.uid] = prev;
        continue;
      }
      if (prev) {
        try {
          await (await Calendar.ExpoCalendarEvent.get(prev.id)).update(details(it, link.alias));
          events[it.uid] = { id: prev.id, sig, start: it.start };
          continue;
        } catch {
          // Ya no existe en el teléfono: se crea de nuevo con los datos nuevos.
        }
      }
      const created = await calendar.createEvent(details(it, link.alias));
      events[it.uid] = { id: created.id, sig, start: it.start };
    } catch {
      failed++;
      if (prev) events[it.uid] = prev;
    }
  }
  // Lo que ya no viene (prueba cancelada, pendiente resuelto) se quita; lo que solo salió de la ventana de
  // 90 días se deja en el calendario como historia.
  const since = isoDate(new Date(Date.now() - PAST_DAYS * 86400_000));
  for (const [uid, prev] of Object.entries(link.events)) {
    if (events[uid]) continue;
    if (prev.start.slice(0, 10) >= since) await deleteEvent(prev.id);
  }
  const next = { ...link, events, syncedAt: new Date().toISOString() };
  await saveLink(profileId, next);
  return { link: next, failed };
}

/** Elige el calendario y copia los elementos por primera vez. */
export function enableDeviceCalendar(profileId: string, alias: string, target: DeviceCalendarTarget, items: DeviceCalendarItem[]) {
  return serial(async () => {
    const old = await getDeviceCalendarLink(profileId);
    if (old) await removeLinked(old);
    let calendarId: string;
    let calendarLabel: string;
    const ownCalendar = target === LOCAL_CALENDAR;
    if (target === LOCAL_CALENDAR) {
      calendarLabel = `Betel+ · ${alias}`;
      const created = await Calendar.createCalendar({
        title: calendarLabel,
        name: `betelplus-${profileId}`,
        color: '#1F3FBF',
        entityType: Calendar.EntityTypes.EVENT,
        source: { isLocalAccount: true, name: 'Betel+', type: 'LOCAL' },
        ownerAccount: 'Betel+',
        accessLevel: Calendar.CalendarAccessLevel.OWNER,
      });
      calendarId = created.id;
    } else {
      calendarId = target.value;
      calendarLabel = target.label;
    }
    return syncLinked(profileId, { calendarId, calendarLabel, ownCalendar, alias, events: {}, syncedAt: null }, items);
  });
}

export function syncDeviceCalendar(profileId: string, items: DeviceCalendarItem[]) {
  return serial(async () => {
    const link = await getDeviceCalendarLink(profileId);
    if (!link) return null;
    return syncLinked(profileId, link, items);
  });
}

async function removeLinked(link: DeviceCalendarLink) {
  if (link.ownCalendar) {
    try {
      await (await Calendar.ExpoCalendar.get(link.calendarId)).delete();
      return;
    } catch {}
  }
  for (const prev of Object.values(link.events)) await deleteEvent(prev.id);
}

/** Quita del teléfono todo lo que agregó Betel+ para este alumno. */
export function disableDeviceCalendar(profileId: string) {
  return serial(async () => {
    const link = await getDeviceCalendarLink(profileId);
    if (link && (await hasCalendarPermission())) await removeLinked(link);
    await saveLink(profileId, null);
  });
}

/**
 * Pone al día los calendarios de todos los alumnos activados. `minAgeMs` evita repetirlo en cada apertura.
 * Sin permiso (lo quitaron en Ajustes) no hace nada.
 */
export async function syncAllDeviceCalendars(fetchItems: (profileId: string) => Promise<DeviceCalendarItem[]>, minAgeMs = 0) {
  const ids = await kv.get<string[]>(indexKey, []);
  if (!ids.length || !(await hasCalendarPermission().catch(() => false))) return;
  for (const id of ids) {
    const link = await getDeviceCalendarLink(id);
    if (!link) continue;
    if (link.syncedAt && Date.now() - Date.parse(link.syncedAt) < minAgeMs) continue;
    try {
      await syncDeviceCalendar(id, await fetchItems(id));
    } catch {
      // Sin red o alumno borrado: se reintenta en la próxima apertura.
    }
  }
}
