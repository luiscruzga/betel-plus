import { KeyRound, School, UserRound } from 'lucide-react-native';
import { View } from 'react-native';

import { usePublicConfig } from '@/data/hooks';
import { Field, Select } from '@/ui';

export type PortalForm = { schoolHost: string; customHost: string; username: string; password: string };

export const emptyPortalForm: PortalForm = { schoolHost: 'sanagustin', customHost: '', username: '', password: '' };

const FALLBACK_SCHOOLS = [
  { host: 'sanagustin', name: 'Colegio San Agustín' },
  { host: 'demo', name: 'Colegio de demostración' },
];

/** Subdominio efectivo del colegio: el elegido o el que la persona escribió. */
export const portalHost = (form: PortalForm) => (form.schoolHost === '__other' ? form.customHost.trim().toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, '').replace(/\.betelcolegios\.cl.*$/, '') : form.schoolHost);

/** Devuelve el mensaje de error del formulario, o null si se puede enviar. */
export function validatePortalForm(form: PortalForm): string | null {
  if (!/^[a-z0-9-]{2,40}$/.test(portalHost(form))) return 'Escribe el nombre del colegio tal como aparece en su dirección: por ejemplo "sanagustin" para www.sanagustin.betelcolegios.cl.';
  if (!/^\d{6,9}$/.test(form.username)) return 'El usuario es el RUN del alumno sin puntos, guion ni dígito verificador. Ejemplo: 11111111.';
  if (!form.password) return 'Escribe la clave del portal. Si nunca la cambiaron, es el mismo RUN.';
  return null;
}

/** Colegio, usuario y clave del portal Betel: los mismos tres datos al ingresar y al agregar otro alumno. */
export function PortalFields({ form, onChange, onSubmit, error }: { form: PortalForm; onChange: (next: PortalForm) => void; onSubmit?: () => void; error?: string | null }) {
  const { data: cfg } = usePublicConfig();
  const schools = [...(cfg?.schools ?? FALLBACK_SCHOOLS), { host: '__other', name: 'Otro colegio Betel' }];
  const set = (patch: Partial<PortalForm>) => onChange({ ...form, ...patch });
  const demo = form.schoolHost === 'demo';
  return (
    <View style={{ gap: 16 }}>
      <Select
        label="Colegio"
        value={form.schoolHost}
        onChange={(v) => set({ schoolHost: v })}
        options={schools.map((s) => ({ value: s.host, label: s.name, hint: s.host === '__other' ? 'Escribe su subdominio' : s.host === 'demo' ? 'Datos ficticios para probar la app' : `www.${s.host}.betelcolegios.cl` }))}
      />
      {form.schoolHost === '__other' ? <Field label="Subdominio del colegio" icon={School} value={form.customHost} onChangeText={(t) => set({ customHost: t })} autoCapitalize="none" autoCorrect={false} placeholder="sanagustin" hint="La parte entre www. y .betelcolegios.cl" /> : null}
      <Field label="Usuario" kind="run" icon={UserRound} value={form.username} onChangeText={(t) => set({ username: t.replace(/\D/g, '') })} placeholder="11111111" hint="RUN del alumno, sin puntos, guion ni dígito verificador." returnKeyType="next" />
      <Field
        label="Clave del portal"
        kind="password"
        icon={KeyRound}
        value={form.password}
        onChangeText={(t) => set({ password: t })}
        placeholder={demo ? 'Igual al usuario' : 'La misma del portal'}
        hint={demo ? 'En el colegio de demostración la clave es igual al usuario.' : undefined}
        returnKeyType="go"
        onSubmitEditing={onSubmit}
        error={error}
      />
    </View>
  );
}
