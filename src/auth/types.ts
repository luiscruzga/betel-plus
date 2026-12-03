export type AuthUser = { id: string; schoolHost: string; username: string; firstName: string; lastName: string; avatarUrl: string | null };

export type PortalCredentials = { schoolHost: string; username: string; password: string };

export type AuthContextValue = {
  isLoaded: boolean;
  isSignedIn: boolean;
  user: AuthUser | null;
  /** Entra con las credenciales del portal Betel. La primera vez crea la cuenta y su primer alumno. */
  signIn: (credentials: PortalCredentials) => Promise<void>;
  updateProfile: (input: { firstName: string; lastName: string }) => Promise<void>;
  /** Acepta una URL remota (avatar predefinido) o un data URI (foto elegida). */
  setAvatar: (uri: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Borra la cuenta de Betel+ con todos sus alumnos y datos guardados. No toca el portal. */
  deleteAccount: () => Promise<void>;
  getToken: () => Promise<string | null>;
};
