import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { AuthHeader } from '@/components/AuthHeader';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { TextField } from '@/components/TextField';
import { useToast } from '@/components/Toast';
import { useSession } from '@/context/SessionContext';
import { loginCustomer } from '@/db/auth';
import { getErrorMessage } from '@/lib/errors';
import { firstName } from '@/lib/format';
import { validatePhone } from '@/lib/validation';
import { colors, fonts, spacing } from '@/theme';

export default function CustomerLoginScreen() {
  const db = useSQLiteContext();
  const { signInAsCustomer } = useSession();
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
      const customer = await loginCustomer(db, phone, password);
      await signInAsCustomer(customer); // the auth layout now redirects to the dashboard
      showToast(`Welcome back, ${firstName(customer.fullName)}!`);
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
        badgeIcon="person"
        title="Welcome back"
        subtitle="Log in with your phone number to order your favourite pizza."
      />

      <TextField
        label="Phone number"
        icon="call-outline"
        placeholder="01XXXXXXXXX"
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        value={phone}
        onChangeText={setPhone}
        error={errors.phone}
        maxLength={16}
        returnKeyType="next"
      />
      <TextField
        label="Password"
        icon="lock-closed-outline"
        placeholder="Your password"
        isPassword
        autoComplete="password"
        textContentType="password"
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

      <Button title="Log in" onPress={handleLogin} loading={loading} size="lg" fullWidth iconRight="arrow-forward" />

      <View style={styles.switchRow}>
        <AppText variant="small">New to Pizza Place?</AppText>
        <Pressable onPress={() => router.replace('/auth/customer-register')} hitSlop={8} accessibilityRole="link">
          <AppText style={styles.link}>Create an account</AppText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  formError: {
    backgroundColor: colors.dangerSoft,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: spacing.xl },
  link: { fontFamily: fonts.bold, fontSize: 14, color: colors.accent },
});
