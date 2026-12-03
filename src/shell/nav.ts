import { AlarmClock, CalendarCheck, CalendarDays, ClipboardList, Goal, House, Mail, NotebookPen, Settings, ShieldCheck, UserRound, Users, type LucideIcon } from 'lucide-react-native';

export type NavItem = { href: string; label: string; short: string; icon: LucideIcon; group: 'alumno' | 'cuenta'; adminOnly?: boolean; tab?: boolean };

/** Los nombres de las secciones son los del portal Betel, para que el apoderado no tenga que reaprender nada. */
export const navItems: NavItem[] = [
  { href: '/inicio', label: 'Inicio', short: 'Inicio', icon: House, group: 'alumno', tab: true },
  { href: '/semana', label: 'Mi semana', short: 'Semana', icon: CalendarCheck, group: 'alumno' },
  { href: '/notas', label: 'Calificaciones', short: 'Notas', icon: NotebookPen, group: 'alumno', tab: true },
  { href: '/rendimiento', label: 'Rendimiento y metas', short: 'Metas', icon: Goal, group: 'alumno' },
  { href: '/hoja-de-vida', label: 'Hoja de vida', short: 'Hoja de vida', icon: ClipboardList, group: 'alumno', tab: true },
  { href: '/atrasos', label: 'Atrasos', short: 'Atrasos', icon: AlarmClock, group: 'alumno' },
  { href: '/comunicaciones', label: 'Comunicaciones', short: 'Mensajes', icon: Mail, group: 'alumno', tab: true },
  { href: '/calendario', label: 'Calendario', short: 'Calendario', icon: CalendarDays, group: 'alumno' },
  { href: '/alumnos', label: 'Alumnos', short: 'Alumnos', icon: Users, group: 'cuenta' },
  { href: '/cuenta', label: 'Mi cuenta', short: 'Cuenta', icon: UserRound, group: 'cuenta' },
  { href: '/ajustes', label: 'Ajustes', short: 'Ajustes', icon: Settings, group: 'cuenta' },
  { href: '/admin', label: 'Administración', short: 'Admin', icon: ShieldCheck, group: 'cuenta', adminOnly: true },
];

export const routeForKind: Record<string, string> = { grade: '/notas', annotation: '/hoja-de-vida', tardy: '/atrasos', message: '/comunicaciones', event: '/calendario', system: '/notificaciones', digest: '/semana' };
