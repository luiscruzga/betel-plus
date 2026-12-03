import { Check, Minus, Plus } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useSetGoal } from '@/data/hooks';
import type { SubjectInsight } from '@/data/types';
import { errorMessage } from '@/lib/api';
import { fmtGrade, isRed, titleCase } from '@/lib/format';
import { GOAL_PRESETS, neededGrade, simpleAverage } from '@/lib/goals';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { Button, Dialog, GradeMark, IconButton, Segmented, T, useFeedback } from '@/ui';

export type GoalTarget = { kind: 'subject'; subject: SubjectInsight } | { kind: 'general'; current: number | null; goal: number | null };

const clamp = (v: number) => Math.min(7, Math.max(1, Math.round(v * 10) / 10));

function Needed({ label, grades, target, remaining }: { label: string; grades: number[]; target: number; remaining: number }) {
  const { c } = useTheme();
  const n = neededGrade(grades, target, remaining);
  const avg = simpleAverage(grades);
  const reached = avg !== null && avg >= target && n !== null && n <= 1;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: c.rule }}>
      <View style={{ flex: 1, gap: 2 }}>
        <T v="bodyStrong">{label}</T>
        <T v="small" color="inkSoft">
          {n === null
            ? `Ni con 7,0 ${remaining === 1 ? 'en la próxima' : `en las ${remaining} que quedan`} se llega a ${fmtGrade(target)}.`
            : reached
              ? `Ya lo tiene: cualquier nota ${remaining === 1 ? 'en la próxima' : 'en las que quedan'} lo mantiene.`
              : remaining === 1
                ? `Necesita al menos esta nota en la próxima evaluación.`
                : `Necesita al menos esta nota en cada una de las ${remaining} que quedan.`}
        </T>
      </View>
      {n === null ? (
        <T v="figureSm" style={{ color: c.red }} accessibilityLabel="No alcanza">
          —
        </T>
      ) : reached ? (
        <Check size={24} color={c.green} strokeWidth={2} accessibilityLabel="Meta cumplida" />
      ) : (
        <GradeMark value={n} size="md" />
      )}
    </View>
  );
}

/** Meta de promedio y calculadora de "¿qué nota necesito?". La pueden usar el apoderado y el alumno. */
export function GoalDialog({ profileId, year, target, periodName, onClose }: { profileId: string; year?: number; target: GoalTarget | null; periodName: string | null; onClose: () => void }) {
  const { c } = useTheme();
  const { toast } = useFeedback();
  const setGoal = useSetGoal(profileId, year);
  const initial = target?.kind === 'subject' ? target.subject.goal : target?.goal ?? null;
  const [value, setValue] = useState<number>(initial ?? 6.0);
  const [remaining, setRemaining] = useState<'1' | '2' | '3' | '4'>('1');

  useEffect(() => {
    if (target) {
      setValue(initial ?? 6.0);
      setRemaining('1');
    }
  }, [target]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!target) return <Dialog visible={false} onClose={onClose}><View /></Dialog>;
  const subject = target.kind === 'subject' ? target.subject : null;
  const grades = subject?.periodGrades ?? [];
  const current = subject ? subject.current ?? simpleAverage(grades) : target.kind === 'general' ? target.current : null;
  const title = subject ? titleCase(subject.subjectName) : 'Promedio general';

  const save = async (next: number | null) => {
    try {
      await setGoal.mutateAsync({ subjectName: subject?.subjectName ?? '', target: next });
      toast(next === null ? 'Meta quitada.' : `Meta de ${fmtGrade(next)} guardada.`, 'success');
      onClose();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  return (
    <Dialog
      visible
      onClose={onClose}
      title={title}
      subtitle={current !== null ? `Promedio ${periodName ? titleCase(periodName).toLowerCase() : 'actual'}: ${fmtGrade(current)}` : 'Aún sin promedio'}
      width={520}
      footer={
        <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          {initial !== null ? <Button label="Quitar meta" variant="ghost" onPress={() => void save(null)} disabled={setGoal.isPending} /> : null}
          <Button label="Guardar meta" onPress={() => void save(value)} loading={setGoal.isPending} />
        </View>
      }>
      <View style={{ gap: 10 }}>
        <T v="h3">Meta de promedio</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <IconButton icon={Minus} label="Bajar la meta una décima" onPress={() => setValue((v) => clamp(v - 0.1))} />
          <T v="figure" tabular style={{ minWidth: 76, textAlign: 'center', color: isRed(value) ? c.red : c.blue }} accessibilityLiveRegion="polite">
            {fmtGrade(value)}
          </T>
          <IconButton icon={Plus} label="Subir la meta una décima" onPress={() => setValue((v) => clamp(v + 0.1))} />
        </View>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {GOAL_PRESETS.map((g) => {
            const on = Math.abs(g - value) < 0.01;
            return (
              <Pressable key={g} onPress={() => setValue(g)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`Meta ${fmtGrade(g)}`} style={(s) => [{ minWidth: 52, minHeight: 40, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, borderWidth: 1, borderColor: on ? c.blue : c.line, backgroundColor: on ? c.blueSoft : c.surface }, (s.pressed || (s as { hovered?: boolean }).hovered) && !on && { borderColor: c.inkFaint }]}>
                <T v="smallStrong" tabular style={{ color: on ? c.blue : c.ink }}>
                  {fmtGrade(g)}
                </T>
              </Pressable>
            );
          })}
        </View>
      </View>

      {subject ? (
        <View style={{ gap: 8, marginTop: 8 }}>
          <T v="h3">¿Qué nota necesita?</T>
          <T v="small" color="inkSoft">
            {grades.length ? `Con las ${grades.length} notas de este periodo: ${grades.map((g) => fmtGrade(g)).join(' · ')}.` : 'Todavía no tiene notas en este periodo.'}
          </T>
          <Segmented
            value={remaining}
            onChange={setRemaining}
            options={[
              { value: '1', label: 'Queda 1' },
              { value: '2', label: 'Quedan 2' },
              { value: '3', label: 'Quedan 3' },
              { value: '4', label: 'Quedan 4' },
            ]}
          />
          <View>
            <Needed label={`Para llegar a ${fmtGrade(value)}`} grades={grades} target={value} remaining={Number(remaining)} />
            {value > 4 ? <Needed label="Para no quedar con rojo (4,0)" grades={grades} target={4} remaining={Number(remaining)} /> : null}
          </View>
          <T v="label" color="inkFaint">
            Calculado con el promedio simple del periodo. Si el colegio pondera las notas distinto, el resultado puede variar un poco.
          </T>
        </View>
      ) : (
        <T v="small" color="inkSoft" style={{ marginTop: 8 }}>
          El promedio general sale de todas las asignaturas: para subirlo, pon metas en las que tienen más margen.
        </T>
      )}
    </Dialog>
  );
}
