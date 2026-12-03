import { SlidersHorizontal, X } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { Button, Dialog, useLayout } from '@/ui';

/** Barra de filtros: en línea en pantallas anchas; en teléfonos, un botón que abre una hoja. */
export function FilterBar({ primary, children, active, onReset }: { primary?: ReactNode; children: ReactNode; active: number; onReset: () => void }) {
  const { isPhone } = useLayout();
  const [open, setOpen] = useState(false);
  if (isPhone) {
    return (
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}>{primary}</View>
          <Button label={active ? `Filtros (${active})` : 'Filtros'} icon={SlidersHorizontal} variant="secondary" onPress={() => setOpen(true)} />
        </View>
        <Dialog
          visible={open}
          onClose={() => setOpen(false)}
          title="Filtros"
          footer={
            <>
              <Button label="Limpiar" variant="ghost" onPress={onReset} disabled={!active} />
              <Button label="Ver resultados" onPress={() => setOpen(false)} />
            </>
          }>
          {children}
        </Dialog>
      </View>
    );
  }
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
      {primary ? <View style={{ flexGrow: 1, flexBasis: 220, maxWidth: 340 }}>{primary}</View> : null}
      {children}
      {active ? <Button label="Limpiar filtros" icon={X} variant="ghost" size="sm" onPress={onReset} style={{ marginBottom: 6 }} /> : null}
    </View>
  );
}
