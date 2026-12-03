import { FlexWidget, TextWidget } from 'react-native-android-widget';

import type { WidgetData } from '@/data/types';
import { fmtGrade } from '@/lib/format';
import { palettes, type Palette } from '@/theme/tokens';

type Hex = `#${string}`;
const hex = (v: string) => v as Hex;
const WEEKDAY = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

function when(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number) as [number, number, number];
  const day = new Date(y, m - 1, d);
  const today = new Date();
  const diff = Math.round((day.getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 86_400_000);
  if (diff === 0) return 'hoy';
  if (diff === 1) return 'mañana';
  return `${WEEKDAY[day.getDay()]} ${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}`;
}

function Body({ p, data, signedIn }: { p: Palette; data: WidgetData | null; signedIn: boolean }) {
  const items = data?.items.slice(0, 2) ?? [];
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{ height: 'match_parent', width: 'match_parent', backgroundColor: hex(p.surface), borderRadius: 16, borderWidth: 1, borderColor: hex(p.line), padding: 14, flexDirection: 'column', justifyContent: 'space-between' }}>
      <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between', width: 'match_parent' }}>
        <TextWidget text="Betel+" style={{ fontSize: 13, fontWeight: '700', color: hex(p.blue) }} />
        {data ? <TextWidget text={`Actualizado ${data.updatedAt.slice(11, 16)}`} style={{ fontSize: 11, color: hex(p.inkFaint) }} /> : null}
      </FlexWidget>
      {!signedIn ? (
        <TextWidget text="Entra a Betel+ para ver aquí las notas y la próxima prueba." style={{ fontSize: 13, color: hex(p.inkSoft) }} />
      ) : !items.length ? (
        <TextWidget text="Sin datos todavía. Abre la app para sincronizar." style={{ fontSize: 13, color: hex(p.inkSoft) }} />
      ) : (
        <FlexWidget style={{ flexDirection: 'column', width: 'match_parent' }}>
          {items.map((it, i) => (
            <FlexWidget key={it.profileId} style={{ flexDirection: 'row', alignItems: 'center', width: 'match_parent', marginTop: i ? 8 : 4 }}>
              <TextWidget
                text={it.average === null ? '—' : fmtGrade(it.average, it.averageRaw)}
                style={{ fontSize: 26, fontWeight: '700', fontFamily: 'serif', color: hex(it.average !== null && it.average < 4 ? p.red : p.blue), marginRight: 12 }}
              />
              <FlexWidget style={{ flexDirection: 'column', flex: 1 }}>
                <TextWidget text={it.unread ? `${it.alias} · ${it.unread} sin leer` : it.alias} style={{ fontSize: 14, fontWeight: '600', color: hex(p.ink) }} maxLines={1} truncate="END" />
                <TextWidget
                  text={it.nextEvaluation ? `${it.nextEvaluation.title} · ${when(it.nextEvaluation.startsAt)}` : 'Sin evaluaciones próximas'}
                  style={{ fontSize: 12, color: hex(it.nextEvaluation ? p.inkSoft : p.inkFaint) }}
                  maxLines={1}
                  truncate="END"
                />
              </FlexWidget>
            </FlexWidget>
          ))}
        </FlexWidget>
      )}
    </FlexWidget>
  );
}

/** Widget de pantalla de inicio: promedio, próxima evaluación y comunicaciones sin leer de hasta dos alumnos. */
export function BetelWidget({ data, signedIn }: { data: WidgetData | null; signedIn: boolean }) {
  return { light: <Body p={palettes.light} data={data} signedIn={signedIn} />, dark: <Body p={palettes.dark} data={data} signedIn={signedIn} /> };
}

export const WIDGET_NAME = 'BetelResumen';
