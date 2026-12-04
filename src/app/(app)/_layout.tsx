import { Redirect, Stack, usePathname } from 'expo-router';
import { useEffect } from 'react';

import { useAuth } from '@/auth';
import { ActiveProfileProvider, useActiveProfile } from '@/data/ActiveProfile';
import { NameRequired } from '@/features/auth/NameRequired';
import { DeviceCalendarSync } from '@/features/DeviceCalendarSync';
import { NotificationWatcher } from '@/features/NotificationWatcher';
import { AutoUpdateCheck } from '@/features/UpdatePrompt';
import { AppShell } from '@/shell/AppShell';
import { useTheme } from '@/theme/ThemeProvider';
import { FullScreenLoader } from '@/ui';
import { refreshWidget } from '@/widget/register';

/** Sin alumnos todavía, las secciones de datos llevan a agregar el primero. */
const NEEDS_PROFILE = ['/inicio', '/semana', '/rendimiento', '/notas', '/hoja-de-vida', '/atrasos', '/comunicaciones', '/calendario'];

function Gate() {
  const { c } = useTheme();
  const pathname = usePathname();
  const { profiles, isLoading } = useActiveProfile();
  // El widget de Android se pone al día cada vez que se abre la app.
  useEffect(() => {
    void refreshWidget();
  }, [profiles.length]);
  if (isLoading && !profiles.length) return <FullScreenLoader label="Abriendo tu libreta" />;
  if (!profiles.length && NEEDS_PROFILE.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return <Redirect href="/alumnos" />;
  return (
    <AppShell>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'fade', animationDuration: 160 }} />
      <NotificationWatcher />
      <DeviceCalendarSync />
      <AutoUpdateCheck />
    </AppShell>
  );
}

export default function AppLayout() {
  const { isLoaded, isSignedIn, user } = useAuth();
  if (!isLoaded) return <FullScreenLoader />;
  if (!isSignedIn) return <Redirect href="/ingresar" />;
  // Primer ingreso: sin nombre y apellido no se entra a la app.
  if (!user?.firstName.trim() || !user.lastName.trim()) return <NameRequired />;
  return (
    <ActiveProfileProvider>
      <Gate />
    </ActiveProfileProvider>
  );
}
