import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import type { Me, User } from '@/data/types';
import { api, ApiError, configureApiAuth } from '@/lib/api';
import { KEYS, secret } from '@/lib/storage';

import { AuthContext } from './context';
import type { AuthContextValue, AuthUser } from './types';

export { useAuth } from './context';
export type { AuthUser, PortalCredentials } from './types';

type Session = { token: string; user: User };

const toAuthUser = (u: User): AuthUser => ({ id: u.id, schoolHost: u.schoolHost, username: u.username, firstName: u.firstName, lastName: u.lastName, avatarUrl: u.avatarUrl });

/**
 * Sesión de Betel+. Se entra con el colegio, el usuario y la clave del portal Betel: la API los valida
 * contra el portal y entrega un token propio, que es lo único que guarda el dispositivo (nunca la clave).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [isLoaded, setLoaded] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const token = useRef<string | null>(null);

  const clear = useCallback(async () => {
    token.current = null;
    setUser(null);
    await secret.remove(KEYS.sessionToken);
    qc.clear();
  }, [qc]);

  useEffect(() => {
    configureApiAuth(async () => token.current, () => void clear());
    (async () => {
      const saved = await secret.get(KEYS.sessionToken);
      if (saved) {
        token.current = saved;
        try {
          const me = await api.get<Me>('/v1/me');
          setUser(toAuthUser(me.user));
        } catch (e) {
          // Sin conexión se conserva la sesión (la app muestra lo guardado); con un 401 se pide ingresar otra vez.
          if (e instanceof ApiError && e.status === 0) {
            const cached = await secret.get(KEYS.sessionUser);
            if (cached) setUser(JSON.parse(cached) as AuthUser);
            else token.current = null;
          } else {
            token.current = null;
          }
        }
      }
      setLoaded(true);
    })();
  }, [clear]);

  const remember = useCallback((next: AuthUser) => {
    setUser(next);
    void secret.set(KEYS.sessionUser, JSON.stringify(next));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      isLoaded,
      isSignedIn: !!user,
      user,
      async signIn(credentials) {
        const session = await api.pub.post<Session>('/v1/auth/sign-in', credentials);
        token.current = session.token;
        await secret.set(KEYS.sessionToken, session.token);
        remember(toAuthUser(session.user));
      },
      async updateProfile(input) {
        remember(toAuthUser(await api.patch<User>('/v1/me', input)));
        qc.invalidateQueries({ queryKey: ['me'] });
      },
      async setAvatar(uri) {
        remember(toAuthUser(await api.patch<User>('/v1/me', { avatarUrl: uri })));
        qc.invalidateQueries({ queryKey: ['me'] });
      },
      async signOut() {
        await api.post('/v1/auth/sign-out').catch(() => {});
        await secret.remove(KEYS.sessionUser);
        await clear();
      },
      async deleteAccount() {
        await api.del('/v1/me');
        await secret.remove(KEYS.sessionUser);
        await clear();
      },
      getToken: async () => token.current,
    }),
    [clear, isLoaded, qc, remember, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
