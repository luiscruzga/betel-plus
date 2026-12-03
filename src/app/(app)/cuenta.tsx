import { useRouter } from 'expo-router';
import { Camera, LogOut, ShieldCheck, Trash2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useAuth } from '@/auth';
import { useMe } from '@/data/hooks';
import { AvatarPicker } from '@/features/AvatarPicker';
import { errorMessage } from '@/lib/api';
import { fmtInstant, fmtRunBody } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { Avatar, Button, Divider, Field, Screen, SectionTitle, T, Tag, useFeedback } from '@/ui';

const ROLE_LABEL = { admin: 'Administrador', user: 'Apoderado', viewer: 'Solo lectura' } as const;

export default function AccountScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const { user, updateProfile, setAvatar, signOut, deleteAccount } = useAuth();
  const { data: me } = useMe();
  const { confirm, toast } = useFeedback();
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [saving, setSaving] = useState(false);
  const [picking, setPicking] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setFirstName(user?.firstName ?? '');
    setLastName(user?.lastName ?? '');
  }, [user?.firstName, user?.lastName]);

  if (!user) return null;
  const dirty = firstName.trim() !== user.firstName || lastName.trim() !== user.lastName;
  const school = user.schoolHost === 'demo' ? 'Colegio de demostración' : `www.${user.schoolHost}.betelcolegios.cl`;

  const save = async () => {
    setSaving(true);
    try {
      await updateProfile({ firstName: firstName.trim(), lastName: lastName.trim() });
      toast('Datos guardados.', 'success');
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setSaving(false);
    }
  };

  const leave = async () => {
    const ok = await confirm({ title: '¿Cerrar sesión?', message: 'Tus alumnos y su historial quedan guardados. Para volver a entrar necesitarás el usuario y la clave del portal.', confirmLabel: 'Cerrar sesión' });
    if (!ok) return;
    await signOut();
    router.replace('/ingresar');
  };

  const remove = async () => {
    const ok = await confirm({
      title: '¿Borrar tu cuenta de Betel+?',
      message: 'Se eliminan de Betel+ todos tus alumnos, sus notas guardadas, las notificaciones y la clave del portal que teníamos cifrada. En el portal del colegio no cambia nada. Esto no se puede deshacer.',
      confirmLabel: 'Borrar mi cuenta',
      tone: 'danger',
    });
    if (!ok) return;
    setDeleting(true);
    try {
      await deleteAccount();
      router.replace('/');
    } catch (e) {
      toast(errorMessage(e), 'error');
      setDeleting(false);
    }
  };

  return (
    <Screen title="Mi cuenta" subtitle="Cómo te ves en Betel+. Tu usuario y tu clave son los del portal del colegio." maxWidth={720}>
      <View style={{ flexDirection: 'row', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
        <Pressable onPress={() => setPicking(true)} accessibilityRole="button" accessibilityLabel="Cambiar avatar">
          <Avatar uri={user.avatarUrl} name={`${user.firstName} ${user.lastName}`.trim() || 'Betel'} size={104} ring />
          <View style={{ position: 'absolute', right: 0, bottom: 0, width: 34, height: 34, borderRadius: 17, backgroundColor: c.blue, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: c.bg }}>
            <Camera size={15} color={c.onBlue} />
          </View>
        </Pressable>
        <View style={{ flex: 1, minWidth: 200, gap: 4 }}>
          <T v="h1" numberOfLines={2}>
            {`${user.firstName} ${user.lastName}`.trim() || 'Apoderado'}
          </T>
          <T color="inkSoft" tabular selectable>
            RUN {fmtRunBody(user.username)} · {school}
          </T>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>{me ? <Tag label={ROLE_LABEL[me.user.role]} tone={me.user.role === 'admin' ? 'red' : 'blue'} icon={ShieldCheck} /> : null}</View>
        </View>
      </View>

      <View style={{ gap: 14 }}>
        <SectionTitle title="Tus datos" hint="Opcionales. Sirven para saludarte y para que un administrador te reconozca." />
        <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap' }}>
          <Field label="Nombre" kind="name" value={firstName} onChangeText={setFirstName} maxLength={60} containerStyle={{ flexGrow: 1, flexBasis: 220 }} />
          <Field label="Apellido" kind="name" autoComplete="family-name" textContentType="familyName" value={lastName} onChangeText={setLastName} maxLength={60} containerStyle={{ flexGrow: 1, flexBasis: 220 }} />
        </View>
        <View style={{ flexDirection: 'row' }}>
          <Button label="Guardar cambios" onPress={save} loading={saving} disabled={!dirty} />
        </View>
      </View>

      <Divider />

      <View style={{ gap: 14 }}>
        <SectionTitle title="Sesión" hint={me ? `Usas Betel+ desde el ${fmtInstant(me.user.createdAt)}. La clave se cambia en el portal del colegio; al cambiarla, vuelve a ingresar aquí con la nueva.` : undefined} />
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          <Button label="Cerrar sesión" icon={LogOut} variant="secondary" onPress={leave} />
          <Button label="Borrar mi cuenta" icon={Trash2} variant="danger" onPress={remove} loading={deleting} />
        </View>
      </View>

      <AvatarPicker visible={picking} onClose={() => setPicking(false)} current={user.avatarUrl} onPick={setAvatar} />
    </Screen>
  );
}
