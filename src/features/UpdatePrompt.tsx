import { Download } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { AppState, Platform, View } from 'react-native';

import { errorMessage } from '@/lib/api';
import { fmtInstant } from '@/lib/format';
import { autoUpdate, cancelDownload, checkForUpdate, downloadApk, downloadedApk, installApk, openReleasePage, type UpdateInfo } from '@/services/updates';
import { useTheme } from '@/theme/ThemeProvider';
import { Button, Dialog, T, useFeedback } from '@/ui';

/** Diálogo de versión nueva: en Android descarga la APK del release de GitHub y abre el instalador. */
export function UpdateDialog({ info, onClose }: { info: UpdateInfo | null; onClose: () => void }) {
  const { c } = useTheme();
  const { toast } = useFeedback();
  const [progress, setProgress] = useState<number | null>(null);

  const start = async () => {
    if (!info) return;
    if (Platform.OS !== 'android' || !info.apkUrl) {
      openReleasePage(info.apkUrl ?? info.pageUrl);
      onClose();
      return;
    }
    setProgress(0);
    try {
      const uri = info.localUri ?? (await downloadApk(info.apkUrl, info.latestVersion, setProgress));
      if (uri) await installApk(uri);
      onClose();
    } catch (e) {
      toast(errorMessage(e, 'No pudimos descargar la actualización.'), 'error');
    } finally {
      setProgress(null);
    }
  };

  const close = () => {
    if (progress !== null) void cancelDownload();
    onClose();
  };

  return (
    <Dialog
      visible={!!info}
      onClose={close}
      title={info?.localUri ? `Versión ${info.latestVersion} lista para instalar` : `Versión ${info?.latestVersion ?? ''} disponible`}
      subtitle={info ? `Tienes la ${info.currentVersion}${info.publishedAt ? ` · publicada el ${fmtInstant(info.publishedAt)}` : ''}` : undefined}
      footer={
        <>
          <Button label={progress !== null ? 'Cancelar' : 'Ahora no'} variant="secondary" onPress={close} />
          <Button label={progress !== null ? `Descargando ${Math.round(progress * 100)} %` : info?.localUri ? 'Instalar ahora' : Platform.OS === 'android' ? 'Descargar e instalar' : 'Ver descarga'} icon={Download} onPress={start} disabled={progress !== null} />
        </>
      }>
      {progress !== null ? (
        <View style={{ height: 6, borderRadius: 3, backgroundColor: c.sunken, overflow: 'hidden' }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}>
          <View style={{ height: 6, width: `${Math.round(progress * 100)}%`, backgroundColor: c.blue }} />
        </View>
      ) : null}
      {info?.localUri ? (
        <T v="small" color="inkSoft">
          Ya la descargamos. Android te pedirá confirmar la instalación; tus alumnos y ajustes se mantienen.
        </T>
      ) : null}
      <T color="inkSoft">{info?.notes?.trim() ? info.notes.trim().slice(0, 900) : 'Incluye mejoras y correcciones.'}</T>
    </Dialog>
  );
}

/** Solo la primera revisión de cada arranque ignora el intervalo de una hora: al volver a la app se respeta. */
let checkedThisLaunch = false;

/**
 * Actualización automática en Android: cada vez que la app arranca desde cero revisa si hay un release más nuevo en
 * GitHub y ofrece instalarlo de inmediato; al volver a la app desde segundo plano revisa como máximo una vez por hora.
 * La APK se descarga al aceptar (con progreso), salvo que ya esté descargada de antes.
 * Android no permite instalar sin que la persona confirme, así que el último paso siempre es un toque.
 */
export function AutoUpdateCheck() {
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    let cancelled = false;
    let busy = false;
    const run = async () => {
      if (busy || !(await autoUpdate.get())) return;
      busy = true;
      try {
        const force = !checkedThisLaunch;
        checkedThisLaunch = true;
        const result = await checkForUpdate(force);
        if (!result.hasUpdate) return;
        const localUri = (await downloadedApk(result.latestVersion)) ?? undefined;
        if (!cancelled) setInfo((open) => open ?? { ...result, localUri });
      } finally {
        busy = false;
      }
    };
    void run();
    const sub = AppState.addEventListener('change', (state) => state === 'active' && void run());
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, []);
  return <UpdateDialog info={info} onClose={() => setInfo(null)} />;
}
