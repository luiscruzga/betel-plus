import { Lightbulb } from 'lucide-react-native';
import { View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { T } from '@/ui';

/** Frases de lectura rápida que acompañan a un gráfico ("4 de 11 atrasos fueron un miércoles"). */
export function InsightList({ items }: { items: string[] }) {
  const { c } = useTheme();
  if (!items.length) return null;
  return (
    <View style={{ gap: 10 }}>
      {items.map((t) => (
        <View key={t} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
          <Lightbulb size={16} color={c.amber} strokeWidth={1.9} style={{ marginTop: 2 }} />
          <T style={{ flex: 1 }}>{t}</T>
        </View>
      ))}
    </View>
  );
}

/** Barras divergentes por mes: positivas hacia arriba (verde), negativas hacia abajo (rojo). */
export function KindByMonth({ data, labels }: { data: { month: string; positive: number; negative: number }[]; labels: string[] }) {
  const { c } = useTheme();
  const max = Math.max(1, ...data.map((d) => Math.max(d.positive, d.negative)));
  const H = 44;
  return (
    <View accessibilityLabel={`Anotaciones por mes: ${data.map((d, i) => `${labels[i]} ${d.positive} positivas y ${d.negative} negativas`).join('; ')}`}>
      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'stretch' }}>
        {data.map((d, i) => (
          <View key={d.month} style={{ flex: 1, alignItems: 'center', minWidth: 18 }}>
            <View style={{ height: H, justifyContent: 'flex-end', width: '70%' }}>
              {d.positive ? <View style={{ height: Math.max(3, (d.positive / max) * H), backgroundColor: c.green, borderTopLeftRadius: 3, borderTopRightRadius: 3 }} /> : null}
            </View>
            <View style={{ height: 1, backgroundColor: c.line, alignSelf: 'stretch' }} />
            <View style={{ height: H, justifyContent: 'flex-start', width: '70%' }}>
              {d.negative ? <View style={{ height: Math.max(3, (d.negative / max) * H), backgroundColor: c.red, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 }} /> : null}
            </View>
            <T v="label" color="inkFaint" style={{ marginTop: 4 }}>
              {labels[i]}
            </T>
          </View>
        ))}
      </View>
    </View>
  );
}
