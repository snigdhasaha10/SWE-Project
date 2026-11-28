import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { AuthHeader } from '@/components/AuthHeader';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { TextField } from '@/components/TextField';
import { registerCustomer } from '@/db/auth';
import { showMessage } from '@/lib/dialogs';
import { getErrorMessage } from '@/lib/errors';
import {
  normalizePhone,
  validateConfirmPassword,
  validateFullName,
  validatePassword,
  validatePhone,
} from '@/lib/validation';
import { colors, fonts, spacing } from '@/theme';

type Field = 'fullName' | 'phone' | 'password' | 'confirmPassword';

export default function CustomerRegisterScreen() {
  const db = useSQLiteContext();
  const [form, setForm] = useState({ fullName: '', phone: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<Partial<Record<Field | 'form', string | null>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const validate = (values: typeof form) => ({
    fullName: validateFullName(values.fullName),
    phone: validatePhone(values.phone),
    password: validatePassword(values.password),
    confirmPassword: validateConfirmPassword(values.password, values.confirmPassword),
  });

  const update = (field: Field, value: string) => {
    const next = { ...form, [field]: value };
    setForm(next);
    // After the first submit attempt, re-check fields as the user types.
    if (submitted) setErrors(validate(next));
  };

  const handleRegister = async () => {
    setSubmitted(true);
    const fieldErrors = validate(form);
    setErrors(fieldErrors);
    if (Object.values(fieldErrors).some(Boolean)) return;

    setLoading(true);
    try {
      const customer = await registerCustomer(db, form);
      showMessage(
        'Account created',
        `Welcome to Pizza Place, ${customer.fullName}! Please log in with your phone number and password.`,
        () => router.replace({ pathname: '/auth/customer-login', params: { phone: normalizePhone(form.phone) } }),
        'Log in',
      );
    } catch (e) {
      setErrors({ form: getErrorMessage(e) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen keyboard header={<ScreenHeader title="" back />}>
      <AuthHeader
        badge="CUSTOMER"
        badgeIcon="person-add"
        title="Create account"
        subtitle="It takes less than a minute. Your details are saved only on this device."
      />

      <TextField
        label="Full name"
        icon="person-outline"
        placeholder="e.g. Rahim Uddin"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        value={form.fullName}
        onChangeText={(v) => update('fullName', v)}
        error={errors.fullName}
        maxLength={60}
      />
      <TextField
        label="Phone number"
        icon="call-outline"
        placeholder="01XXXXXXXXX"
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        value={form.phone}
        onChangeText={(v) => update('phone', v)}
        error={errors.phone}
        hint="11-digit Bangladeshi mobile number"
        maxLength={16}
      />
      <TextField
        label="Password"
        icon="lock-closed-outline"
        placeholder="At least 8 characters"
        isPassword
        autoComplete="new-password"
        textContentType="newPassword"
        value={form.password}
        onChangeText={(v) => update('password', v)}
        error={errors.password}
        hint="Use letters and numbers"
      />
      <TextField
        label="Confirm password"
        icon="shield-checkmark-outline"
        placeholder="Type your password again"
        isPassword
        autoComplete="new-password"
        textContentType="newPassword"
        value={form.confirmPassword}
        onChangeText={(v) => update('confirmPassword', v)}
        error={errors.confirmPassword}
        returnKeyType="done"
        onSubmitEditing={handleRegister}
      />

      {errors.form ? (
        <View style={styles.formError}>
          <AppText variant="small" color={colors.danger}>
            {errors.form}
          </AppText>
        </View>
      ) : null}

      <Button title="Create account" onPress={handleRegister} loading={loading} size="lg" fullWidth />

      <View style={styles.switchRow}>
        <AppText variant="small">Already have an account?</AppText>
        <Pressable onPress={() => router.replace('/auth/customer-login')} hitSlop={8} accessibilityRole="link">
          <AppText style={styles.link}>Log in</AppText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  formError: { backgroundColor: colors.dangerSoft, borderRadius: 12, padding: spacing.md, marginBottom: spacing.lg },
  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: spacing.xl },
  link: { fontFamily: fonts.bold, fontSize: 14, color: colors.accent },
});
