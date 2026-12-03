import * as Print from 'expo-print';

/** Abre el diálogo de impresión del sistema; desde ahí se guarda como PDF o se comparte. */
export async function printHtml(html: string): Promise<void> {
  await Print.printAsync({ html });
}
