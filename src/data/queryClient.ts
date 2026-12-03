import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/lib/api';
import { KEYS } from '@/lib/storage';

/**
 * Lo último sincronizado se pinta al instante desde disco y se refresca en segundo plano:
 * la app abre rápido aunque la señal sea mala.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 1000 * 60 * 60 * 24 * 3,
      refetchOnWindowFocus: true,
      retry: (count, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
    },
  },
});

export const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: KEYS.queryCache, throttleTime: 1500 });

/** No se guardan en disco las respuestas con datos de administración ni los detalles en vivo. */
export const shouldPersist = (queryKey: readonly unknown[]) => queryKey[0] !== 'admin' && queryKey[0] !== 'gradeDetail';
