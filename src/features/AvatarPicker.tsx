import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Check, ImagePlus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { avatarGroups, avatarPresets, Button, Dialog, Segmented, T, useFeedback } from '@/ui';

/** Galería de avatares ilustrados y opción de subir una foto propia. */
export function AvatarPicker({ visible, onClose, current, onPick, allowUpload = true, title = 'Elegir avatar' }: { visible: boolean; onClose: () => void; current?: string | null; onPick: (uri: string) => Promise<void> | void; allowUpload?: boolean; title?: string }) {
  const { c } = useTheme();
  const { toast } = useFeedback();
  const [group, setGroup] = useState(avatarGroups[0]);
  const [busy, setBusy] = useState<string | null>(null);

  const pick = async (uri: string) => {
    setBusy(uri);
    try {
      await onPick(uri);
      onClose();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No pudimos guardar el avatar.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const upload = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7, base64: true });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    await pick(asset.base64 ? `data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}` : asset.uri);
  };

  return (
    <Dialog visible={visible} onClose={onClose} title={title} subtitle="Ilustraciones libres de DiceBear." width={560} footer={allowUpload ? <Button label="Subir una foto" icon={ImagePlus} variant="secondary" onPress={upload} loading={busy !== null && !busy.startsWith('http')} /> : undefined}>
      <Segmented options={avatarGroups.map((g) => ({ value: g, label: g }))} value={group} onChange={setGroup} style={{ flexWrap: 'wrap' }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {avatarPresets
          .filter((a) => a.group === group)
          .map((a) => {
            const on = a.url === current;
            return (
              <Pressable key={a.id} onPress={() => pick(a.url)} disabled={busy !== null} accessibilityRole="button" accessibilityLabel={`Avatar ${a.id.split(':')[1]}`} accessibilityState={{ selected: on }} style={(s) => [{ width: 72, height: 72, borderRadius: 36, borderWidth: 2, borderColor: on ? c.blue : 'transparent', padding: 2, opacity: busy && busy !== a.url ? 0.5 : 1 }, (s.pressed || (s as { hovered?: boolean }).hovered) && { borderColor: c.inkFaint, transform: [{ scale: 1.05 }] }]}>
                <Image source={{ uri: a.url }} style={{ flex: 1, borderRadius: 34, backgroundColor: c.sunken }} contentFit="cover" transition={150} cachePolicy="memory-disk" />
                {on ? (
                  <View style={{ position: 'absolute', right: -2, bottom: -2, width: 22, height: 22, borderRadius: 11, backgroundColor: c.blue, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: c.surface }}>
                    <Check size={12} color={c.onBlue} strokeWidth={3} />
                  </View>
                ) : null}
              </Pressable>
            );
          })}
      </View>
      <T v="small" color="inkFaint">
        Toca una ilustración para usarla de inmediato.
      </T>
    </Dialog>
  );
}
