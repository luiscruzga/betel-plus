import * as Clipboard from 'expo-clipboard';
import { Copy } from 'lucide-react-native';
import { View } from 'react-native';

import { useMeetingPrep } from '@/data/hooks';
import { errorMessage } from '@/lib/api';
import { fmtDate, fmtGrade, fmtTime, fmtWeekday, titleCase } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { Button, Dialog, GradeMark, SkeletonLines, T, Tag, useFeedback } from '@/ui';

function Figure({ value, label }: { value: number | string; label: string }) {
  return (
    <View style={{ minWidth: 92 }}>
      <T v="figureSm" tabular>
        {value}
      </T>
      <T v="label" color="inkFaint">
        {label}
      </T>
    </View>
  );
}

/** Resumen de lo ocurrido desde la reunión anterior y preguntas para llevar al profesor jefe. */
export function MeetingPrepDialog({ profileId, eventId, visible, onClose }: { profileId: string; eventId: string | null; visible: boolean; onClose: () => void }) {
  const { c } = useTheme();
  const { toast } = useFeedback();
  const { data, isLoading, error } = useMeetingPrep(profileId, eventId, visible);
  const copy = async () => {
    if (!data) return;
    await Clipboard.setStringAsync(data.questions.map((q, i) => `${i + 1}. ${q}`).join('\n'));
    toast('Preguntas copiadas.', 'success');
  };
  const when = data?.event ? `${fmtWeekday(data.event.startsAt)} ${fmtDate(data.event.startsAt)}${data.event.startsAt.slice(11, 16) !== '00:00' ? ` a las ${fmtTime(data.event.startsAt.slice(11))}` : ''}` : null;

  return (
    <Dialog
      visible={visible}
      onClose={onClose}
      title="Preparar la reunión de apoderados"
      subtitle={when ? `Reunión del ${when}` : 'No hay una reunión anotada en el calendario; te mostramos los últimos 60 días.'}
      width={600}
      footer={data ? <Button label="Copiar preguntas" icon={Copy} variant="secondary" onPress={() => void copy()} /> : undefined}>
      {isLoading || !data ? (
        error ? <T color="inkSoft">{errorMessage(error)}</T> : <SkeletonLines lines={8} />
      ) : (
        <View style={{ gap: 20 }}>
          <View style={{ gap: 6 }}>
            <T v="label" color="inkFaint">
              Desde el {fmtDate(data.since)}
            </T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
              <Figure value={data.newGrades} label="notas nuevas" />
              <Figure value={data.redGrades.length} label={data.redGrades.length === 1 ? 'nota roja' : 'notas rojas'} />
              <Figure value={`${data.annotations.positive} / ${data.annotations.negative}`} label="anotaciones + / −" />
              <Figure value={data.tardies} label={data.tardies === 1 ? 'atraso' : 'atrasos'} />
            </View>
          </View>

          <View style={{ gap: 4 }}>
            <T v="h3">{data.promotion.title}</T>
            <T v="small" color="inkSoft">
              {data.promotion.detail}
            </T>
          </View>

          {data.focus.length ? (
            <View style={{ gap: 8 }}>
              <T v="h3">Asignaturas para conversar</T>
              {data.focus.map((f) => (
                <View key={f.subjectName} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: c.rule }}>
                  <GradeMark value={f.average} size="sm" />
                  <T v="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>
                    {titleCase(f.subjectName)}
                  </T>
                  {f.alerts.includes('red') ? <Tag label="Bajo 4,0" tone="red" /> : f.trend === 'down' || f.alerts.includes('down') ? <Tag label="A la baja" tone="amber" /> : <Tag label="Atención" tone="amber" />}
                </View>
              ))}
            </View>
          ) : null}

          {data.strengths.length ? (
            <View style={{ gap: 6 }}>
              <T v="h3">Donde le va bien</T>
              <T v="small" color="inkSoft">
                {data.strengths.map(titleCase).join(', ')}.
              </T>
            </View>
          ) : null}

          {data.redGrades.length ? (
            <View style={{ gap: 6 }}>
              <T v="h3">Notas rojas del periodo</T>
              {data.redGrades.map((g) => (
                <T key={g.id} v="small" color="inkSoft">
                  <T v="smallStrong" tabular style={{ color: c.red }}>
                    {fmtGrade(g.value, g.raw)}
                  </T>{' '}
                  {titleCase(g.subjectName)} · {g.description || 'sin descripción'} · {fmtDate(g.gradedOn)}
                </T>
              ))}
            </View>
          ) : null}

          {data.annotations.negatives.length ? (
            <View style={{ gap: 6 }}>
              <T v="h3">Anotaciones negativas</T>
              {data.annotations.negatives.map((a) => (
                <T key={a.id} v="small" color="inkSoft">
                  {fmtDate(a.notedOn)} · {titleCase(a.subjectName) || 'Sin asignatura'}: {a.title || a.description}
                </T>
              ))}
            </View>
          ) : null}

          <View style={{ gap: 8 }}>
            <T v="h3">Preguntas para llevar</T>
            {data.questions.map((q, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
                <T v="bodyStrong" tabular color="blue" style={{ width: 20 }}>
                  {i + 1}.
                </T>
                <T style={{ flex: 1 }}>{q}</T>
              </View>
            ))}
          </View>
        </View>
      )}
    </Dialog>
  );
}
