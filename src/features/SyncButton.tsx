import { RefreshCw } from 'lucide-react-native';

import { useProfiles, useSyncAllProfiles, useSyncProfile, type SyncResult } from '@/data/hooks';
import type { Profile } from '@/data/types';
import { errorMessage } from '@/lib/api';
import { Button, useFeedback } from '@/ui';

function describe(created: SyncResult['created']) {
  return [
    created.grades && `${created.grades} ${created.grades === 1 ? 'nota' : 'notas'}`,
    created.annotations && `${created.annotations} ${created.annotations === 1 ? 'anotación' : 'anotaciones'}`,
    created.tardies && `${created.tardies} ${created.tardies === 1 ? 'atraso' : 'atrasos'}`,
    created.messages && `${created.messages} ${created.messages === 1 ? 'comunicación' : 'comunicaciones'}`,
    created.events && `${created.events} ${created.events === 1 ? 'evento' : 'eventos'}`,
  ].filter(Boolean);
}

/** Sincroniza a todos los alumnos de la cuenta y cuenta qué apareció. */
export function useSyncAll() {
  const sync = useSyncAllProfiles();
  const { toast } = useFeedback();
  const run = async () => {
    if (sync.isPending) return;
    try {
      const { created, results, profiles } = await sync.mutateAsync();
      const failed = results.filter((r) => r.status === 'error').map((r) => profiles.find((p) => p.id === r.profileId)?.alias).filter(Boolean);
      const parts = describe(created);
      const summary = parts.length ? `Nuevo: ${parts.join(', ')}.` : 'Todo al día, sin novedades.';
      if (failed.length) toast(`${summary} No pudimos actualizar a ${failed.join(' y ')}; revisa su clave en Alumnos.`, 'error');
      else toast(summary, 'success');
    } catch (e) {
      toast(errorMessage(e, 'No pudimos sincronizar con el portal.'), 'error');
    }
  };
  return { run, pending: sync.isPending };
}

/** Sincroniza con el portal ahora y cuenta qué apareció. Con varios alumnos, los actualiza a todos. */
export function useSyncNow(profile: Profile | null) {
  const { data: profiles } = useProfiles();
  const all = useSyncAll();
  const sync = useSyncProfile();
  const { toast } = useFeedback();
  const several = (profiles?.length ?? 0) > 1;
  const run = async () => {
    if (several) return all.run();
    if (!profile || sync.isPending) return;
    try {
      const { created } = await sync.mutateAsync(profile.id);
      const parts = describe(created);
      toast(parts.length ? `Nuevo: ${parts.join(', ')}.` : 'Todo al día, sin novedades.', 'success');
    } catch (e) {
      toast(errorMessage(e, 'No pudimos sincronizar con el portal.'), 'error');
    }
  };
  return { run, pending: several ? all.pending : sync.isPending, several };
}

export function SyncButton({ profile }: { profile: Profile | null }) {
  const { run, pending, several } = useSyncNow(profile);
  return <Button label={several ? 'Sincronizar todos' : 'Sincronizar'} icon={RefreshCw} variant="secondary" size="sm" onPress={run} loading={pending} />;
}
