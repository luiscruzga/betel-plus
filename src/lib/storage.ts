import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** Preferencias no sensibles. */
export const kv = {
  async get<T>(key: string, fallback: T): Promise<T> {
    try {
      const raw = await AsyncStorage.getItem(key);
      return raw === null ? fallback : (JSON.parse(raw) as T);
    } catch {
      return fallback;
    }
  },
  async set(key: string, value: unknown) {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Sin espacio o modo privado: la preferencia simplemente no persiste.
    }
  },
  async remove(key: string) {
    try {
      await AsyncStorage.removeItem(key);
    } catch {}
  },
};

/** Tokens de sesión: Keystore en Android, localStorage en web. */
export const secret = {
  async get(key: string): Promise<string | null> {
    try {
      if (Platform.OS === 'web') return globalThis.localStorage?.getItem(key) ?? null;
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async set(key: string, value: string) {
    try {
      if (Platform.OS === 'web') globalThis.localStorage?.setItem(key, value);
      else await SecureStore.setItemAsync(key, value);
    } catch {}
  },
  async remove(key: string) {
    try {
      if (Platform.OS === 'web') globalThis.localStorage?.removeItem(key);
      else await SecureStore.deleteItemAsync(key);
    } catch {}
  },
};

export const KEYS = {
  // v2: descarta el tema oscuro que quedó guardado en navegadores de prueba; el predeterminado es Cuaderno.
  theme: 'betelplus.theme.v2',
  activeProfile: 'betelplus.activeProfile',
  sidebarCollapsed: 'betelplus.sidebarCollapsed',
  sessionToken: 'betelplus.sessionToken',
  sessionUser: 'betelplus.sessionUser',
  autoUpdate: 'betelplus.autoUpdate',
  lastUpdateCheck: 'betelplus.lastUpdateCheck',
  lastNotifiedId: 'betelplus.lastNotifiedAt',
  queryCache: 'betelplus.queryCache.v1',
  pushToken: 'betelplus.pushToken',
  /** El usuario apagó las notificaciones en Ajustes: no se renuevan solas al abrir la app. */
  pushOptOut: 'betelplus.pushOptOut',
  /** Versión de la app en la que ya se pidió el permiso de notificaciones al abrir (se pide una vez por versión). */
  pushAskedVersion: 'betelplus.pushAskedVersion',
  /** Prefijo: un registro por alumno con el calendario del teléfono elegido y los eventos copiados. */
  deviceCalendar: 'betelplus.deviceCalendar',
} as const;
