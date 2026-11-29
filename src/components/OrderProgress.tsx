import { StyleSheet, View } from 'react-native';

import { formatDateTime } from '../lib/format';
import { colors, fonts, spacing } from '../theme';
import type { OrderStatus, OrderStatusChange } from '../types';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { STATUS_STYLE } from './StatusBadge';

const STEPS: { status: OrderStatus; short: string }[] = [
  { status: 'Pending', short: 'Placed' },
  { status: 'Confirmed', short: 'Confirmed' },
  { status: 'Preparing', short: 'Preparing' },
  { status: 'Ready for Pickup', short: 'Ready' },
  { status: 'Completed', short: 'Done' },
];

/** Horizontal 5-step tracker: Placed > Confirmed > Preparing > Ready > Done. */
export function OrderProgress({ status }: { status: OrderStatus }) {
  if (status === 'Cancelled') {
    return (
      <View style={styles.cancelled}>
        <Icon name="close-circle" size={20} color={colors.danger} />
        <AppText style={styles.cancelledText}>This order was cancelled.</AppText>
      </View>
    );
  }
  const currentIndex = STEPS.findIndex((s) => s.status === status);
  return (
    <View style={styles.track}>
      {STEPS.map((step, i) => {
        const done = i <= currentIndex;
        return (
          <View key={step.status} style={styles.step}>
            <View style={styles.lineRow}>
              <View style={[styles.line, i === 0 && styles.hidden, i <= currentIndex && styles.lineDone]} />
              <View style={[styles.dot, done && styles.dotDone, i === currentIndex && styles.dotCurrent]}>
                {done ? <Icon name="checkmark" size={12} color={colors.white} /> : null}
              </View>
              <View style={[styles.line, i === STEPS.length - 1 && styles.hidden, i < currentIndex && styles.lineDone]} />
            </View>
            <AppText style={[styles.stepLabel, done && styles.stepLabelDone]} numberOfLines={1}>
              {step.short}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

/** Vertical list of every saved status change with its time. */
export function StatusHistory({ history }: { history: OrderStatusChange[] }) {
  return (
    <View>
      {history.map((h, i) => {
        const s = STATUS_STYLE[h.status];
        const last = i === history.length - 1;
        return (
          <View key={h.id} style={styles.historyRow}>
            <View style={styles.historyRail}>
              <View style={[styles.historyDot, { backgroundColor: s.bg, borderColor: s.fg }]}>
                <Icon name={s.icon} size={12} color={s.fg} />
              </View>
              {!last ? <View style={styles.historyLine} /> : null}
            </View>
            <View style={styles.historyText}>
              <AppText style={styles.historyStatus}>{h.status}</AppText>
              <AppText variant="small">
                {formatDateTime(h.changedAt)} · by {h.changedByLabel}
              </AppText>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row' },
  step: { flex: 1, alignItems: 'center' },
  lineRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  line: { flex: 1, height: 3, backgroundColor: colors.border },
  lineDone: { backgroundColor: colors.accent },
  hidden: { opacity: 0 },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: { backgroundColor: colors.accent, borderColor: colors.accent },
  dotCurrent: { transform: [{ scale: 1.15 }] },
  stepLabel: { fontFamily: fonts.medium, fontSize: 11, color: colors.textMuted, marginTop: 6 },
  stepLabelDone: { color: colors.text, fontFamily: fonts.semibold },
  cancelled: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerSoft,
    padding: spacing.md,
    borderRadius: 12,
  },
  cancelledText: { fontFamily: fonts.semibold, color: colors.danger, fontSize: 14 },
  historyRow: { flexDirection: 'row', gap: spacing.md },
  historyRail: { alignItems: 'center', width: 26 },
  historyDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyLine: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 2, minHeight: 18 },
  historyText: { flex: 1, paddingBottom: spacing.lg },
  historyStatus: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
});
