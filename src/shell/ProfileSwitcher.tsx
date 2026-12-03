import { useRouter } from 'expo-router';
import { Check, ChevronsUpDown, Plus, TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useActiveProfile } from '@/data/ActiveProfile';
import { useSummary } from '@/data/hooks';
import type { Profile } from '@/data/types';
import { fmtGrade, isRed, titleCase } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { Avatar, Button, Dialog, T } from '@/ui';

function Row({ profile, active, onPress }: { profile: Profile; active: boolean; onPress: () => void }) {
  const { c } = useTheme();
  // Lee de la caché si ya se visitó; no bloquea la lista.
  const { data } = useSummary(profile.id);
  const avg = data?.averages.currentPeriod ?? data?.averages.annual ?? null;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="menuitem"
      accessibilityState={{ selected: active }}
      accessibilityLabel={`${profile.alias}, ${profile.courseName}`}
      style={(s) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: radius.md, minHeight: 64 }, (active || s.pressed || (s as { hovered?: boolean }).hovered) && { backgroundColor: c.sunken }]}>
      <Avatar uri={profile.avatar} name={profile.alias} size={44} colorKey={profile.color} ring={active} />
      <View style={{ flex: 1 }}>
        <T v="bodyStrong" numberOfLines={1}>
          {profile.alias}
        </T>
        <T v="small" color="inkSoft" numberOfLines={1}>
          {profile.lastSyncStatus === 'error' ? 'No se pudo sincronizar' : `${titleCase(profile.courseName || 'Sin curso')} · ${profile.schoolHost === 'demo' ? 'Demostración' : titleCase(profile.schoolHost)}`}
        </T>
      </View>
      {profile.lastSyncStatus === 'error' ? <TriangleAlert size={18} color={c.red} /> : avg ? (
        <T v="figureSm" tabular style={{ color: isRed(avg.value) ? c.red : c.blue }}>
          {fmtGrade(avg.value, avg.raw)}
        </T>
      ) : null}
      {active ? <Check size={18} color={c.blue} /> : <View style={{ width: 18 }} />}
    </Pressable>
  );
}

/** Cambio rápido de alumno: un toque en la cabecera, un toque en el alumno. */
export function ProfileSwitcher({ compact }: { compact?: boolean }) {
  const { c } = useTheme();
  const router = useRouter();
  const { profiles, active, setActive } = useActiveProfile();
  const [open, setOpen] = useState(false);

  if (!active) return <View />;

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Alumno: ${active.alias}. Cambiar de alumno`}
        style={(s) => [{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4, paddingLeft: 4, paddingRight: 8, borderRadius: radius.pill, flexShrink: 1, minWidth: 0 }, (s.pressed || (s as { hovered?: boolean }).hovered) && { backgroundColor: c.sunken }]}>
        <Avatar uri={active.avatar} name={active.alias} size={compact ? 36 : 40} colorKey={active.color} />
        <View style={{ flexShrink: 1, minWidth: 0 }}>
          <T v="bodyStrong" numberOfLines={1}>
            {active.alias}
          </T>
          <T v="label" color="inkFaint" numberOfLines={1}>
            {titleCase(active.courseName || 'Sin curso')}
          </T>
        </View>
        <ChevronsUpDown size={15} color={c.inkFaint} />
      </Pressable>

      <Dialog
        visible={open}
        onClose={() => setOpen(false)}
        title="Alumnos"
        subtitle="Elige a quién quieres ver."
        width={440}
        footer={
          <>
            <Button label="Administrar" variant="ghost" onPress={() => { setOpen(false); router.push('/alumnos'); }} />
            <Button label="Agregar alumno" icon={Plus} variant="secondary" onPress={() => { setOpen(false); router.push({ pathname: '/alumnos', params: { nuevo: '1' } }); }} />
          </>
        }>
        <View accessibilityRole="menu" style={{ gap: 2, marginHorizontal: -8 }}>
          {profiles.map((profile) => (
            <Row key={profile.id} profile={profile} active={profile.id === active.id} onPress={() => { setActive(profile.id); setOpen(false); }} />
          ))}
        </View>
      </Dialog>
    </>
  );
}
