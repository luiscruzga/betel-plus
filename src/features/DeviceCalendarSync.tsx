import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { fetchCalendarItems } from '@/data/hooks';
import { deviceCalendarSupported, syncAllDeviceCalendars } from '@/services/deviceCalendar';

/** Cada cuánto, como mínimo, se vuelve a copiar al calendario del teléfono al abrir la app. */
const EVERY_MS = 30 * 60 * 1000;

/** Mantiene al día el calendario del teléfono de los alumnos que lo activaron: al abrir la app y al volver a ella. */
export function DeviceCalendarSync() {
  const qc = useQueryClient();
  useEffect(() => {
    if (!deviceCalendarSupported) return;
    const run = () => void syncAllDeviceCalendars(fetchCalendarItems, EVERY_MS).then(() => qc.invalidateQueries({ queryKey: ['deviceCalendar'] }));
    run();
    const sub = AppState.addEventListener('change', (state) => state === 'active' && run());
    return () => sub.remove();
  }, [qc]);
  return null;
}
