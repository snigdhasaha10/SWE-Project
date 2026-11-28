import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { MenuRow } from '@/components/MenuRow';
import { ProfileHeader } from '@/components/ProfileHeader';
import { Screen } from '@/components/Screen';
import { useCustomer, useSession } from '@/context/SessionContext';
import { ACTIVE_STATUSES, listOrdersForCustomer } from '@/db/orders';
import { listReviewsForCustomer } from '@/db/reviews';
import { useLiveData } from '@/hooks/useLiveData';
import { confirmAction } from '@/lib/dialogs';
import { formatPrice } from '@/lib/format';
import { colors, fonts, spacing } from '@/theme';

export default function CustomerProfileScreen() {
  const db = useSQLiteContext();
  const customer = useCustomer();
  const { signOut } = useSession();

  const { data } = useLiveData(
    async () => {
      const [orders, reviews] = await Promise.all([listOrdersForCustomer(db, customer.id), listReviewsForCustomer(db, customer.id)]);
      const spent = orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0);
      return {
        orders: orders.length,
        active: orders.filter((o) => ACTIVE_STATUSES.includes(o.status)).length,
        reviews: reviews.length,
        spent,
      };
    },
    ['orders', 'reviews'],
  );

  const confirmLogout = () => {
    confirmAction('Log out?', 'Your cart and orders stay saved on this phone.', 'Log out', () => {
      signOut();
    });
  };

  return (
    <Screen safeBottom={false}>
      <AppText variant="title" style={styles.title}>
        Profile
      </AppText>

      <ProfileHeader name={customer.fullName} phone={customer.phone} role="Customer" memberSince={customer.createdAt} />

      <View style={styles.statsRow}>
        <Stat label="Orders" value={String(data?.orders ?? 0)} />
        <Stat label="In progress" value={String(data?.active ?? 0)} />
        <Stat label="Reviews" value={String(data?.reviews ?? 0)} />
      </View>
      <AppText variant="small" align="center" style={styles.spent}>
        Total spent: {formatPrice(data?.spent ?? 0)}
      </AppText>

      <Card style={styles.menu} padded={false}>
        <View style={styles.menuInner}>
          <MenuRow icon="receipt-outline" label="My orders" onPress={() => router.navigate('/customer/orders')} />
          <MenuRow icon="star-outline" label="My reviews" onPress={() => router.push('/customer/my-reviews')} />
          <MenuRow icon="pizza-outline" label="Browse menu" onPress={() => router.navigate('/customer/menu')} />
          <MenuRow icon="log-out-outline" label="Log out" danger last onPress={confirmLogout} />
        </View>
      </Card>

      <AppText variant="small" align="center" style={styles.footer}>
        Pizza Place v1.0 · All data is stored securely on this device
      </AppText>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <AppText style={styles.statValue}>{value}</AppText>
      <AppText variant="small">{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { paddingTop: spacing.lg, marginBottom: spacing.lg },
  statsRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  stat: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
  },
  statValue: { fontFamily: fonts.bold, fontSize: 22, color: colors.text },
  spent: { marginTop: spacing.md },
  menu: { marginTop: spacing.xl },
  menuInner: { paddingHorizontal: spacing.lg },
  footer: { marginTop: spacing.xl },
});
