import { Redirect, Stack } from 'expo-router';

import { useAuth } from '@/auth';
import { useTheme } from '@/theme/ThemeProvider';
import { FullScreenLoader } from '@/ui';

export default function AuthLayout() {
  const { c } = useTheme();
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <FullScreenLoader />;
  if (isSignedIn) return <Redirect href="/inicio" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'fade' }} />;
}
