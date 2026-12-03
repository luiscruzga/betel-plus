import { ExternalLink, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, View } from 'react-native';

import { useAuth } from '@/auth';
import { AuthFrame } from '@/features/auth/AuthFrame';
import { emptyPortalForm, PortalFields, portalHost, portalPassword, validatePortalForm } from '@/features/PortalFields';
import { errorMessage } from '@/lib/api';
import { useTheme } from '@/theme/ThemeProvider';
import { Button, T } from '@/ui';

export default function SignInScreen() {
  const { c } = useTheme();
  const { signIn } = useAuth();
  const [form, setForm] = useState(emptyPortalForm);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const host = portalHost(form);
  const real = form.schoolHost !== 'demo' && /^[a-z0-9-]{2,40}$/.test(host);

  const submit = async () => {
    const invalid = validatePortalForm(form);
    if (invalid) return setError(invalid);
    setBusy(true);
    setError(null);
    try {
      // La primera vez la API trae todos los datos del alumno desde el portal: puede tardar unos segundos.
      await signIn({ schoolHost: host, username: form.username, password: portalPassword(form) });
    } catch (e) {
      setError(errorMessage(e, 'No pudimos entrar al portal con esos datos.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthFrame title="Ingresar" subtitle="Con el mismo usuario con que entras al portal de tu colegio: el RUN del alumno.">
      <View style={{ gap: 18 }}>
        <PortalFields form={form} onChange={(next) => { setForm(next); if (error) setError(null); }} onSubmit={submit} error={error} />
        <Button label={busy ? 'Conectando con el portal' : 'Ingresar'} onPress={submit} loading={busy} block />
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
          <ShieldCheck size={18} color={c.green} style={{ marginTop: 2 }} />
          <T v="small" color="inkSoft" style={{ flex: 1 }}>
            Betel+ usa tu clave solo para leer los datos del alumno en el portal. Se guarda cifrada y nunca queda en este dispositivo.
          </T>
        </View>
        {real ? (
          <View style={{ flexDirection: 'row' }}>
            <Button label="¿Olvidaste la clave? Recupérala en el portal" iconRight={ExternalLink} variant="ghost" size="sm" onPress={() => void Linking.openURL(`https://www.${host}.betelcolegios.cl/`)} style={{ marginLeft: -8 }} />
          </View>
        ) : null}
      </View>
    </AuthFrame>
  );
}
