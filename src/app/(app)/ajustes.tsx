import { BellRing, Check, Download, ExternalLink, MapPin, Monitor, Moon, Send, Sun } from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform, Pressable, View, type GestureResponderEvent } from 'react-native';

import { useMe, useUpdateSettings } from '@/data/hooks';
import type { Settings } from '@/data/types';
import { UpdateDialog } from '@/features/UpdatePrompt';
import { api, errorMessage } from '@/lib/api';
import { config } from '@/lib/config';
import { getCurrentCoords } from '@/services/location';
import { registerBackgroundSync, unregisterBackgroundSync } from '@/services/background';
import { canOpenPushSettings, disablePush, enablePush, getPushSetting, openPushSettings, PUSH_SETTINGS_FALLBACK, PUSH_SETTINGS_STEPS, type PushStatus } from '@/services/notifications';
import { autoUpdate, checkForUpdate, type UpdateInfo } from '@/services/updates';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { Button, Dialog, Screen, SectionTitle, SkeletonLines, T, TimeField, Toggle, useFeedback } from '@/ui';

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 12 }}>
      <SectionTitle title={title} hint={hint} />
      {children}
    </View>
  );
}

const THEMES = [
  { value: 'light', label: 'Cuaderno', hint: 'Papel y tinta azul', icon: Sun },
  { value: 'dark', label: 'Pizarrón', hint: 'Tiza sobre verde oscuro', icon: Moon },
  { value: 'system', label: 'Automático', hint: 'Sigue al dispositivo', icon: Monitor },
] as const;

const PUSH_COPY: Record<PushStatus, string> = {
  granted: 'Activadas en este dispositivo.',
  denied: 'Bloqueadas en los ajustes del sistema. Te mostramos cómo activarlas.',
  undetermined: 'Aún no has dado permiso en este dispositivo.',
  off: 'Desactivadas en este dispositivo.',
  unsupported: 'Este navegador no admite notificaciones.',
};

export default function SettingsScreen() {
  const { c, preference, setPreference } = useTheme();
  const { toast } = useFeedback();
  const { data: me, isLoading } = useMe();
  const update = useUpdateSettings();
  const [push, setPush] = useState<PushStatus>('undetermined');
  const [pushBusy, setPushBusy] = useState(false);
  const [pushSteps, setPushSteps] = useState(false);
  const fromSettings = useRef(false);
  const [auto, setAuto] = useState(true);
  const [checking, setChecking] = useState(false);
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  const [locBusy, setLocBusy] = useState(false);

  useEffect(() => {
    void getPushSetting().then(setPush);
    void autoUpdate.get().then(setAuto);
  }, []);

  // Al volver de los ajustes del sistema se relee el permiso; si se activó desde los pasos, se registra el push.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      void (async () => {
        const st = await getPushSetting();
        if (fromSettings.current && (st === 'granted' || st === 'off')) {
          fromSettings.current = false;
          const r = await enablePush().catch(() => null);
          if (r?.status === 'granted') {
            await registerBackgroundSync();
            setPushSteps(false);
            setPush('granted');
            toast('Notificaciones activadas.', 'success');
            return;
          }
        }
        setPush(st);
      })();
    });
    return () => sub.remove();
  }, [toast]);

  const goToPushSettings = async () => {
    fromSettings.current = true;
    await openPushSettings();
  };

  const s = me?.settings;
  const patch = (p: Partial<Settings>) => update.mutate(p, { onError: (e) => toast(errorMessage(e), 'error') });

  const pickTheme = (value: Settings['theme'], e: GestureResponderEvent) => {
    setPreference(value, { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY });
    patch({ theme: value });
  };

  const togglePush = async () => {
    setPushBusy(true);
    try {
      if (push === 'granted') {
        await disablePush();
        await unregisterBackgroundSync();
        setPush(await getPushSetting());
        toast('Notificaciones desactivadas en este dispositivo.', 'info');
      } else {
        const r = await enablePush();
        setPush(r.status);
        if (r.status === 'granted') await registerBackgroundSync();
        if (r.status === 'granted') toast(r.remote ? 'Notificaciones activadas.' : 'Notificaciones activadas. Llegarán mientras la app revise el portal en segundo plano.', 'success');
        else if (r.status === 'denied') {
          setPush(await getPushSetting());
          setPushSteps(true);
        } else toast(PUSH_COPY[r.status], 'error');
      }
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setPushBusy(false);
    }
  };

  const testPush = async () => {
    try {
      await api.post('/v1/push/test');
      toast('Enviamos una notificación de prueba.', 'success');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const check = async () => {
    setChecking(true);
    try {
      const r = await checkForUpdate(true);
      if (r.hasUpdate) setInfo(r);
      else toast(`Tienes la última versión (${r.currentVersion}).`, 'success');
    } catch (e) {
      toast(errorMessage(e, 'No pudimos consultar las versiones publicadas.'), 'error');
    } finally {
      setChecking(false);
    }
  };

  const testLocation = async () => {
    setLocBusy(true);
    try {
      await getCurrentCoords();
      toast('Ubicación disponible. La usamos solo cuando la pides y no se guarda tu recorrido.', 'success');
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setLocBusy(false);
    }
  };

  return (
    <Screen title="Ajustes" maxWidth={760}>
      <Group title="Apariencia">
        <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }} accessibilityRole="radiogroup">
          {THEMES.map((t) => {
            const on = preference === t.value;
            const Icon = t.icon;
            return (
              <Pressable key={t.value} onPress={(e) => pickTheme(t.value, e)} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${t.label}: ${t.hint}`} style={(st) => [{ flexGrow: 1, flexBasis: 170, gap: 8, padding: 16, borderRadius: radius.md, borderWidth: on ? 2 : 1, borderColor: on ? c.blue : c.line, backgroundColor: c.surface, margin: on ? 0 : 1 }, !on && (st.pressed || (st as { hovered?: boolean }).hovered) && { borderColor: c.inkFaint }]}>
                <Icon size={20} color={on ? c.blue : c.inkSoft} />
                <T v="bodyStrong">{t.label}</T>
                <T v="small" color="inkSoft">
                  {t.hint}
                </T>
              </Pressable>
            );
          })}
        </View>
      </Group>

      <Group title="Notificaciones" hint="Elige qué novedades del portal quieres que te avisemos.">
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', flexWrap: 'wrap', backgroundColor: c.sunken, borderRadius: radius.md, padding: 14 }}>
          <BellRing size={20} color={push === 'granted' ? c.green : c.inkSoft} />
          <T v="small" style={{ flex: 1, minWidth: 180 }}>
            {PUSH_COPY[push]}
          </T>
          {push === 'unsupported' ? null : push === 'denied' ? (
            <Button label="Cómo activarlas" size="sm" onPress={() => setPushSteps(true)} />
          ) : (
            <Button label={push === 'granted' ? 'Desactivar aquí' : 'Activar notificaciones'} size="sm" variant={push === 'granted' ? 'secondary' : 'primary'} onPress={togglePush} loading={pushBusy} />
          )}
          {push === 'granted' ? <Button label="Probar" icon={Send} size="sm" variant="ghost" onPress={testPush} /> : null}
        </View>
        {isLoading || !s ? (
          <SkeletonLines lines={5} gap={18} />
        ) : (
          <View style={{ gap: 4 }}>
            <Toggle label="Notas nuevas" description="Cada calificación que aparezca, con su asignatura." value={s.notifyGrades} onChange={(v) => patch({ notifyGrades: v })} />
            <Toggle label="Hoja de vida" description="Anotaciones positivas, negativas y observaciones." value={s.notifyAnnotations} onChange={(v) => patch({ notifyAnnotations: v })} />
            <Toggle label="Atrasos" description="Cuando el colegio registra una llegada tarde." value={s.notifyTardies} onChange={(v) => patch({ notifyTardies: v })} />
            <Toggle label="Comunicaciones" description="Mensajes de profesores y del colegio." value={s.notifyMessages} onChange={(v) => patch({ notifyMessages: v })} />
            <Toggle label="Calendario" description="Pruebas y eventos nuevos del curso, y los recordatorios de abajo." value={s.notifyEvents} onChange={(v) => patch({ notifyEvents: v })} />
          </View>
        )}
      </Group>

      {s ? (
        <Group title="Recordatorios de pruebas y eventos" hint="Te avisamos antes de cada prueba o evento del calendario, los días que elijas.">
          <View style={{ gap: 16, opacity: s.notifyEvents ? 1 : 0.5 }} pointerEvents={s.notifyEvents ? 'auto' : 'none'}>
            <ReminderDays value={s.eventReminderDays} onChange={(days) => patch({ eventReminderDays: days })} />
            <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <TimeField label="Hora del aviso" value={s.eventReminderTime} onChange={(v) => v && patch({ eventReminderTime: v })} minuteStep={15} clearable={false} style={{ flexGrow: 1, flexBasis: 160, maxWidth: 220 }} />
              <T v="small" color="inkSoft" style={{ flex: 1, minWidth: 200, paddingBottom: 12 }}>
                {s.eventReminderDays.length === 0
                  ? 'Sin recordatorios: solo te avisaremos cuando aparezca un evento nuevo.'
                  : `Por ejemplo: «${reminderExample(s.eventReminderDays)}» a las ${s.eventReminderTime.slice(0, 5)}.`}
              </T>
            </View>
          </View>
          {s.notifyEvents ? null : (
            <T v="small" color="inkFaint">
              Activa «Calendario» en Notificaciones para recibirlos.
            </T>
          )}
        </Group>
      ) : null}

      {s ? (
        <Group title="Resúmenes" hint="Un solo aviso con lo importante, en vez de revisar sección por sección.">
          <View>
            <Toggle label="Mañana toca" description="La noche anterior a cada día de clases: evaluaciones, qué llevar y pendientes que vencen." value={s.digestTomorrow} onChange={(v) => patch({ digestTomorrow: v })} />
            <Toggle label="Resumen de la semana" description="El domingo: evaluaciones y eventos de la semana, pendientes, comunicaciones sin leer y lo que pasó la semana anterior." value={s.digestWeekly} onChange={(v) => patch({ digestWeekly: v })} />
          </View>
          <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end', opacity: s.digestTomorrow || s.digestWeekly ? 1 : 0.5 }} pointerEvents={s.digestTomorrow || s.digestWeekly ? 'auto' : 'none'}>
            <TimeField label="Hora de los resúmenes" value={s.digestTime} onChange={(v) => v && patch({ digestTime: v })} minuteStep={15} clearable={false} style={{ flexGrow: 1, flexBasis: 160, maxWidth: 220 }} />
            <T v="small" color="inkSoft" style={{ flex: 1, minWidth: 200, paddingBottom: 12 }}>
              Llegan desde esa hora, con un margen de hasta media hora.
            </T>
          </View>
        </Group>
      ) : null}

      {s ? (
        <Group title="Horas de silencio" hint="En ese tramo guardamos las novedades y no hacemos sonar el teléfono.">
          <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap' }}>
            <TimeField label="Desde" value={s.quietFrom} onChange={(v) => patch({ quietFrom: v })} minuteStep={15} style={{ flexGrow: 1, flexBasis: 160, maxWidth: 220 }} />
            <TimeField label="Hasta" value={s.quietTo} onChange={(v) => patch({ quietTo: v })} minuteStep={15} style={{ flexGrow: 1, flexBasis: 160, maxWidth: 220 }} />
          </View>
        </Group>
      ) : null}

      <Group title="Ubicación" hint="Sirve para marcar el colegio y calcular cuánto falta para llegar.">
        <View style={{ flexDirection: 'row' }}>
          <Button label="Comprobar permiso de ubicación" icon={MapPin} variant="secondary" onPress={testLocation} loading={locBusy} />
        </View>
      </Group>

      <Group title="Versión" hint={`Betel+ ${config.appVersion}${Platform.OS === 'web' ? ' · la web siempre carga la última versión' : ''}`}>
        {Platform.OS === 'android' ? (
          <>
            <Toggle label="Actualizar automáticamente" description="Al abrir la app revisa GitHub, descarga la versión nueva en segundo plano y te pide confirmar la instalación." value={auto} onChange={(v) => { setAuto(v); void autoUpdate.set(v); }} />
            <View style={{ flexDirection: 'row' }}>
              <Button label="Buscar actualización ahora" icon={Download} variant="secondary" onPress={check} loading={checking} />
            </View>
          </>
        ) : (
          <View style={{ flexDirection: 'row' }}>
            <Button label="Ver versiones publicadas" icon={Download} variant="secondary" onPress={check} loading={checking} />
          </View>
        )}
      </Group>
      <UpdateDialog info={info} onClose={() => setInfo(null)} />
      <PushStepsDialog visible={pushSteps} onClose={() => setPushSteps(false)} onOpenSettings={() => void goToPushSettings()} />
    </Screen>
  );
}

const REMINDER_OPTIONS = [
  { days: 5, label: '5 días antes' },
  { days: 3, label: '3 días antes' },
  { days: 2, label: '2 días antes' },
  { days: 1, label: 'El día anterior' },
  { days: 0, label: 'El mismo día' },
];

const reminderExample = (days: number[]) => {
  const d = Math.max(...days);
  return `${d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : `En ${d} días`}: Prueba de Matemática`;
};

/** Anticipaciones de los recordatorios: se puede elegir cualquier combinación, o ninguna. */
function ReminderDays({ value, onChange }: { value: number[]; onChange: (days: number[]) => void }) {
  const { c } = useTheme();
  const toggle = (d: number) => onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d].sort((a, b) => b - a));
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="list" accessibilityLabel="Avisar con anticipación">
      {REMINDER_OPTIONS.map((o) => {
        const on = value.includes(o.days);
        return (
          <Pressable
            key={o.days}
            onPress={() => toggle(o.days)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              minHeight: 40,
              paddingHorizontal: 14,
              borderRadius: radius.pill,
              borderWidth: 1,
              borderColor: on ? c.blue : c.line,
              backgroundColor: on ? c.blueSoft : c.surface,
              opacity: pressed ? 0.8 : 1,
            })}>
            {on ? <Check size={15} color={c.blue} strokeWidth={2.4} /> : null}
            <T v="smallStrong" color={on ? 'blue' : 'inkSoft'}>
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Paso a paso para activar las notificaciones cuando el sistema (o el navegador) las tiene bloqueadas. */
function PushStepsDialog({ visible, onClose, onOpenSettings }: { visible: boolean; onClose: () => void; onOpenSettings: () => void }) {
  const { c } = useTheme();
  return (
    <Dialog
      visible={visible}
      onClose={onClose}
      title="Activar notificaciones"
      subtitle="Están bloqueadas para Betel+ en este dispositivo."
      footer={
        canOpenPushSettings ? (
          <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <Button label="Ahora no" variant="ghost" onPress={onClose} />
            <Button label="Abrir ajustes de notificaciones" icon={ExternalLink} onPress={onOpenSettings} />
          </View>
        ) : (
          <Button label="Entendido" onPress={onClose} style={{ alignSelf: 'flex-end' }} />
        )
      }>
      <View style={{ gap: 14 }}>
        <T color="inkSoft">Sin ellas no te llegan las notas nuevas, las comunicaciones ni los resúmenes de la semana.</T>
        <View style={{ gap: 12 }} accessibilityRole="list">
          {PUSH_SETTINGS_STEPS.map((step, i) => (
            <View key={step} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
              <View style={{ width: 26, height: 26, borderRadius: radius.pill, backgroundColor: c.blueSoft, alignItems: 'center', justifyContent: 'center' }}>
                <T v="smallStrong" color="blue">
                  {i + 1}
                </T>
              </View>
              <T style={{ flex: 1, paddingTop: 2 }}>{step}</T>
            </View>
          ))}
        </View>
        <T v="small" color="inkSoft">
          {PUSH_SETTINGS_FALLBACK}
        </T>
      </View>
    </Dialog>
  );
}
