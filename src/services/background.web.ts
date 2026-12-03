/** En web las novedades con la pestaña cerrada llegan por Web Push (public/sw.js); no hay sondeo en segundo plano. */
export const BACKGROUND_SYNC_TASK = 'betelplus-novedades';
export async function registerBackgroundSync() {
  return false;
}
export async function unregisterBackgroundSync() {}
