import { CalendarPlus, Check, ListChecks, Undo2, X } from 'lucide-react-native';
import { View } from 'react-native';

import { useSetTask } from '@/data/hooks';
import type { DetectedAction, MessageDetail } from '@/data/types';
import { errorMessage } from '@/lib/api';
import { fmtDate, fmtRelativeDay } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { Button, DateField, Sheet, T, Tag, useFeedback } from '@/ui';

const due = (iso: string | null) => (iso ? `Para ${fmtRelativeDay(iso)}${/^(hoy|mañana|en )/.test(fmtRelativeDay(iso)) ? ` (${fmtDate(iso)})` : ''}` : 'Sin fecha');

/**
 * Lo que pide la comunicación (detectado por reglas) y su pendiente: agregarlo, cambiar la fecha, marcarlo hecho o
 * quitarlo. Los pendientes aparecen en "Mi semana", en el resumen de la noche y en el calendario suscrito.
 */
export function MessageTasks({ profileId, message }: { profileId: string; message: MessageDetail }) {
  const { c } = useTheme();
  const { toast } = useFeedback();
  const setTask = useSetTask(profileId);
  const task = message.task;

  const run = async (body: { status: 'pending' | 'done' | null; label?: string; dueOn?: string | null }, ok: string) => {
    try {
      await setTask.mutateAsync({ messageId: message.id, ...body });
      toast(ok, 'success');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };
  const add = (a?: DetectedAction) => run({ status: 'pending', label: a?.label ?? message.title, dueOn: a?.dueOn ?? null }, 'Agregado a pendientes.');

  if (task) {
    const done = task.status === 'done';
    return (
      <Sheet style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ListChecks size={18} color={done ? c.green : c.amber} />
          <T v="h3" style={{ flex: 1 }}>
            {done ? 'Hecho' : 'Pendiente'}
          </T>
          <Tag label={done ? 'Hecho' : due(task.dueOn)} tone={done ? 'green' : 'amber'} />
        </View>
        <T v="bodyStrong" style={done ? { textDecorationLine: 'line-through', color: c.inkSoft } : undefined}>
          {task.label || message.title}
        </T>
        {!done ? <DateField label="Fecha límite" value={task.dueOn} onChange={(d) => void run({ status: 'pending', dueOn: d }, d ? `Fecha cambiada al ${fmtDate(d)}.` : 'Fecha quitada.')} /> : null}
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {done ? (
            <Button label="Volver a pendiente" icon={Undo2} variant="secondary" size="sm" onPress={() => void run({ status: 'pending' }, 'Vuelve a estar pendiente.')} disabled={setTask.isPending} />
          ) : (
            <Button label="Marcar como hecho" icon={Check} size="sm" onPress={() => void run({ status: 'done' }, 'Marcado como hecho.')} disabled={setTask.isPending} />
          )}
          <Button label="Quitar de pendientes" icon={X} variant="ghost" size="sm" onPress={() => void run({ status: null }, 'Quitado de pendientes.')} disabled={setTask.isPending} />
        </View>
      </Sheet>
    );
  }

  if (!message.actions.length) {
    return <Button label="Agregar a pendientes" icon={CalendarPlus} variant="secondary" size="sm" onPress={() => void add()} disabled={setTask.isPending} style={{ alignSelf: 'flex-start' }} />;
  }

  return (
    <Sheet style={{ gap: 10 }}>
      <T v="h3">Lo que pide esta comunicación</T>
      {message.actions.map((a) => (
        <View key={a.kind} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderTopWidth: 1, borderTopColor: c.rule, flexWrap: 'wrap' }}>
          <View style={{ flex: 1, minWidth: 180, gap: 2 }}>
            <T v="bodyStrong">{a.label}</T>
            <T v="small" color="inkSoft">
              {due(a.dueOn)}
              {a.items.length ? ` · ${a.items.join(', ')}` : ''}
            </T>
          </View>
          <Button label="Agregar a pendientes" icon={CalendarPlus} variant="secondary" size="sm" onPress={() => void add(a)} disabled={setTask.isPending} />
        </View>
      ))}
      <T v="label" color="inkFaint">
        Detectado automáticamente a partir del texto. Revisa la fecha antes de confiar en ella.
      </T>
    </Sheet>
  );
}
