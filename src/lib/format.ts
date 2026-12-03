/** Formatos chilenos: fechas DD-MM-YYYY, hora 24 h, miles con punto, pesos sin decimales. */

const pad = (n: number) => String(n).padStart(2, '0');

/** Divide 'YYYY-MM-DD[THH:MM[:SS]]' sin pasar por Date, para no mover la hora local del portal. */
export function parseParts(iso: string | null | undefined) {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(iso);
  if (!m) return null;
  return { y: +m[1], mo: +m[2], d: +m[3], h: m[4] ? +m[4] : null, mi: m[5] ? +m[5] : null, s: m[6] ? +m[6] : null };
}

export function toDate(iso: string | null | undefined): Date | null {
  const p = parseParts(iso);
  if (!p) return null;
  return new Date(p.y, p.mo - 1, p.d, p.h ?? 0, p.mi ?? 0, p.s ?? 0);
}

export function isoDate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fmtDate(iso: string | null | undefined, fallback = '—') {
  const p = parseParts(iso);
  return p ? `${pad(p.d)}-${pad(p.mo)}-${p.y}` : fallback;
}

/** Acepta 'HH:MM[:SS]' o un instante ISO. */
export function fmtTime(value: string | null | undefined, opts: { seconds?: boolean } = {}, fallback = '—') {
  if (!value) return fallback;
  const m = /(\d{2}):(\d{2})(?::(\d{2}))?/.exec(value);
  if (!m) return fallback;
  return opts.seconds ? `${m[1]}:${m[2]}:${m[3] ?? '00'}` : `${m[1]}:${m[2]}`;
}

export function fmtDateTime(iso: string | null | undefined, opts: { seconds?: boolean } = {}, fallback = '—') {
  const p = parseParts(iso);
  if (!p) return fallback;
  return p.h === null ? fmtDate(iso) : `${fmtDate(iso)} ${fmtTime(iso!.slice(11), opts)}`;
}

/** Marca de sistema (ISO con zona) mostrada en hora local del dispositivo. */
export function fmtInstant(iso: string | null | undefined, opts: { seconds?: boolean } = {}, fallback = '—') {
  if (!iso) return fallback;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return fallback;
  const date = `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}${opts.seconds ? `:${pad(d.getSeconds())}` : ''}`;
  return `${date} ${time}`;
}

export const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const WEEKDAYS_MIN = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export function fmtWeekday(iso: string | null | undefined) {
  const d = toDate(iso);
  return d ? WEEKDAYS[d.getDay()] : '';
}

/** "hoy", "ayer", "hace 3 días", o la fecha. */
export function fmtRelativeDay(iso: string | null | undefined) {
  const d = toDate(iso) ?? (iso ? new Date(iso) : null);
  if (!d || Number.isNaN(d.getTime())) return '—';
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const now = new Date();
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const days = Math.round((b - a) / 86400000);
  if (days === 0) return 'hoy';
  if (days === 1) return 'ayer';
  if (days === -1) return 'mañana';
  if (days > 1 && days < 7) return `hace ${days} días`;
  if (days < -1 && days > -7) return `en ${-days} días`;
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
}

export function fmtAgo(iso: string | null | undefined) {
  if (!iso) return 'nunca';
  const diff = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diff)) return 'nunca';
  const min = Math.round(diff / 60000);
  if (min < 1) return 'recién';
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  return fmtRelativeDay(iso);
}

/** 1234567.5 → "1.234.568" (o con decimales y coma si se piden). */
export function fmtNumber(value: number | null | undefined, decimals = 0, fallback = '—') {
  if (value === null || value === undefined || Number.isNaN(value)) return fallback;
  const fixed = Math.abs(value).toFixed(decimals);
  const [int, dec] = fixed.split('.');
  const withDots = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${value < 0 ? '-' : ''}${withDots}${dec ? `,${dec}` : ''}`;
}

/** Pesos chilenos: "$1.234.567". */
export function fmtCLP(value: number | null | undefined, fallback = '—') {
  if (value === null || value === undefined || Number.isNaN(value)) return fallback;
  return `${value < 0 ? '-' : ''}$${fmtNumber(Math.abs(Math.round(value)))}`;
}

/** Texto tipeado por el usuario → entero (acepta puntos de miles). */
export function parseIntCL(text: string): number | null {
  const digits = text.replace(/[^\d-]/g, '');
  if (!digits || digits === '-') return null;
  const n = parseInt(digits, 10);
  return Number.isNaN(n) ? null : n;
}

/** Nota chilena con coma: 6.1 → "6,1". */
export function fmtGrade(value: number | null | undefined, raw?: string | null) {
  if (value === null || value === undefined) return raw && raw.trim() ? raw.trim() : '—';
  return value.toFixed(1).replace('.', ',');
}

export const PASSING_GRADE = 4.0;
export const isRed = (value: number | null | undefined) => value !== null && value !== undefined && value < PASSING_GRADE;

/** RUN con puntos y guion a partir del usuario del portal (sin DV): 12345678 → "12.345.678". */
export function fmtRunBody(username: string) {
  const n = parseIntCL(username);
  return n === null ? username : fmtNumber(n);
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** "MARÍA JOSÉ PÉREZ SOTO" → "María José Pérez Soto" (el portal entrega todo en mayúsculas). */
export function titleCase(text: string) {
  const small = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'a', 'en']);
  return text
    .toLowerCase()
    .split(/(\s+|\(|\))/)
    .map((w, i) => (!w.trim() || (i > 0 && small.has(w)) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join('');
}
