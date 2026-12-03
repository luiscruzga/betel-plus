import * as Clipboard from 'expo-clipboard';
import { CalendarPlus, Copy, RefreshCw, Trash2 } from 'lucide-react-native';
import { Linking, Platform, View } from 'react-native';

import { useCalendarLink, useCalendarLinkActions } from '@/data/hooks';
import { errorMessage } from '@/lib/api';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { Button, Dialog, SkeletonLines, T, useFeedback } from '@/ui';

/**
 * Enlace privado para suscribir Google Calendar, el calendario del iPhone u Outlook a las pruebas, eventos y
 * pendientes del alumno. Quien tenga el enlace ve ese calendario: por eso se puede cambiar o borrar.
 */
export function CalendarLinkDialog({ profileId, alias, visible, onClose }: { profileId: string; alias: string; visible: boolean; onClose: () => void }) {
  const { c } = useTheme();
  const { toast, confirm } = useFeedback();
  const { data, isLoading, error } = useCalendarLink(profileId, visible);
  const { create, remove } = useCalendarLinkActions(profileId);
  const busy = create.isPending || remove.isPending;

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn();
      toast(ok, 'success');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };
  const copy = async () => {
    if (!data?.url) return;
    await Clipboard.setStringAsync(data.url);
    toast('Enlace copiado.', 'success');
  };
  const openGoogle = () => {
    if (!data?.webcalUrl) return;
    const url = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(data.webcalUrl)}`;
    if (Platform.OS === 'web') window.open(url, '_blank', 'noopener');
    else void Linking.openURL(url);
  };
  const regenerate = async () => {
    const ok = await confirm({ title: 'Cambiar el enlace', message: 'El enlace actual dejará de funcionar. Tendrás que suscribirte de nuevo con el nuevo.', confirmLabel: 'Cambiar enlace' });
    if (ok) await run(() => create.mutateAsync(), 'Enlace nuevo creado.');
  };
  const drop = async () => {
    const ok = await confirm({ title: 'Borrar el enlace', message: 'Los calendarios suscritos dejarán de recibir las pruebas y eventos.', confirmLabel: 'Borrar enlace', tone: 'danger' });
    if (ok) await run(() => remove.mutateAsync(), 'Enlace borrado.');
  };

  return (
    <Dialog visible={visible} onClose={onClose} title="Agregar a tu calendario" subtitle={`Las pruebas, eventos y pendientes de ${alias} aparecen solos en Google Calendar, el iPhone u Outlook.`} width={560}>
      {isLoading ? (
        <SkeletonLines lines={3} />
      ) : error ? (
        <T color="inkSoft">{errorMessage(error)}</T>
      ) : data?.url ? (
        <View style={{ gap: 14 }}>
          <View style={{ backgroundColor: c.sunken, borderRadius: radius.md, padding: 12 }}>
            <T v="small" selectable numberOfLines={2} tabular>
              {data.url}
            </T>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Button label="Copiar enlace" icon={Copy} onPress={() => void copy()} />
            <Button label="Abrir en Google Calendar" icon={CalendarPlus} variant="secondary" onPress={openGoogle} />
          </View>
          <View style={{ gap: 6 }}>
            <T v="small" color="inkSoft">
              En el iPhone: Ajustes › Calendario › Cuentas › Añadir cuenta › Otra › Añadir calendario suscrito, y pega el enlace.
            </T>
            <T v="small" color="inkSoft">
              Los calendarios se actualizan solos cada algunas horas. Quien tenga el enlace puede ver este calendario: no lo publiques.
            </T>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Button label="Cambiar enlace" icon={RefreshCw} variant="ghost" size="sm" onPress={() => void regenerate()} disabled={busy} />
            <Button label="Borrar enlace" icon={Trash2} variant="ghost" size="sm" onPress={() => void drop()} disabled={busy} />
          </View>
        </View>
      ) : (
        <View style={{ gap: 14 }}>
          <T color="inkSoft">Crea un enlace privado y suscribe tu calendario a él. Las pruebas nuevas que publique el colegio llegarán solas.</T>
          <Button label="Crear enlace" icon={CalendarPlus} onPress={() => void run(() => create.mutateAsync(), 'Enlace creado.')} loading={create.isPending} style={{ alignSelf: 'flex-start' }} />
        </View>
      )}
    </Dialog>
  );
}
