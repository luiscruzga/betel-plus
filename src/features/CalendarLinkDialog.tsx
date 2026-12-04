import * as Clipboard from 'expo-clipboard';
import { CalendarCheck, CalendarPlus, Copy, Link2, RefreshCw, Settings, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';

import { useCalendarLink, useCalendarLinkActions, useDeviceCalendar } from '@/data/hooks';
import { errorMessage } from '@/lib/api';
import { fmtAgo } from '@/lib/format';
import { deviceCalendarSupported, ensureCalendarPermission, listWritableCalendars, LOCAL_CALENDAR, type DeviceCalendarOption } from '@/services/deviceCalendar';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { Button, Dialog, Divider, Select, SkeletonLines, T, useFeedback } from '@/ui';

/**
 * Llevar las pruebas, eventos y pendientes del alumno a otro calendario. En el teléfono se copian directo a un
 * calendario del dispositivo (el de Google se sube solo a Google Calendar). En la web, y como alternativa para
 * iPhone u Outlook, un enlace privado .ics para suscribirse.
 */
export function CalendarLinkDialog({ profileId, alias, visible, onClose }: { profileId: string; alias: string; visible: boolean; onClose: () => void }) {
  const [showLink, setShowLink] = useState(false);
  return (
    <Dialog
      visible={visible}
      onClose={onClose}
      title="Agregar a tu calendario"
      subtitle={deviceCalendarSupported ? `Las pruebas, eventos y pendientes de ${alias} aparecen en tu calendario y se mantienen al día.` : `Las pruebas, eventos y pendientes de ${alias} aparecen solos en Google Calendar, el iPhone u Outlook.`}
      width={560}>
      {deviceCalendarSupported ? (
        <View style={{ gap: 18 }}>
          <DeviceCalendarSection profileId={profileId} alias={alias} visible={visible} />
          <Divider />
          {showLink ? (
            <LinkSection profileId={profileId} visible={visible} />
          ) : (
            <Button label="Usar un enlace (iPhone, Outlook)" icon={Link2} variant="ghost" size="sm" onPress={() => setShowLink(true)} style={{ alignSelf: 'flex-start' }} />
          )}
        </View>
      ) : (
        <LinkSection profileId={profileId} visible={visible} />
      )}
    </Dialog>
  );
}

function DeviceCalendarSection({ profileId, alias, visible }: { profileId: string; alias: string; visible: boolean }) {
  const { c } = useTheme();
  const { toast, confirm } = useFeedback();
  const { link, enable, sync, disable } = useDeviceCalendar(profileId, visible);
  const [options, setOptions] = useState<DeviceCalendarOption[] | null>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const [denied, setDenied] = useState(false);
  const [loading, setLoading] = useState(false);
  const busy = enable.isPending || sync.isPending || disable.isPending;

  const report = (r: { link: { events: Record<string, unknown>; calendarLabel: string }; failed: number } | null) => {
    if (!r) return;
    const n = Object.keys(r.link.events).length;
    if (r.failed) toast(`Se copiaron ${n} eventos a «${r.link.calendarLabel}», pero ${r.failed} no se pudieron agregar.`, 'error');
    else toast(n === 1 ? `Listo: 1 evento en «${r.link.calendarLabel}».` : `Listo: ${n} eventos en «${r.link.calendarLabel}».`, 'success');
  };

  const pick = async () => {
    setLoading(true);
    try {
      if (!(await ensureCalendarPermission())) {
        setDenied(true);
        return;
      }
      setDenied(false);
      const list = await listWritableCalendars();
      setOptions(list);
      // De preferencia el calendario principal de Google: así se ve también en Google Calendar.
      setChoice(list.find((o) => o.google && o.primary)?.value ?? list.find((o) => o.google)?.value ?? list[0]?.value ?? LOCAL_CALENDAR);
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setLoading(false);
    }
  };

  const add = async () => {
    if (!choice) return;
    const target = choice === LOCAL_CALENDAR ? LOCAL_CALENDAR : options?.find((o) => o.value === choice);
    if (!target) return;
    try {
      report(await enable.mutateAsync({ alias, target }));
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const refresh = async () => {
    try {
      if (!(await ensureCalendarPermission())) {
        setDenied(true);
        return;
      }
      report(await sync.mutateAsync());
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const remove = async () => {
    const ok = await confirm({ title: 'Quitar del calendario', message: `Se borran de tu calendario las pruebas, eventos y pendientes de ${alias} que agregó Betel+. Tus otros eventos no se tocan.`, confirmLabel: 'Quitar', tone: 'danger' });
    if (!ok) return;
    try {
      await disable.mutateAsync();
      setOptions(null);
      toast('Eventos quitados del calendario.', 'success');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  if (link.isLoading) return <SkeletonLines lines={2} />;

  const current = link.data;
  if (current) {
    const n = Object.keys(current.events).length;
    return (
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: c.sunken, borderRadius: radius.md, padding: 12 }}>
          <CalendarCheck size={18} color={c.blue} style={{ marginTop: 2 }} />
          <View style={{ flex: 1, gap: 2 }}>
            <T v="bodyStrong">Se copian a «{current.calendarLabel}»</T>
            <T v="small" color="inkSoft">
              {n === 1 ? '1 evento' : `${n} eventos`}
              {current.syncedAt ? ` · actualizado ${fmtAgo(current.syncedAt)}` : ''}
            </T>
          </View>
        </View>
        {denied ? <DeniedNotice /> : null}
        <T v="small" color="inkSoft">
          Se actualiza cada vez que abres Betel+. Si borras un evento a mano, no se vuelve a agregar.
        </T>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Button label="Actualizar ahora" icon={RefreshCw} variant="secondary" size="sm" onPress={() => void refresh()} loading={sync.isPending} disabled={busy} />
          <Button label="Quitar del calendario" icon={Trash2} variant="ghost" size="sm" onPress={() => void remove()} loading={disable.isPending} disabled={busy} />
        </View>
      </View>
    );
  }

  return (
    <View style={{ gap: 14 }}>
      <T color="inkSoft">Elige un calendario de este teléfono. Si es el de tu cuenta Google, los eventos también aparecen en Google Calendar en el computador.</T>
      {denied ? <DeniedNotice /> : null}
      {options ? (
        <>
          <Select
            label="Calendario"
            value={choice}
            onChange={setChoice}
            options={[...options.map((o) => ({ value: o.value, label: o.label, hint: o.hint })), { value: LOCAL_CALENDAR, label: `Calendario nuevo «Betel+ · ${alias}»`, hint: 'Solo en este teléfono' }]}
          />
          <Button label="Agregar al calendario" icon={CalendarPlus} onPress={() => void add()} loading={enable.isPending} disabled={!choice || busy} style={{ alignSelf: 'flex-start' }} />
        </>
      ) : (
        <Button label="Elegir calendario" icon={CalendarPlus} onPress={() => void pick()} loading={loading} style={{ alignSelf: 'flex-start' }} />
      )}
    </View>
  );
}

function DeniedNotice() {
  return (
    <View style={{ gap: 8 }}>
      <T v="small" color="inkSoft">
        Betel+ no tiene permiso para usar el calendario. Actívalo en Ajustes › Apps › Betel+ › Permisos › Calendario.
      </T>
      <Button label="Abrir ajustes" icon={Settings} variant="secondary" size="sm" onPress={() => void Linking.openSettings()} style={{ alignSelf: 'flex-start' }} />
    </View>
  );
}

/** Enlace privado .ics: quien lo tenga ve el calendario, por eso se puede cambiar o borrar. */
function LinkSection({ profileId, visible }: { profileId: string; visible: boolean }) {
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
  // Suscribirse por URL solo funciona en Google Calendar de escritorio: en el teléfono se copia directo.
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

  if (isLoading) return <SkeletonLines lines={3} />;
  if (error) return <T color="inkSoft">{errorMessage(error)}</T>;
  if (!data?.url)
    return (
      <View style={{ gap: 14 }}>
        <T color="inkSoft">Crea un enlace privado y suscribe tu calendario a él. Las pruebas nuevas que publique el colegio llegarán solas.</T>
        <Button label="Crear enlace" icon={CalendarPlus} variant={deviceCalendarSupported ? 'secondary' : 'primary'} onPress={() => void run(() => create.mutateAsync(), 'Enlace creado.')} loading={create.isPending} style={{ alignSelf: 'flex-start' }} />
      </View>
    );
  return (
    <View style={{ gap: 14 }}>
      <View style={{ backgroundColor: c.sunken, borderRadius: radius.md, padding: 12 }}>
        <T v="small" selectable numberOfLines={2} tabular>
          {data.url}
        </T>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Button label="Copiar enlace" icon={Copy} variant={deviceCalendarSupported ? 'secondary' : 'primary'} onPress={() => void copy()} />
        {deviceCalendarSupported ? null : <Button label="Abrir en Google Calendar" icon={CalendarPlus} variant="secondary" onPress={openGoogle} />}
      </View>
      <View style={{ gap: 6 }}>
        <T v="small" color="inkSoft">
          En el iPhone: Ajustes › Calendario › Cuentas › Añadir cuenta › Otra › Añadir calendario suscrito, y pega el enlace.
        </T>
        <T v="small" color="inkSoft">
          En Google Calendar, desde un computador: Otros calendarios › + › Desde URL. Se actualiza cada algunas horas. Quien tenga el enlace puede ver este calendario: no lo publiques.
        </T>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Button label="Cambiar enlace" icon={RefreshCw} variant="ghost" size="sm" onPress={() => void regenerate()} disabled={busy} />
        <Button label="Borrar enlace" icon={Trash2} variant="ghost" size="sm" onPress={() => void drop()} disabled={busy} />
      </View>
    </View>
  );
}
