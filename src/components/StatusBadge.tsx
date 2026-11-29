import { StyleSheet, View } from 'react-native';

import { fonts, radius } from '../theme';
import type { OrderStatus } from '../types';
import { AppText } from './AppText';
import { Icon, IconName } from './Icon';

export const STATUS_STYLE: Record<OrderStatus, { bg: string; fg: string; icon: IconName }> = {
  Pending: { bg: '#FFF1D6', fg: '#8F6413', icon: 'time-outline' },
  Confirmed: { bg: '#E6EEF8', fg: '#345C8A', icon: 'checkmark-circle-outline' },
  Preparing: { bg: '#F4E6D8', fg: '#9A5F35', icon: 'flame-outline' },
  'Ready for Pickup': { bg: '#E4EFDF', fg: '#4E7D4A', icon: 'bag-check-outline' },
  Completed: { bg: '#ECE8E1', fg: '#5E564C', icon: 'checkmark-done-outline' },
  Cancelled: { bg: '#F8E3DD', fg: '#B3452F', icon: 'close-circle-outline' },
};

export function StatusBadge({ status, compact = false }: { status: OrderStatus; compact?: boolean }) {
  const s = STATUS_STYLE[status];
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }, compact && styles.compact]}>
      <Icon name={s.icon} size={compact ? 12 : 14} color={s.fg} />
      <AppText style={[styles.text, { color: s.fg }, compact && styles.compactText]} numberOfLines={1}>
        {status}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  compact: { paddingHorizontal: 8, paddingVertical: 3 },
  text: { fontFamily: fonts.semibold, fontSize: 12 },
  compactText: { fontSize: 11 },
});
