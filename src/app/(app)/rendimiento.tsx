import { ChevronRight, Goal, TrendingDown, TrendingUp } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Sparkline } from '@/charts';
import { useActiveProfile } from '@/data/ActiveProfile';
import { useInsights, useSummary } from '@/data/hooks';
import type { Insights, PromotionStatus, SubjectAlert, SubjectInsight } from '@/data/types';
import { GoalDialog, type GoalTarget } from '@/features/GoalDialog';
import { YearSelect } from '@/features/YearSelect';
import { errorMessage } from '@/lib/api';
import { fmtGrade, isRed, titleCase } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { Button, ErrorState, GradeMark, Screen, SectionTitle, Sheet, Skeleton, SkeletonRows, T, Tag, useLayout } from '@/ui';

const ALERT_LABEL: Record<SubjectAlert, { label: string; tone: 'red' | 'amber' }> = {
  red: { label: 'Bajo 4,0', tone: 'red' },
  near: { label: 'Cerca del 4,0', tone: 'amber' },
  down: { label: 'Viene bajando', tone: 'amber' },
  falling: { label: 'Tres notas a la baja', tone: 'amber' },
  lastRed: { label: 'Última nota roja', tone: 'red' },
};

function statusTone(s: PromotionStatus, c: ReturnType<typeof useTheme>['c']) {
  if (s === 'fail') return { fg: c.red, bg: c.redSoft, label: 'Repetiría' };
  if (s === 'exception' || s === 'tight') return { fg: c.amber, bg: c.amberSoft, label: s === 'tight' ? 'Poco margen' : 'Por excepción' };
  if (s === 'ok') return { fg: c.green, bg: c.greenSoft, label: 'Pasa de curso' };
  return { fg: c.inkSoft, bg: c.sunken, label: 'Sin datos' };
}

function PromotionSheet({ data }: { data: Insights }) {
  const { c } = useTheme();
  const p = data.promotion;
  const tone = statusTone(p.status, c);
  return (
    <Sheet style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: tone.fg }} />
        <T v="label" style={{ color: tone.fg }}>
          {tone.label}
        </T>
      </View>
      <T v="h2" accessibilityRole="header">
        {p.title}
      </T>
      <T color="inkSoft">{p.detail}</T>
      {p.failing.length || p.close.length ? (
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
          {p.failing.map((s) => (
            <Tag key={s} label={`${titleCase(s)} · roja`} tone="red" />
          ))}
          {p.close.map((s) => (
            <Tag key={s} label={`${titleCase(s)} · justa`} tone="amber" />
          ))}
        </View>
      ) : null}
      <T v="label" color="inkFaint">
        Reglas generales del Decreto 67: con una asignatura roja se pasa con promedio general 4,5 o más; con dos, con 5,0 o más. No incluye la asistencia mínima (85 %), que el portal no informa, ni reglas propias del colegio.
      </T>
    </Sheet>
  );
}

function TrendIcon({ trend }: { trend: SubjectInsight['trend'] }) {
  const { c } = useTheme();
  if (trend === 'up') return <TrendingUp size={16} color={c.blue} accessibilityLabel="Va subiendo" />;
  if (trend === 'down') return <TrendingDown size={16} color={c.red} accessibilityLabel="Va bajando" />;
  return <View style={{ width: 16 }} />;
}

function GoalLine({ s }: { s: SubjectInsight }) {
  const { c } = useTheme();
  if (s.goal === null) return <T v="small" color="inkFaint">Sin meta</T>;
  const head = `Meta ${fmtGrade(s.goal)}`;
  if (s.goalStatus === 'reached') return <T v="small" style={{ color: c.green }}>{head} · cumplida</T>;
  if (s.goalStatus === 'unreachable') return <T v="small" color="inkSoft">{head} · no alcanza con una nota</T>;
  return (
    <T v="small" color="inkSoft">
      {head} · necesita{' '}
      <T v="smallStrong" tabular style={{ color: isRed(s.needed) ? c.red : c.blue }}>
        {fmtGrade(s.needed)}
      </T>
    </T>
  );
}

function SubjectLine({ s, index, onPress }: { s: SubjectInsight; index: number; onPress: () => void }) {
  const { c } = useTheme();
  const { isPhone } = useLayout();
  const avg = s.current ?? s.annual;
  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 12) * 35).duration(300)}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${titleCase(s.subjectName)}, promedio ${fmtGrade(avg)}${isRed(avg) ? ', rojo' : ''}. Abre la meta y la calculadora.`}
        style={(st) => [
          { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingLeft: s.parentName ? 20 : 0, borderBottomWidth: 1, borderBottomColor: c.rule, minHeight: 56 },
          (st.pressed || (st as { hovered?: boolean }).hovered) && { backgroundColor: c.sunken },
        ]}>
        <GradeMark value={avg} size="sm" muted={!s.decides && !s.parentName} />
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <T v="bodyStrong" numberOfLines={1} style={{ flexShrink: 1 }}>
              {titleCase(s.subjectName)}
            </T>
            <TrendIcon trend={s.trend} />
          </View>
          <GoalLine s={s} />
          {s.alerts.length ? (
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              {s.alerts.map((a) => (
                <Tag key={a} label={ALERT_LABEL[a].label} tone={ALERT_LABEL[a].tone} />
              ))}
            </View>
          ) : null}
        </View>
        {!isPhone ? <Sparkline values={s.recentGrades} width={96} /> : null}
        <ChevronRight size={18} color={c.inkFaint} />
      </Pressable>
    </Animated.View>
  );
}

export default function PerformanceScreen() {
  const { c } = useTheme();
  const { isPhone } = useLayout();
  const { active } = useActiveProfile();
  const [year, setYear] = useState<number | undefined>(undefined);
  const { data: summary } = useSummary(active?.id, year);
  const { data, isLoading, error, refetch } = useInsights(active?.id, year);
  const [target, setTarget] = useState<GoalTarget | null>(null);

  if (!active) return null;
  const subjects = data?.subjects.filter((s) => s.current !== null || s.annual !== null || s.goal !== null) ?? [];
  const flagged = subjects.filter((s) => s.alerts.length > 0);

  return (
    <Screen
      title="Rendimiento y metas"
      subtitle={`Cómo va ${active.alias} para pasar de curso y qué nota necesita para llegar a sus metas.`}
      right={summary ? <YearSelect years={summary.years} value={year ?? summary.year} onChange={setYear} /> : null}>
      {error && !data ? (
        <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
      ) : !data ? (
        <View style={{ gap: 24 }}>
          <Sheet style={{ gap: 12 }}>
            <Skeleton width={120} />
            <Skeleton width="70%" height={26} delay={80} />
            <Skeleton width="90%" delay={140} />
          </Sheet>
          <SkeletonRows rows={8} />
        </View>
      ) : (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: isPhone ? 24 : 32 }}>
            <View style={{ flexGrow: 2, flexShrink: 1, flexBasis: 380, minWidth: 0 }}>
              <PromotionSheet data={data} />
            </View>
            <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 260, minWidth: 0 }}>
              <Sheet style={{ gap: 12 }}>
                <T v="h3">Promedio general</T>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 20 }}>
                  <View>
                    <T v="figure" tabular style={{ color: isRed(data.general.current ?? data.general.annual) ? c.red : c.ink }}>
                      {fmtGrade(data.general.current ?? data.general.annual)}
                    </T>
                    <T v="label" color="inkFaint">
                      {data.period ? titleCase(data.period.name) : `Año ${data.year}`}
                    </T>
                  </View>
                  {data.general.annual !== null && data.period ? (
                    <View>
                      <T v="figureSm" tabular color="inkSoft">
                        {fmtGrade(data.general.annual)}
                      </T>
                      <T v="label" color="inkFaint">
                        Año {data.year}
                      </T>
                    </View>
                  ) : null}
                </View>
                <T v="small" color={data.general.goalReached ? 'green' : 'inkSoft'}>
                  {data.general.goal === null ? 'Sin meta para el promedio general.' : data.general.goalReached ? `Meta de ${fmtGrade(data.general.goal)} cumplida.` : `Meta: ${fmtGrade(data.general.goal)}.`}
                </T>
                <Button
                  label={data.general.goal === null ? 'Poner meta' : 'Cambiar meta'}
                  icon={Goal}
                  variant="secondary"
                  size="sm"
                  onPress={() => setTarget({ kind: 'general', current: data.general.current ?? data.general.annual, goal: data.general.goal })}
                />
              </Sheet>
            </View>
          </View>

          {flagged.length ? (
            <View>
              <SectionTitle title="Para poner atención" hint="Asignaturas bajo 4,0, cerca del límite o con notas a la baja." />
              {flagged.map((s, i) => (
                <SubjectLine key={`f-${s.subjectName}`} s={s} index={i} onPress={() => setTarget({ kind: 'subject', subject: s })} />
              ))}
            </View>
          ) : null}

          <View>
            <SectionTitle
              title="Metas por asignatura"
              hint={`Toca una asignatura para ponerle meta y ver qué nota necesita. La pueden usar tanto el apoderado como ${active.alias}.`}
            />
            {subjects.length ? (
              subjects.map((s, i) => <SubjectLine key={s.subjectName} s={s} index={i} onPress={() => setTarget({ kind: 'subject', subject: s })} />)
            ) : (
              <T color="inkSoft">Aún no hay promedios este año.</T>
            )}
          </View>
        </>
      )}
      <GoalDialog profileId={active.id} year={year} target={target} periodName={data?.period?.name ?? null} onClose={() => setTarget(null)} />
    </Screen>
  );
}
