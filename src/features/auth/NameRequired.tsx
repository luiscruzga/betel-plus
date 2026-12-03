import { useRef, useState } from 'react';
import { View } from 'react-native';

import { useAuth } from '@/auth';
import { errorMessage } from '@/lib/api';
import { Button, Field, T } from '@/ui';

import { AuthFrame } from './AuthFrame';

/** Primer ingreso: el apoderado debe registrar su nombre y apellido antes de usar la app. No se puede omitir. */
export function NameRequired() {
  const { user, updateProfile, signOut } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const lastRef = useRef<{ focus: () => void } | null>(null);

  const first = firstName.trim();
  const last = lastName.trim();
  const firstError = touched && !first ? 'Escribe tu nombre.' : null;
  const lastError = touched && !last ? 'Escribe tu apellido.' : null;

  const submit = async () => {
    setTouched(true);
    if (!first || !last) return;
    setBusy(true);
    setError(null);
    try {
      await updateProfile({ firstName: first, lastName: last });
    } catch (e) {
      setError(errorMessage(e, 'No pudimos guardar tu nombre. Inténtalo de nuevo.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthFrame title="¿Cómo te llamas?" subtitle="Es tu primer ingreso. Registra tu nombre de apoderado para continuar; podrás cambiarlo después en Mi cuenta.">
      <View style={{ gap: 18 }}>
        <Field
          label="Nombre"
          kind="name"
          value={firstName}
          onChangeText={setFirstName}
          error={firstError}
          maxLength={60}
          autoFocus
          returnKeyType="next"
          onSubmitEditing={() => lastRef.current?.focus()}
        />
        <Field
          ref={lastRef as never}
          label="Apellido"
          kind="name"
          autoComplete="family-name"
          textContentType="familyName"
          value={lastName}
          onChangeText={setLastName}
          error={lastError}
          maxLength={60}
          returnKeyType="done"
          onSubmitEditing={() => void submit()}
        />
        {error ? (
          <T v="small" color="red" accessibilityRole="alert">
            {error}
          </T>
        ) : null}
        <Button label="Continuar" onPress={submit} loading={busy} disabled={busy} block />
        <View style={{ flexDirection: 'row' }}>
          <Button label="Salir" variant="ghost" size="sm" onPress={() => void signOut()} style={{ marginLeft: -8 }} />
        </View>
      </View>
    </AuthFrame>
  );
}
