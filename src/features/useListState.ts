import { useCallback, useState } from 'react';

import type { SortState } from '@/ui';

/** Estado de una lista paginada: página, tamaño, orden y filtros. Cambiar un filtro vuelve a la página 1. */
export function useListState<F extends Record<string, string | number | boolean | null>>(initial: { sort: SortState; filters: F; pageSize?: number }) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeRaw] = useState(initial.pageSize ?? 20);
  const [sort, setSortRaw] = useState<SortState>(initial.sort);
  const [filters, setFilters] = useState<F>(initial.filters);

  const setFilter = useCallback(<K extends keyof F>(key: K, value: F[K]) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  }, []);
  const patchFilters = useCallback((patch: Partial<F>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  }, []);
  const reset = useCallback(() => {
    setFilters(initial.filters);
    setPage(1);
    // Los filtros iniciales son constantes de la pantalla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const setSort = useCallback((s: SortState) => {
    setSortRaw(s);
    setPage(1);
  }, []);
  const setPageSize = useCallback((n: number) => {
    setPageSizeRaw(n);
    setPage(1);
  }, []);

  const activeFilters = Object.entries(filters).filter(([k, v]) => v !== null && v !== '' && v !== false && v !== initial.filters[k]).length;

  return { page, setPage, pageSize, setPageSize, sort, setSort, filters, setFilter, patchFilters, reset, activeFilters, query: { ...filters, page, pageSize, sort: sort.key, order: sort.order } };
}

/** Espera a que el usuario deje de escribir antes de consultar. */
export { useDebounced } from './useDebounced';
