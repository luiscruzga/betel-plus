import { useWindowDimensions } from 'react-native';

import { breakpoints } from '@/theme/tokens';

/** Tres composiciones: teléfono (barra inferior), tablet (riel angosto), escritorio (barra lateral). */
export function useLayout() {
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= breakpoints.desktop;
  const isTablet = !isDesktop && width >= breakpoints.tablet;
  return { width, height, isDesktop, isTablet, isPhone: !isDesktop && !isTablet, isWide: isDesktop || isTablet };
}
