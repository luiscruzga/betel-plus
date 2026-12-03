import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { KEYS, kv } from '@/lib/storage';

import { useProfiles } from './hooks';
import type { Profile } from './types';

type ActiveProfileValue = {
  profiles: Profile[];
  active: Profile | null;
  isLoading: boolean;
  error: unknown;
  refetch: () => void;
  setActive: (id: string) => void;
};

const Ctx = createContext<ActiveProfileValue | null>(null);

/** Alumno que se está mirando. Cambiarlo no recarga nada: cada perfil tiene su propia caché. */
export function ActiveProfileProvider({ children }: { children: ReactNode }) {
  const { data, isLoading, error, refetch } = useProfiles();
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    kv.get<string | null>(KEYS.activeProfile, null).then(setActiveId);
  }, []);

  const setActive = useCallback((id: string) => {
    setActiveId(id);
    kv.set(KEYS.activeProfile, id);
  }, []);

  const value = useMemo(() => {
    const profiles = data ?? [];
    return { profiles, active: profiles.find((x) => x.id === activeId) ?? profiles[0] ?? null, isLoading, error, refetch: () => void refetch(), setActive };
  }, [activeId, data, error, isLoading, refetch, setActive]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useActiveProfile() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useActiveProfile debe usarse dentro de ActiveProfileProvider');
  return ctx;
}
