import { config } from './config';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

type TokenGetter = () => Promise<string | null>;
let getToken: TokenGetter = async () => null;
let onUnauthorized: () => void = () => {};

/** El proveedor de sesión registra aquí cómo obtener el token. */
export function configureApiAuth(getter: TokenGetter, unauthorized: () => void) {
  getToken = getter;
  onUnauthorized = unauthorized;
}

export type Query = Record<string, string | number | boolean | null | undefined>;

function qs(query?: Query) {
  if (!query) return '';
  const parts: string[] = [];
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === '') continue;
    parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  }
  return parts.length ? `?${parts.join('&')}` : '';
}

async function request<T>(method: string, path: string, opts: { query?: Query; body?: unknown; auth?: boolean; signal?: AbortSignal } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (opts.auth !== false) {
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${config.apiUrl}${path}${qs(opts.query)}`, {
      method,
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: opts.signal,
    });
  } catch {
    throw new ApiError(0, 'network', 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo otra vez.');
  }

  if (res.status === 204) return undefined as T;
  let data: any = null;
  try {
    data = await res.json();
  } catch {}

  if (!res.ok) {
    if (res.status === 401 && opts.auth !== false) onUnauthorized();
    const err = data?.error;
    throw new ApiError(res.status, err?.code ?? 'unknown', err?.message ?? 'Algo falló en el servidor. Inténtalo de nuevo en un momento.');
  }
  return data as T;
}

export const api = {
  get: <T>(path: string, query?: Query, signal?: AbortSignal) => request<T>('GET', path, { query, signal }),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, { body: body ?? {} }),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, { body: body ?? {} }),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, { body: body ?? {} }),
  del: <T>(path: string, body?: unknown) => request<T>('DELETE', path, { body }),
  /** Rutas públicas (auth mock, config). */
  pub: {
    get: <T>(path: string, query?: Query) => request<T>('GET', path, { query, auth: false }),
    post: <T>(path: string, body?: unknown) => request<T>('POST', path, { body: body ?? {}, auth: false }),
  },
};

export function errorMessage(e: unknown, fallback = 'Algo salió mal. Inténtalo de nuevo.') {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error && e.message) return e.message;
  return fallback;
}
