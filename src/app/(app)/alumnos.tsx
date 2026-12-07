import { useLocalSearchParams, useRouter } from 'expo-router';
import { KeyRound, MapPin, Pencil, Plus, RefreshCw, Trash2, TriangleAlert, UserRound } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { useActiveProfile } from '@/data/ActiveProfile';
import { useAuth } from '@/auth';
import { useCreateProfile, useDeleteProfile, useSyncProfile, useUpdateProfile } from '@/data/hooks';
import type { Profile } from '@/data/types';
import { AvatarPicker } from '@/features/AvatarPicker';
import { useSyncAll } from '@/features/SyncButton';
import { emptyPortalForm, PortalFields, portalHost, portalPassword, validatePortalForm } from '@/features/PortalFields';
import { errorMessage } from '@/lib/api';
import { fmtAgo, fmtRunBody, titleCase } from '@/lib/format';
import { getCurrentCoords } from '@/services/location';
import { useTheme } from '@/theme/ThemeProvider';
import { profileColors, radius } from '@/theme/tokens';
import { Avatar, Button, Dialog, EmptyState, Field, IconButton, Screen, Sheet, T, Tag, useFeedback } from '@/ui';

function ColorPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { c, name } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <T v="label" color="inkSoft">
        Color
      </T>
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }} accessibilityRole="radiogroup">
        {Object.entries(profileColors).map(([key, col]) => (
          <Pressable key={key} onPress={() => onChange(key)} accessibilityRole="radio" accessibilityLabel={col.label} accessibilityState={{ selected: value === key }} style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: value === key ? c.ink : 'transparent', padding: 3 }}>
            <View style={{ flex: 1, borderRadius: 14, backgroundColor: col[name] }} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function AddProfileDialog({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { toast } = useFeedback();
  const { setActive } = useActiveProfile();
  const create = useCreateProfile();
  const [form, setForm] = useState(emptyPortalForm);
  const [alias, setAlias] = useState('');
  const [color, setColor] = useState('azul');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) setError(null);
  }, [visible]);

  const submit = async () => {
    const invalid = validatePortalForm(form);
    if (invalid) return setError(invalid);
    setError(null);
    try {
      const profile = await create.mutateAsync({ schoolHost: portalHost(form), username: form.username, password: portalPassword(form), alias: alias.trim() || undefined, color });
      setActive(profile.id);
      toast(`${profile.alias} quedó agregado. Estamos trayendo sus datos.`, 'success');
      setForm(emptyPortalForm);
      setAlias('');
      onClose();
    } catch (e) {
      setError(errorMessage(e, 'No pudimos entrar al portal con esos datos.'));
    }
  };

  return (
    <Dialog
      visible={visible}
      onClose={onClose}
      title="Agregar otro alumno"
      subtitle="Con su usuario y clave del portal. Queda guardado en tu cuenta para cambiar entre alumnos sin volver a ingresar."
      footer={
        <>
          <Button label="Cancelar" variant="secondary" onPress={onClose} />
          <Button label="Conectar con el portal" onPress={submit} loading={create.isPending} />
        </>
      }>
      <PortalFields form={form} onChange={setForm} onSubmit={submit} error={error} />
      <Field label="Nombre para mostrar (opcional)" kind="name" value={alias} onChangeText={setAlias} placeholder="Por ejemplo: Dani" maxLength={40} />
      <ColorPicker value={color} onChange={setColor} />
    </Dialog>
  );
}

function EditProfileDialog({ profile, onClose }: { profile: Profile | null; onClose: () => void }) {
  const { toast } = useFeedback();
  const update = useUpdateProfile();
  const [alias, setAlias] = useState('');
  const [color, setColor] = useState('azul');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setAlias(profile.alias);
      setColor(profile.color);
      setPassword('');
      setError(null);
    }
  }, [profile]);

  const save = async () => {
    if (!profile) return;
    if (!alias.trim()) return setError('El nombre no puede quedar vacío.');
    try {
      await update.mutateAsync({ id: profile.id, alias: alias.trim(), color, ...(password ? { password } : {}) });
      toast('Cambios guardados.', 'success');
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <Dialog
      visible={!!profile}
      onClose={onClose}
      title="Editar alumno"
      subtitle={profile ? `${titleCase(profile.studentName)} · RUN ${fmtRunBody(profile.username)}` : undefined}
      footer={
        <>
          <Button label="Cancelar" variant="secondary" onPress={onClose} />
          <Button label="Guardar" onPress={save} loading={update.isPending} />
        </>
      }>
      <Field label="Nombre para mostrar" kind="name" value={alias} onChangeText={setAlias} maxLength={40} />
      <ColorPicker value={color} onChange={setColor} />
      <Field label="Clave del portal" kind="password" icon={KeyRound} value={password} onChangeText={setPassword} autoComplete="off" placeholder="Dejar en blanco para no cambiarla" hint="Actualízala aquí si la cambiaste en el portal." />
      {error ? (
        <T v="small" color="red" accessibilityLiveRegion="polite">
          {error}
        </T>
      ) : null}
    </Dialog>
  );
}

function ProfileCard({ profile, active, index, onEdit, onAvatar }: { profile: Profile; active: boolean; index: number; onEdit: () => void; onAvatar: () => void }) {
  const { c } = useTheme();
  const { confirm, toast } = useFeedback();
  const { setActive } = useActiveProfile();
  const sync = useSyncProfile();
  const update = useUpdateProfile();
  const remove = useDeleteProfile();
  const [locating, setLocating] = useState(false);
  const { user } = useAuth();
  // El alumno con que se ingresó es la identidad de la cuenta: no se quita desde aquí.
  const isLogin = !!user && profile.schoolHost === user.schoolHost && profile.username === user.username;

  const del = async () => {
    const ok = await confirm({ title: `¿Quitar a ${profile.alias}?`, message: 'Se borran de Betel+ sus notas, anotaciones y notificaciones guardadas. En el portal del colegio no cambia nada y puedes volver a agregarlo cuando quieras.', confirmLabel: 'Quitar alumno', tone: 'danger' });
    if (!ok) return;
    try {
      await remove.mutateAsync(profile.id);
      toast(`${profile.alias} fue quitado.`, 'success');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const doSync = async () => {
    try {
      await sync.mutateAsync(profile.id);
      toast(`${profile.alias} sincronizado.`, 'success');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const markSchool = async () => {
    const ok = await confirm({ title: 'Marcar la ubicación del colegio', message: 'Usaremos tu ubicación actual como la del colegio. Hazlo cuando estés en la puerta: así el inicio te dirá cuánto falta para llegar.', confirmLabel: 'Usar mi ubicación' });
    if (!ok) return;
    setLocating(true);
    try {
      const here = await getCurrentCoords();
      await update.mutateAsync({ id: profile.id, schoolLat: here.lat, schoolLng: here.lng });
      toast('Ubicación del colegio guardada.', 'success');
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setLocating(false);
    }
  };

  return (
    <Animated.View entering={FadeInDown.delay(index * 60).duration(320)} layout={LinearTransition.duration(220)} style={{ flexGrow: 1, flexBasis: 340, maxWidth: 560 }}>
      <Sheet style={{ gap: 16, borderColor: active ? c.blue : c.line }}>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Pressable onPress={onAvatar} accessibilityRole="button" accessibilityLabel={`Cambiar avatar de ${profile.alias}`}>
            <Avatar uri={profile.avatar} name={profile.alias} size={60} colorKey={profile.color} ring />
          </Pressable>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <T v="h2" numberOfLines={1} style={{ flexShrink: 1 }}>
                {profile.alias}
              </T>
              {active ? <Tag label="Viendo ahora" tone="blue" /> : null}
              {isLogin ? <Tag label="Con este ingresas" /> : null}
            </View>
            <T v="small" color="inkSoft" numberOfLines={1}>
              {titleCase(profile.studentName) || 'Nombre pendiente'}
            </T>
            <T v="small" color="inkFaint" numberOfLines={1} tabular>
              {titleCase(profile.courseName) || 'Sin curso'} · {profile.schoolHost === 'demo' ? 'Demostración' : `${profile.schoolHost}.betelcolegios.cl`}
            </T>
          </View>
          <IconButton icon={Pencil} label={`Editar ${profile.alias}`} onPress={onEdit} />
        </View>

        {profile.lastSyncStatus === 'error' ? (
          <View style={{ flexDirection: 'row', gap: 10, backgroundColor: c.redSoft, borderRadius: radius.md, padding: 12 }} accessibilityRole="alert">
            <TriangleAlert size={18} color={c.red} />
            <T v="small" style={{ color: c.red, flex: 1 }}>
              {profile.lastSyncError ?? 'No pudimos entrar al portal.'} Si cambiaste la clave en el portal, actualízala con el lápiz.
            </T>
          </View>
        ) : (
          <T v="small" color="inkSoft">
            {profile.lastSyncStatus === 'running' ? 'Sincronizando ahora…' : `Sincronizado ${fmtAgo(profile.lastSyncAt)}`}
            {profile.schoolLat !== null ? ' · ubicación del colegio guardada' : ''}
          </T>
        )}

        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {active ? null : <Button label="Ver este alumno" size="sm" onPress={() => setActive(profile.id)} />}
          <Button label="Sincronizar" icon={RefreshCw} variant="secondary" size="sm" onPress={doSync} loading={sync.isPending} />
          <Button label={profile.schoolLat !== null ? 'Reubicar colegio' : 'Ubicar colegio'} icon={MapPin} variant="secondary" size="sm" onPress={markSchool} loading={locating} />
          {isLogin ? null : <Button label="Quitar" icon={Trash2} variant="ghost" size="sm" onPress={del} loading={remove.isPending} />}
        </View>
      </Sheet>
    </Animated.View>
  );
}

export default function ProfilesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ nuevo?: string }>();
  const { profiles, active } = useActiveProfile();
  const update = useUpdateProfile();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [avatarFor, setAvatarFor] = useState<Profile | null>(null);
  const syncAll = useSyncAll();

  useEffect(() => {
    if (params.nuevo) {
      setAdding(true);
      router.setParams({ nuevo: undefined });
    }
  }, [params.nuevo, router]);

  return (
    <Screen title="Alumnos" subtitle="El alumno con que ingresaste y los que agregues después. Cambia entre ellos desde la cabecera." right={
        profiles.length ? (
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {profiles.length > 1 ? <Button label="Sincronizar todos" icon={RefreshCw} variant="secondary" onPress={() => void syncAll.run()} loading={syncAll.pending} /> : null}
            <Button label="Agregar alumno" icon={Plus} onPress={() => setAdding(true)} />
          </View>
        ) : null
      }>
      {profiles.length === 0 ? (
        <EmptyState
          icon={UserRound}
          title="Aún no hay alumnos en tu cuenta"
          message="Agrega un alumno con su usuario y clave del portal Betel: el RUN sin guion ni dígito verificador."
          action={{ label: 'Agregar alumno', icon: Plus, onPress: () => setAdding(true) }}
        />
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20 }}>
          {profiles.map((profile, i) => (
            <ProfileCard key={profile.id} profile={profile} index={i} active={profile.id === active?.id} onEdit={() => setEditing(profile)} onAvatar={() => setAvatarFor(profile)} />
          ))}
        </View>
      )}
      <AddProfileDialog visible={adding} onClose={() => setAdding(false)} />
      <EditProfileDialog profile={editing} onClose={() => setEditing(null)} />
      <AvatarPicker visible={!!avatarFor} onClose={() => setAvatarFor(null)} current={avatarFor?.avatar} allowUpload={false} title={`Avatar de ${avatarFor?.alias ?? ''}`} onPick={async (uri) => { if (avatarFor) await update.mutateAsync({ id: avatarFor.id, avatar: uri }); }} />
    </Screen>
  );
}
