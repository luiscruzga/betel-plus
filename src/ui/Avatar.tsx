import { Image } from 'expo-image';
import { View } from 'react-native';

import { initials } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, profileColors } from '@/theme/tokens';

import { T } from './Text';

/** Foto o ilustración; si no hay, iniciales sobre el color del perfil. */
export function Avatar({ uri, name, size = 40, colorKey, ring }: { uri?: string | null; name: string; size?: number; colorKey?: string; ring?: boolean }) {
  const { c, name: theme } = useTheme();
  const tint = colorKey && profileColors[colorKey] ? profileColors[colorKey][theme] : c.blue;
  return (
    <View
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: uri ? c.sunken : tint, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: ring ? 2 : 0, borderColor: tint }}
      accessibilityLabel={`Avatar de ${name}`}
      accessibilityRole="image">
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size }} contentFit="cover" transition={160} cachePolicy="memory-disk" />
      ) : (
        <T style={{ fontFamily: fonts.bodyBold, fontSize: size * 0.38, lineHeight: size * 0.5, color: c.bg }}>{initials(name)}</T>
      )}
    </View>
  );
}
