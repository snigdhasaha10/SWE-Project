import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { AuthHeader } from '@/components/AuthHeader';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { TextField } from '@/components/TextField';
import { useToast } from '@/components/Toast';
import { useSession } from '@/context/SessionContext';
import { loginEmployee } from '@/db/auth';
import { getErrorMessage } from '@/lib/errors';
import { firstName } from '@/lib/format';
import { validatePhone } from '@/lib/validation';
import { colors, fonts, radius, spacing } from '@/theme';

export default function EmployeeLoginScreen() {
  const db = useSQLiteContext();
  const { signInAsEmployee } = useSession();
  const { showToast } = useToast();
  const params = useLocalSearchParams<{ phone?: string }>();

  const [phone, setPhone] = useState(params.phone ?? '');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ phone?: string | null; password?: string | null; form?: string | null }>({});
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    const phoneError = validatePhone(phone);
    const passwordError = password ? null : 'Password is required.';
    setErrors({ phone: phoneError, password: passwordError });
    if (phoneError || passwordError) return;

    setLoading(true);
    try {
      const employee = await loginEmployee(db, phone, password);
      await signInAsEmployee(employee);
      showToast(`Signed in as ${firstName(employee.fullName)} (${employee.role})`);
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
        badgeIcon="briefcase"
        title="Employee login"
        subtitle="Manage incoming orders, the menu and customer feedback."
      />

      <TextField
        label="Phone number"
        icon="call-outline"
        placeholder="01XXXXXXXXX"
        keyboardType="phone-pad"
        value={phone}
        onChangeText={setPhone}
        error={errors.phone}
        maxLength={16}
      />
      <TextField
        label="Password"
        icon="lock-closed-outline"
        placeholder="Your password"
        isPassword
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        returnKeyType="go"
        onSubmitEditing={handleLogin}
      />

      {errors.form ? (
        <View style={styles.formError}>
          <AppText variant="small" color={colors.danger}>
            {errors.form}
          </AppText>
        </View>
      ) : null}

      <Button title="Log in to dashboard" onPress={handleLogin} loading={loading} size="lg" fullWidth iconRight="arrow-forward" />

      <View style={styles.infoBox}>
        <Icon name="key-outline" size={18} color={colors.accentDark} />
        <AppText variant="small" style={styles.flex}>
          New team member? You need the staff access code from your manager to register.
        </AppText>
      </View>

      <View style={styles.switchRow}>
        <AppText variant="small">No employee account yet?</AppText>
        <Pressable onPress={() => router.replace('/auth/employee-register')} hitSlop={8} accessibilityRole="link">
          <AppText style={styles.link}>Register</AppText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  formError: { backgroundColor: colors.dangerSoft, borderRadius: 12, padding: spacing.md, marginBottom: spacing.lg },
  infoBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    backgroundColor: colors.backgroundAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.xl,
  },
  flex: { flex: 1 },
  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: spacing.xl },
  link: { fontFamily: fonts.bold, fontSize: 14, color: colors.accent },
});
