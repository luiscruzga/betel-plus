import { RefreshCw } from 'lucide-react-native';

import { useSyncProfile } from '@/data/hooks';
import type { Profile } from '@/data/types';
import { errorMessage } from '@/lib/api';
import { Button, useFeedback } from '@/ui';

/** Sincroniza con el portal ahora y cuenta qué apareció. */
export function useSyncNow(profile: Profile | null) {
  const sync = useSyncProfile();
  const { toast } = useFeedback();
  const run = async () => {
    if (!profile || sync.isPending) return;
    try {
      const { created } = await sync.mutateAsync(profile.id);
      const parts = [
        created.grades && `${created.grades} ${created.grades === 1 ? 'nota' : 'notas'}`,
        created.annotations && `${created.annotations} ${created.annotations === 1 ? 'anotación' : 'anotaciones'}`,
        created.tardies && `${created.tardies} ${created.tardies === 1 ? 'atraso' : 'atrasos'}`,
        created.messages && `${created.messages} ${created.messages === 1 ? 'comunicación' : 'comunicaciones'}`,
        created.events && `${created.events} ${created.events === 1 ? 'evento' : 'eventos'}`,
      ].filter(Boolean);
      toast(parts.length ? `Nuevo: ${parts.join(', ')}.` : 'Todo al día, sin novedades.', 'success');
    } catch (e) {
      toast(errorMessage(e, 'No pudimos sincronizar con el portal.'), 'error');
    }
  };
  return { run, pending: sync.isPending };
}

export function SyncButton({ profile }: { profile: Profile | null }) {
  const { run, pending } = useSyncNow(profile);
  return <Button label="Sincronizar" icon={RefreshCw} variant="secondary" size="sm" onPress={run} loading={pending} />;
}
