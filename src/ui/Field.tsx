import { Eye, EyeOff, type LucideIcon } from 'lucide-react-native';
import { useState, type ComponentRef, type Ref } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';

import { fmtCLP, fmtNumber, parseIntCL } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

import { T } from './Text';

export type FieldKind = 'text' | 'name' | 'email' | 'password' | 'newPassword' | 'number' | 'run' | 'search' | 'multiline';

/** Cada tipo fija teclado, autocompletado y capitalización correctos en Android y web. */
// 'none' existe en react-native-web pero no en los tipos de React Native.
const noBrowserOutline = Platform.select({ web: { outlineStyle: 'none' } as unknown as TextStyle, default: undefined });

const kinds: Record<FieldKind, Partial<TextInputProps>> = {
  text: { keyboardType: 'default', inputMode: 'text' },
  name: { keyboardType: 'default', inputMode: 'text', autoCapitalize: 'words', autoComplete: 'name', textContentType: 'name' },
  email: { keyboardType: 'email-address', inputMode: 'email', autoCapitalize: 'none', autoCorrect: false, autoComplete: 'email', textContentType: 'emailAddress' },
  password: { secureTextEntry: true, autoCapitalize: 'none', autoCorrect: false, autoComplete: 'current-password', textContentType: 'password' },
  newPassword: { secureTextEntry: true, autoCapitalize: 'none', autoCorrect: false, autoComplete: 'new-password', textContentType: 'newPassword' },
  number: { keyboardType: 'number-pad', inputMode: 'numeric', autoCorrect: false },
  run: { keyboardType: 'number-pad', inputMode: 'numeric', autoCorrect: false, autoComplete: 'off', maxLength: 9 },
  search: { keyboardType: 'default', inputMode: 'search', autoCapitalize: 'none', autoCorrect: false, returnKeyType: 'search' },
  multiline: { multiline: true, textAlignVertical: 'top' },
};

export type FieldProps = Omit<TextInputProps, 'style'> & {
  label?: string;
  kind?: FieldKind;
  error?: string | null;
  hint?: string;
  icon?: LucideIcon;
  containerStyle?: StyleProp<ViewStyle>;
  right?: React.ReactNode;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

export function Field({ label, kind = 'text', error, hint, icon: Icon, containerStyle, right, onFocus, onBlur, ref, ...rest }: FieldProps) {
  const { c } = useTheme();
  const [focused, setFocused] = useState(false);
  const [reveal, setReveal] = useState(false);
  const isPassword = kind === 'password' || kind === 'newPassword';
  const preset = kinds[kind];

  return (
    <View style={[{ gap: 6 }, containerStyle]}>
      {label ? (
        <T v="label" color="inkSoft" nativeID={`${label}-label`}>
          {label}
        </T>
      ) : null}
      <View
        style={[
          styles.box,
          { backgroundColor: c.surface, borderColor: error ? c.red : focused ? c.blue : c.line },
          // Anillo exterior en vez de engrosar el borde: el campo no se mueve al enfocarlo.
          focused && { boxShadow: `0 0 0 3px ${error ? c.redSoft : c.blueSoft}` },
          kind === 'multiline' && { alignItems: 'flex-start', minHeight: 112, paddingVertical: 10 },
        ]}>
        {Icon ? <Icon size={18} color={focused ? c.blue : c.inkFaint} strokeWidth={1.9} /> : null}
        <TextInput
          ref={ref}
          {...preset}
          {...rest}
          secureTextEntry={isPassword ? !reveal : false}
          accessibilityLabel={rest.accessibilityLabel ?? label}
          placeholderTextColor={c.inkFaint}
          selectionColor={c.blue}
          cursorColor={c.blue}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, noBrowserOutline, { color: c.ink }, kind === 'multiline' && { minHeight: 90 }]}
        />
        {isPassword ? (
          <Pressable onPress={() => setReveal((v) => !v)} hitSlop={10} accessibilityRole="button" accessibilityLabel={reveal ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
            {reveal ? <EyeOff size={18} color={c.inkFaint} /> : <Eye size={18} color={c.inkFaint} />}
          </Pressable>
        ) : null}
        {right}
      </View>
      {error ? (
        <T v="small" color="red" accessibilityLiveRegion="polite">
          {error}
        </T>
      ) : hint ? (
        <T v="small" color="inkFaint">
          {hint}
        </T>
      ) : null}
    </View>
  );
}

/** Entero con separador de miles mientras se escribe: 1234567 → "1.234.567". */
export function NumberField({ value, onChange, money, ...rest }: Omit<FieldProps, 'value' | 'onChangeText' | 'kind'> & { value: number | null; onChange: (n: number | null) => void; money?: boolean }) {
  const shown = value === null ? '' : money ? fmtCLP(value) : fmtNumber(value);
  return <Field {...rest} kind="number" value={shown} onChangeText={(t) => onChange(parseIntCL(t))} placeholder={rest.placeholder ?? (money ? '$0' : '0')} />;
}

/** Monto en pesos chilenos. */
export function MoneyField(props: Omit<FieldProps, 'value' | 'onChangeText' | 'kind'> & { value: number | null; onChange: (n: number | null) => void }) {
  return <NumberField {...props} money />;
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 14 },
  // En web el navegador dibuja su propio contorno sobre el <input>: el foco ya lo marca la caja.
  input: { flex: 1, fontFamily: fonts.body, fontSize: 16, paddingVertical: 10, minWidth: 0 },
});
