import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

import { useActiveProfile } from '@/data/ActiveProfile';
import { useSummary } from '@/data/hooks';
import { fmtGrade, isRed, titleCase } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { Skeleton, T } from '@/ui';

function Figure({ label, value, raw }: { label: string; value: number | null; raw: string }) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: 'flex-end' }}>
      <T v="figureSm" tabular style={{ color: value === null ? c.inkFaint : isRed(value) ? c.red : c.blue }}>
        {fmtGrade(value, raw)}
      </T>
      <T v="label" color="inkFaint" numberOfLines={1}>
        {label}
      </T>
    </View>
  );
}

/** Promedio del semestre en curso y del año, siempre visibles en la cabecera. */
export function HeaderAverages({ compact }: { compact?: boolean }) {
  const { c } = useTheme();
  const router = useRouter();
  const { active } = useActiveProfile();
  const { data, isLoading } = useSummary(active?.id);
  if (!active) return null;

  if (isLoading && !data) {
    return (
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Skeleton width={40} height={30} />
        <Skeleton width={40} height={30} />
      </View>
    );
  }
  const current = data?.averages.currentPeriod;
  const annual = data?.averages.annual;
  const semLabel = current ? (compact ? 'Semestre' : titleCase(current.periodName)) : 'Semestre';

  return (
    <Pressable
      onPress={() => router.push('/notas')}
      accessibilityRole="button"
      accessibilityLabel={`Promedio del semestre ${fmtGrade(current?.value ?? null, current?.raw)}, promedio del año ${fmtGrade(annual?.value ?? null, annual?.raw)}. Ver calificaciones`}
      style={(s) => [{ flexDirection: 'row', alignItems: 'center', gap: compact ? 12 : 18, paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.md }, (s.pressed || (s as { hovered?: boolean }).hovered) && { backgroundColor: c.sunken }]}>
      <Figure label={semLabel} value={current?.value ?? null} raw={current?.raw ?? ''} />
      <View style={{ width: 1, height: 26, backgroundColor: c.line }} />
      <Figure label={`Año ${data?.year ?? ''}`.trim()} value={annual?.value ?? null} raw={annual?.raw ?? ''} />
    </Pressable>
  );
}
