import type { WidgetData } from '@/data/types';
import { config } from '@/lib/config';
import { KEYS, kv, secret } from '@/lib/storage';

const CACHE = 'betelplus.widget.v1';

/**
 * Datos del widget. Corre sin árbol de React (tarea en segundo plano del widget): lee el token guardado, pide
 * /v1/me/widget y guarda la última respuesta para mostrarla sin conexión.
 */
export async function loadWidgetData(): Promise<{ data: WidgetData | null; signedIn: boolean }> {
  const token = await secret.get(KEYS.sessionToken);
  if (!token) return { data: null, signedIn: false };
  try {
    const res = await fetch(`${config.apiUrl}/v1/me/widget`, { headers: { Accept: 'application/json', Authorization: `Bearer ${token}` } });
    if (res.status === 401) return { data: null, signedIn: false };
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as WidgetData;
    await kv.set(CACHE, data);
    return { data, signedIn: true };
  } catch {
    return { data: await kv.get<WidgetData | null>(CACHE, null), signedIn: true };
  }
}
