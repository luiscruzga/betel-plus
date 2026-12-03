import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { BigGrade } from '@/features/landing/parts';
import { useTheme } from '@/theme/ThemeProvider';
import { Button, T } from '@/ui';

export default function NotFound() {
  const { c } = useTheme();
  const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
      <BigGrade text="1,0" size={148} red circled />
      <T v="h1" center accessibilityRole="header">
        Esta página no existe
      </T>
      <T color="inkSoft" center style={{ maxWidth: 380 }}>
        El enlace está mal escrito o la página cambió de lugar. La nota es para el enlace, no para ti.
      </T>
      <Button label="Volver al inicio" onPress={() => router.replace('/')} style={{ marginTop: 8 }} />
    </View>
  );
}
