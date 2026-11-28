import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon, IconName } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { Screen } from '@/components/Screen';
import { HERO_PIZZA } from '@/constants/pizzaArt';
import { useSession } from '@/context/SessionContext';
import { colors, fonts, radius, shadow, spacing } from '@/theme';

/** Welcome screen: choose Customer or Employee. */
export default function WelcomeScreen() {
  const { session } = useSession();
  const { width } = useWindowDimensions();

  // Logged in? The root layout sends the user to their dashboard.
  if (session) return null;

  const heroSize = Math.min(width * 0.82, 360);

  return (
    <Screen backgroundColor={colors.backgroundAlt}>
      <View style={styles.top}>
        <Logo size="md" showTagline />
      </View>

      <View style={[styles.heroWrap, { height: heroSize * 0.92 }]}>
        <View style={[styles.heroGlow, { width: heroSize * 0.98, height: heroSize * 0.98, borderRadius: heroSize }]} />
        <Image source={HERO_PIZZA} style={{ width: heroSize, height: heroSize }} contentFit="contain" />
      </View>

      <AppText variant="title" align="center" style={styles.headline}>
        Hand-stretched pizzas,{'\n'}big enough to share.
      </AppText>
      <AppText variant="small" align="center" style={styles.sub}>
        From 10-inch personal pies to 24-inch party pizzas, baked fresh for every order.
      </AppText>

      <AppText variant="caption" align="center" style={styles.continueAs}>
        CONTINUE AS
      </AppText>

      <RoleCard
        icon="person-outline"
        title="Customer"
        description="Browse the menu, order pizza and track your orders"
        onPress={() => router.push('/auth/customer-login')}
        primary
      />
      <RoleCard
        icon="briefcase-outline"
        title="Employee"
        description="Manage orders, the menu and customer reviews"
        onPress={() => router.push('/auth/employee-login')}
      />

      <View style={styles.footerRow}>
        <Icon name="cash-outline" size={14} color={colors.textMuted} />
        <AppText variant="small">Cash on delivery</AppText>
        <View style={styles.dot} />
        <Icon name="phone-portrait-outline" size={14} color={colors.textMuted} />
        <AppText variant="small">Your data stays on this device</AppText>
      </View>
    </Screen>
  );
}

interface RoleCardProps {
  icon: IconName;
  title: string;
  description: string;
  onPress: () => void;
  primary?: boolean;
}

function RoleCard({ icon, title, description, onPress, primary = false }: RoleCardProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.roleCard, primary && styles.rolePrimary, pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] }]}
      accessibilityRole="button"
      accessibilityLabel={`Continue as ${title}`}
    >
      <View style={[styles.roleIcon, primary && styles.roleIconPrimary]}>
        <Icon name={icon} size={24} color={primary ? colors.text : colors.accent} />
      </View>
      <View style={styles.roleText}>
        <AppText style={[styles.roleTitle, primary && { color: colors.white }]}>{title}</AppText>
        <AppText variant="small" style={primary ? { color: '#D8CFC3' } : undefined}>
          {description}
        </AppText>
      </View>
      <Icon name="arrow-forward" size={20} color={primary ? colors.white : colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  top: { paddingTop: spacing.xxl, alignItems: 'center' },
  heroWrap: { alignItems: 'center', justifyContent: 'center', marginTop: spacing.md },
  heroGlow: { position: 'absolute', backgroundColor: '#F6E7D3' },
  headline: { marginTop: spacing.sm },
  sub: { marginTop: spacing.sm, paddingHorizontal: spacing.lg, fontSize: 14, lineHeight: 20 },
  continueAs: { marginTop: spacing.xxl, marginBottom: spacing.md, letterSpacing: 2 },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow,
  },
  rolePrimary: { backgroundColor: colors.text, borderColor: colors.text },
  roleIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleIconPrimary: { backgroundColor: '#F3E3D1' },
  roleText: { flex: 1, gap: 2 },
  roleTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: spacing.lg,
    flexWrap: 'wrap',
  },
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.textMuted, marginHorizontal: 4 },
});
