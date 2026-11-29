import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { ProfileHeader } from '@/components/ProfileHeader';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { useToast } from '@/components/Toast';
import { useEmployee, useSession } from '@/context/SessionContext';
import { getDeliveryFee, getEmployeeAccessCode, setDeliveryFee, setEmployeeAccessCode } from '@/db/settings';
import { confirmAction, showMessage } from '@/lib/dialogs';
import { getErrorMessage } from '@/lib/errors';
import { formatPrice } from '@/lib/format';
import { colors, fonts, radius, spacing } from '@/theme';

export default function EmployeeProfileScreen() {
  const db = useSQLiteContext();
  const employee = useEmployee();
  const { signOut } = useSession();
  const { showToast } = useToast();

  const [currentCode, setCurrentCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [fee, setFee] = useState('');
  const [savedFee, setSavedFee] = useState<number | null>(null);
  const [savingCode, setSavingCode] = useState(false);
  const [savingFee, setSavingFee] = useState(false);

  useEffect(() => {
    getEmployeeAccessCode(db).then(setCurrentCode).catch(() => {});
    getDeliveryFee(db)
      .then((f) => {
        setSavedFee(f);
        setFee(String(f));
      })
      .catch(() => {});
  }, [db]);

  const saveCode = async () => {
    setSavingCode(true);
    try {
      await setEmployeeAccessCode(db, newCode);
      setCurrentCode(newCode.trim());
      setNewCode('');
      showToast('Employee access code updated');
    } catch (e) {
      showMessage('Could not save', getErrorMessage(e));
    } finally {
      setSavingCode(false);
    }
  };

  const saveFee = async () => {
    setSavingFee(true);
    try {
      const value = Number(fee);
      await setDeliveryFee(db, value);
      setSavedFee(value);
      showToast(`Delivery fee set to ${formatPrice(value)}`);
    } catch (e) {
      showMessage('Could not save', getErrorMessage(e));
    } finally {
      setSavingFee(false);
    }
  };

  const confirmLogout = () => {
    confirmAction('Log out?', 'You will return to the welcome screen.', 'Log out', () => {
      signOut();
    });
  };

  return (
    <Screen safeBottom={false} keyboard>
      <AppText variant="title" style={styles.title}>
        Profile
      </AppText>

      <ProfileHeader dark name={employee.fullName} phone={employee.phone} role={employee.role} memberSince={employee.createdAt} />

      <Card style={styles.card}>
        <View style={styles.cardHeader}>
          <Icon name="key-outline" size={18} color={colors.accent} />
          <AppText variant="subheading">Employee access code</AppText>
        </View>
        <AppText variant="small">New staff need this code to register. Share it only with your team.</AppText>
        <View style={styles.codeRow}>
          <AppText style={styles.code} selectable>
            {showCode ? currentCode : '•'.repeat(Math.max(currentCode.length, 8))}
          </AppText>
          <Button title={showCode ? 'Hide' : 'Show'} size="sm" variant="outline" icon={showCode ? 'eye-off-outline' : 'eye-outline'} onPress={() => setShowCode((s) => !s)} />
        </View>
        <TextField
          label="Change code"
          placeholder="New code (6 to 32 characters)"
          value={newCode}
          onChangeText={setNewCode}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={32}
        />
        <Button title="Save new code" size="md" variant="primary" fullWidth disabled={newCode.trim().length < 6} loading={savingCode} onPress={saveCode} />
      </Card>

      <Card style={styles.card}>
        <View style={styles.cardHeader}>
          <Icon name="bicycle-outline" size={18} color={colors.accent} />
          <AppText variant="subheading">Delivery fee</AppText>
        </View>
        <AppText variant="small">
          Added to every new order at checkout. Current: {savedFee != null ? formatPrice(savedFee) : '…'}
        </AppText>
        <View style={styles.feeRow}>
          <View style={styles.flex}>
            <TextField label="Amount (৳)" value={fee} onChangeText={(v) => setFee(v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" maxLength={4} />
          </View>
          <Button title="Save" size="md" variant="primary" loading={savingFee} disabled={!fee || Number(fee) === savedFee} onPress={saveFee} style={styles.feeButton} />
        </View>
      </Card>

      <Button title="Log out" icon="log-out-outline" variant="danger" size="lg" fullWidth onPress={confirmLogout} />

      <AppText variant="small" align="center" style={styles.footer}>
        Pizza Place staff app v1.0
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  title: { paddingTop: spacing.lg, marginBottom: spacing.lg },
  card: { marginTop: spacing.lg, gap: spacing.sm },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    backgroundColor: colors.backgroundAlt,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginVertical: spacing.sm,
  },
  code: { flex: 1, fontFamily: fonts.bold, fontSize: 16, letterSpacing: 1.5, color: colors.text },
  feeRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md, marginTop: spacing.sm },
  feeButton: { marginBottom: spacing.lg },
  footer: { marginTop: spacing.xl },
});
