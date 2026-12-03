import { registerWidgetTaskHandler, requestWidgetUpdate, type WidgetTaskHandler } from 'react-native-android-widget';

import { BetelWidget, WIDGET_NAME } from './BetelWidget';
import { loadWidgetData } from './data';

const handler: WidgetTaskHandler = async ({ widgetAction, renderWidget }) => {
  if (widgetAction === 'WIDGET_DELETED') return;
  const { data, signedIn } = await loadWidgetData();
  renderWidget(BetelWidget({ data, signedIn }));
};

registerWidgetTaskHandler(handler);

/** Refresca los widgets puestos en la pantalla de inicio (al abrir la app o en el sondeo en segundo plano). */
export async function refreshWidget(): Promise<void> {
  try {
    await requestWidgetUpdate({
      widgetName: WIDGET_NAME,
      renderWidget: async () => {
        const { data, signedIn } = await loadWidgetData();
        return BetelWidget({ data, signedIn });
      },
    });
  } catch {
    // Sin widgets agregados o sin soporte: no hay nada que refrescar.
  }
}
