import { useRouter } from 'expo-router';
import { Car, Footprints, MapPin } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import type { Profile } from '@/data/types';
import { errorMessage } from '@/lib/api';
import { distanceMeters, estimateMinutes, fmtDistance, getCurrentCoords } from '@/services/location';
import { useTheme } from '@/theme/ThemeProvider';
import { Button, T } from '@/ui';

/** "¿Alcanzo a llegar?": distancia y tiempo estimado desde donde estás hasta el colegio. */
export function SchoolDistance({ profile }: { profile: Profile }) {
  const { c } = useTheme();
  const router = useRouter();
  const [state, setState] = useState<{ meters: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasSchool = profile.schoolLat !== null && profile.schoolLng !== null;

  const locate = async () => {
    setBusy(true);
    setError(null);
    try {
      const here = await getCurrentCoords();
      setState({ meters: distanceMeters(here, { lat: profile.schoolLat!, lng: profile.schoolLng! }) });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (!hasSchool) {
    return (
      <View style={{ gap: 10 }}>
        <T color="inkSoft">Guarda la ubicación del colegio y sabrás cuánto falta para llegar desde donde estés.</T>
        <Button label="Marcar el colegio" icon={MapPin} variant="secondary" size="sm" onPress={() => router.push('/alumnos')} />
      </View>
    );
  }

  const eta = state ? estimateMinutes(state.meters) : null;
  return (
    <View style={{ gap: 12 }}>
      {state && eta ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 20, flexWrap: 'wrap' }}>
          <View>
            <T v="figure" tabular>
              {fmtDistance(state.meters)}
            </T>
            <T v="small" color="inkSoft">
              en línea recta al colegio
            </T>
          </View>
          <View style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Car size={15} color={c.inkSoft} />
              <T v="smallStrong" tabular>
                ~{eta.driving} min en auto
              </T>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Footprints size={15} color={c.inkSoft} />
              <T v="smallStrong" tabular>
                ~{eta.walking} min caminando
              </T>
            </View>
          </View>
        </View>
      ) : (
        <T color="inkSoft">Calcula la distancia y el tiempo estimado hasta el colegio con tu ubicación actual.</T>
      )}
      {error ? (
        <T v="small" color="red">
          {error}
        </T>
      ) : null}
      <Button label={state ? 'Actualizar ubicación' : 'Usar mi ubicación'} icon={MapPin} variant="secondary" size="sm" onPress={locate} loading={busy} />
    </View>
  );
}
