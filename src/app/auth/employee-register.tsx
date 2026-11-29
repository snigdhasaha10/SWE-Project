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
import { registerEmployee } from '@/db/auth';
import { showMessage } from '@/lib/dialogs';
import { getErrorMessage } from '@/lib/errors';
import {
  normalizePhone,
  validateConfirmPassword,
  validateFullName,
  validatePassword,
  validatePhone,
  validateRequired,
} from '@/lib/validation';
import { colors, fonts, spacing } from '@/theme';

type Field = 'fullName' | 'phone' | 'password' | 'confirmPassword' | 'accessCode';

export default function EmployeeRegisterScreen() {
  const db = useSQLiteContext();
  const [form, setForm] = useState({ fullName: '', phone: '', password: '', confirmPassword: '', accessCode: '' });
  const [errors, setErrors] = useState<Partial<Record<Field | 'form', string | null>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const validate = (v: typeof form) => ({
    fullName: validateFullName(v.fullName),
    phone: validatePhone(v.phone),
    password: validatePassword(v.password),
    confirmPassword: validateConfirmPassword(v.password, v.confirmPassword),
    accessCode: validateRequired(v.accessCode, 'Employee access code'),
  });

  const update = (field: Field, value: string) => {
    const next = { ...form, [field]: value };
    setForm(next);
    if (submitted) setErrors(validate(next));
  };

  const handleRegister = async () => {
    setSubmitted(true);
    const fieldErrors = validate(form);
    setErrors(fieldErrors);
    if (Object.values(fieldErrors).some(Boolean)) return;

    setLoading(true);
    try {
      const employee = await registerEmployee(db, form);
      showMessage(
        'Employee account created',
        `${employee.fullName} can now log in to the staff dashboard.`,
        () => router.replace({ pathname: '/auth/employee-login', params: { phone: normalizePhone(form.phone) } }),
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
        dark
        badge="STAFF ONLY"
        badgeIcon="id-card"
        title="Employee registration"
        subtitle="Only restaurant staff with a valid access code can create an employee account."
      />

      <TextField
        label="Full name"
        icon="person-outline"
        placeholder="e.g. Karim Hasan"
        autoCapitalize="words"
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
        value={form.phone}
        onChangeText={(v) => update('phone', v)}
        error={errors.phone}
        maxLength={16}
      />
      <TextField
        label="Password"
        icon="lock-closed-outline"
        placeholder="At least 8 characters"
        isPassword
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
        value={form.confirmPassword}
        onChangeText={(v) => update('confirmPassword', v)}
        error={errors.confirmPassword}
      />
      <TextField
        label="Employee access code"
        icon="key-outline"
        placeholder="Code from your manager"
        autoCapitalize="characters"
        autoCorrect={false}
        value={form.accessCode}
        onChangeText={(v) => update('accessCode', v)}
        error={errors.accessCode}
        hint="Managers can change this code in Employee > Profile"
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

      <Button title="Create employee account" onPress={handleRegister} loading={loading} size="lg" fullWidth />

      <View style={styles.switchRow}>
        <AppText variant="small">Already registered?</AppText>
        <Pressable onPress={() => router.replace('/auth/employee-login')} hitSlop={8} accessibilityRole="link">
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
