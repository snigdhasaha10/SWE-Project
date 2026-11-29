import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Pressable, RefreshControl, StyleSheet, Switch, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { LoadingView } from '@/components/LoadingView';
import { PizzaImage } from '@/components/PizzaImage';
import { RatingBadge } from '@/components/RatingStars';
import { Screen } from '@/components/Screen';
import { useToast } from '@/components/Toast';
import { listAllPizzas, setPizzaAvailability } from '@/db/pizzas';
import { useLiveData } from '@/hooks/useLiveData';
import { showMessage } from '@/lib/dialogs';
import { getErrorMessage } from '@/lib/errors';
import { formatPrice } from '@/lib/format';
import { colors, fonts, radius, shadowSmall, spacing } from '@/theme';
import type { Pizza } from '@/types';

/** Menu & price management: every pizza, including hidden ones. */
export default function MenuManagementScreen() {
  const db = useSQLiteContext();
  const { showToast } = useToast();
  const { data: pizzas, loading, refreshing, onRefresh, reload } = useLiveData(() => listAllPizzas(db), ['menu', 'reviews']);

  const toggle = async (pizza: Pizza, value: boolean) => {
    try {
      await setPizzaAvailability(db, pizza.id, value);
      showToast(value ? `${pizza.name} is now on the menu` : `${pizza.name} hidden from customers`, value ? 'success' : 'info');
    } catch (e) {
      showMessage('Could not update', getErrorMessage(e));
      reload();
    }
  };

  const available = (pizzas ?? []).filter((p) => p.isAvailable).length;

  return (
    <Screen
      safeBottom={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />}
    >
      <View style={styles.header}>
        <View style={styles.flex}>
          <AppText variant="title">Menu</AppText>
          <AppText variant="small">{pizzas ? `${available} of ${pizzas.length} pizzas visible to customers` : 'Loading…'}</AppText>
        </View>
        <Button title="Add" icon="add" size="sm" variant="secondary" onPress={() => router.push('/employee/pizza-editor')} />
      </View>

      <View style={styles.hint}>
        <Icon name="information-circle-outline" size={16} color={colors.accentDark} />
        <AppText variant="small" style={styles.flex}>
          Tap a pizza to edit its name, description and the price of each size. Use the switch to show or hide it.
        </AppText>
      </View>

      {loading ? (
        <LoadingView />
      ) : !pizzas || pizzas.length === 0 ? (
        <EmptyState icon="restaurant-outline" title="No pizzas yet" actionLabel="Add a pizza" onAction={() => router.push('/employee/pizza-editor')} />
      ) : (
        pizzas.map((p) => {
          const prices = p.sizes.map((s) => s.price);
          return (
            <Pressable
              key={p.id}
              onPress={() => router.push({ pathname: '/employee/pizza-editor', params: { id: String(p.id) } })}
              style={({ pressed }) => [styles.row, !p.isAvailable && styles.rowHidden, pressed && { opacity: 0.9 }]}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${p.name}`}
            >
              <PizzaImage imageKey={p.imageKey} imageUrl={p.imageUrl} style={styles.thumb} />
              <View style={styles.body}>
                <View style={styles.titleRow}>
                  <AppText style={styles.name} numberOfLines={1}>
                    {p.name}
                  </AppText>
                  {p.isFeatured ? <Icon name="ribbon" size={15} color={colors.accent} /> : null}
                </View>
                <AppText variant="small">
                  {p.category} · {prices.length ? `${formatPrice(Math.min(...prices))} – ${formatPrice(Math.max(...prices))}` : 'No prices'}
                </AppText>
                <View style={styles.metaRow}>
                  <RatingBadge average={p.averageRating} count={p.reviewCount} />
                  <AppText variant="small">· {p.orderedCount} sold</AppText>
                </View>
                <AppText style={[styles.status, { color: p.isAvailable ? colors.success : colors.danger }]}>
                  {p.isAvailable ? 'Available' : 'Hidden from customers'}
                </AppText>
              </View>
              <Switch
                value={p.isAvailable}
                onValueChange={(v) => toggle(p, v)}
                trackColor={{ false: '#DDD4C7', true: '#D9AE8C' }}
                thumbColor={p.isAvailable ? colors.accent : '#FFFFFF'}
                ios_backgroundColor="#DDD4C7"
                accessibilityLabel={`${p.name} available`}
              />
            </Pressable>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.lg },
  hint: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    backgroundColor: colors.backgroundAlt,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginVertical: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadowSmall,
  },
  rowHidden: { backgroundColor: '#FBF9F5' },
  thumb: { width: 70, height: 70, borderRadius: radius.md },
  body: { flex: 1, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  status: { fontFamily: fonts.semibold, fontSize: 11, marginTop: 2 },
});
