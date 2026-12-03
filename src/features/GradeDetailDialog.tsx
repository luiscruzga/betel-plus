import { View } from 'react-native';

import { useGradeDetail } from '@/data/hooks';
import type { Grade } from '@/data/types';
import { errorMessage } from '@/lib/api';
import { fmtDate, fmtGrade, isRed, titleCase } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { Dialog, GradeMark, SkeletonLines, T, Tag } from '@/ui';

/** Detalle de una nota: descripción, fecha y, si es un promedio de formativas, sus subcalificaciones. */
export function GradeDetailDialog({ profileId, grade, onClose }: { profileId: string; grade: Grade | null; onClose: () => void }) {
  const { c } = useTheme();
  const { data, isLoading, error } = useGradeDetail(profileId, grade?.id ?? null);
  return (
    <Dialog visible={!!grade} onClose={onClose} title={grade ? titleCase(grade.subjectName) : ''} subtitle={grade ? `${titleCase(grade.periodName)} · ${fmtDate(grade.gradedOn)}` : undefined} width={520}>
      {grade ? (
        <>
          <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
            <GradeMark value={grade.value} raw={grade.raw} size="lg" circled />
            <View style={{ flex: 1, gap: 6 }}>
              <T v="bodyStrong">{grade.description || 'Sin descripción'}</T>
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                {isRed(grade.value) ? <Tag label="Nota roja" tone="red" /> : null}
                {grade.isNew ? <Tag label="Nueva" tone="mark" /> : null}
                {data?.type ? <Tag label={data.type} /> : null}
              </View>
            </View>
          </View>
          {isLoading ? (
            <SkeletonLines lines={4} />
          ) : error ? (
            <T v="small" color="inkSoft">
              No pudimos traer el detalle desde el portal: {errorMessage(error)}
            </T>
          ) : data && data.items.length ? (
            <View>
              <T v="h3" style={{ marginBottom: 6 }}>
                Se compone de {data.items.length} {data.items.length === 1 ? 'subcalificación' : 'subcalificaciones'}
              </T>
              {data.items.map((item, i) => (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.rule }}>
                  <GradeMark value={item.value} size="sm" />
                  <View style={{ flex: 1 }}>
                    <T v="small">{item.description}</T>
                    <T v="label" color="inkFaint" tabular>
                      {fmtDate(item.date)} · coef. {item.coefficient} · {item.percentage}
                    </T>
                  </View>
                </View>
              ))}
              {data.finalAverage !== null ? (
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 10 }}>
                  <T v="bodyStrong">Calificación resultante</T>
                  <T v="bodyStrong" tabular style={{ color: isRed(data.finalAverage) ? c.red : c.blue }}>
                    {fmtGrade(data.finalAverage)}
                  </T>
                </View>
              ) : null}
            </View>
          ) : (
            <T v="small" color="inkSoft">
              Es una calificación simple, sin subcalificaciones.
            </T>
          )}
        </>
      ) : (
        <View />
      )}
    </Dialog>
  );
}
