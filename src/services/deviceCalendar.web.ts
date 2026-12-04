import type { DeviceCalendarItem } from '@/data/types';

// En la web no hay calendario del dispositivo: se usa el enlace .ics.
export const deviceCalendarSupported = false;
export const LOCAL_CALENDAR = 'local' as const;

export type DeviceCalendarOption = { value: string; label: string; hint: string; google: boolean; primary: boolean };
export type DeviceCalendarTarget = DeviceCalendarOption | typeof LOCAL_CALENDAR;
export type DeviceCalendarLink = { calendarId: string; calendarLabel: string; ownCalendar: boolean; alias: string; events: Record<string, { id: string; sig: string; start: string }>; syncedAt: string | null };

const unsupported = () => Promise.reject(new Error('El calendario del teléfono solo está disponible en la app de Android.'));

export const getDeviceCalendarLink = async (_profileId: string): Promise<DeviceCalendarLink | null> => null;
export const hasCalendarPermission = async () => false;
export const ensureCalendarPermission = async () => false;
export const listWritableCalendars = async (): Promise<DeviceCalendarOption[]> => [];
export const enableDeviceCalendar = (_p: string, _a: string, _t: DeviceCalendarTarget, _i: DeviceCalendarItem[]): Promise<{ link: DeviceCalendarLink; failed: number }> => unsupported();
export const syncDeviceCalendar = async (_p: string, _i: DeviceCalendarItem[]): Promise<{ link: DeviceCalendarLink; failed: number } | null> => null;
export const disableDeviceCalendar = async (_p: string) => {};
export const syncAllDeviceCalendars = async (_f: (profileId: string) => Promise<DeviceCalendarItem[]>, _m = 0) => {};
