import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { Linking, Platform } from 'react-native';

import { config } from '@/lib/config';
import { KEYS, kv } from '@/lib/storage';

export type UpdateInfo = { currentVersion: string; latestVersion: string; hasUpdate: boolean; apkUrl?: string; pageUrl?: string; notes?: string; publishedAt?: string; /** APK ya descargada y lista para instalar. */ localUri?: string };

const CHECK_INTERVAL_MS = 60 * 60 * 1000; // GitHub permite 60 consultas anónimas por hora
const MIN_APK_BYTES = 1024 * 1024;

export function isNewer(remote: string, current: string) {
  const parts = (v: string) => v.replace(/^v/i, '').split('-')[0].split('.').map((n) => parseInt(n, 10) || 0);
  const r = parts(remote);
  const c = parts(current);
  for (let i = 0; i < Math.max(r.length, c.length); i++) {
    if ((r[i] ?? 0) !== (c[i] ?? 0)) return (r[i] ?? 0) > (c[i] ?? 0);
  }
  return false;
}

export const autoUpdate = {
  get: () => kv.get<boolean>(KEYS.autoUpdate, true),
  set: (enabled: boolean) => kv.set(KEYS.autoUpdate, enabled),
};

/**
 * Consulta el último release del repositorio de GitHub (EXPO_PUBLIC_GITHUB_REPO) y lo compara con la versión instalada.
 * Sin `force` respeta un intervalo de una hora entre consultas.
 */
export async function checkForUpdate(force = false): Promise<UpdateInfo> {
  const currentVersion = config.appVersion;
  const none: UpdateInfo = { currentVersion, latestVersion: currentVersion, hasUpdate: false };
  if (!force) {
    const last = await kv.get<number>(KEYS.lastUpdateCheck, 0);
    if (Date.now() - last < CHECK_INTERVAL_MS) return none;
  }
  try {
    const res = await fetch(`https://api.github.com/repos/${config.githubRepo}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
    await kv.set(KEYS.lastUpdateCheck, Date.now());
    if (!res.ok) return none;
    const release = await res.json();
    const latestVersion = String(release.tag_name ?? '').replace(/^v/i, '') || currentVersion;
    const apk = Array.isArray(release.assets) ? release.assets.find((a: { name?: string }) => a.name?.toLowerCase().endsWith('.apk')) : null;
    return {
      currentVersion,
      latestVersion,
      hasUpdate: isNewer(latestVersion, currentVersion),
      apkUrl: apk?.browser_download_url,
      pageUrl: release.html_url,
      notes: release.body ?? '',
      publishedAt: release.published_at,
    };
  } catch {
    return none;
  }
}

let active: FileSystem.DownloadResumable | null = null;

/** Descarga la APK al caché informando el progreso (0 a 1). Devuelve el URI local, o null si se canceló. */
export async function downloadApk(apkUrl: string, version: string, onProgress: (ratio: number) => void): Promise<string | null> {
  if (!FileSystem.cacheDirectory) throw new Error('No hay almacenamiento disponible para la descarga.');
  const dir = `${FileSystem.cacheDirectory}updates/`;
  await FileSystem.deleteAsync(dir, { idempotent: true });
  await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  const fileUri = `${dir}betel-plus-${version.replace(/[^\w.-]/g, '')}.apk`;

  active = FileSystem.createDownloadResumable(apkUrl, fileUri, {}, ({ totalBytesWritten, totalBytesExpectedToWrite }) => {
    if (totalBytesExpectedToWrite > 0) onProgress(totalBytesWritten / totalBytesExpectedToWrite);
  });
  try {
    const result = await active.downloadAsync();
    if (!result) return null;
    if (result.status < 200 || result.status >= 300) throw new Error('GitHub no entregó el archivo. Inténtalo más tarde.');
    const info = await FileSystem.getInfoAsync(result.uri);
    if (!info.exists || (info.size ?? 0) < MIN_APK_BYTES) throw new Error('La descarga quedó incompleta. Inténtalo otra vez con mejor conexión.');
    return result.uri;
  } finally {
    active = null;
  }
}

/** APK de esa versión que ya quedó descargada en una revisión anterior, si existe completa. */
export async function downloadedApk(version: string): Promise<string | null> {
  if (!FileSystem.cacheDirectory) return null;
  const fileUri = `${FileSystem.cacheDirectory}updates/betel-plus-${version.replace(/[^\w.-]/g, '')}.apk`;
  const info = await FileSystem.getInfoAsync(fileUri);
  return info.exists && (info.size ?? 0) >= MIN_APK_BYTES ? fileUri : null;
}

/** Descarga silenciosa para la actualización automática: devuelve el APK listo, o null si no se pudo. */
export async function prefetchApk(info: UpdateInfo): Promise<string | null> {
  if (!info.apkUrl) return null;
  const existing = await downloadedApk(info.latestVersion);
  if (existing) return existing;
  if (active) return null;
  try {
    return await downloadApk(info.apkUrl, info.latestVersion, () => {});
  } catch {
    return null;
  }
}

export async function cancelDownload() {
  try {
    await active?.cancelAsync();
  } catch {}
  active = null;
}

/** Abre el instalador de Android con la APK descargada. El sistema pide confirmación al usuario. */
export async function installApk(fileUri: string) {
  const contentUri = await FileSystem.getContentUriAsync(fileUri);
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: contentUri,
    type: 'application/vnd.android.package-archive',
    flags: 0x00000001 | 0x10000000, // GRANT_READ_URI_PERMISSION | ACTIVITY_NEW_TASK
  });
}

export function openReleasePage(url?: string) {
  const target = url ?? `https://github.com/${config.githubRepo}/releases/latest`;
  if (Platform.OS === 'web') window.open(target, '_blank', 'noopener');
  else Linking.openURL(target);
}
