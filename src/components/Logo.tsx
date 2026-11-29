import { StyleSheet, View } from 'react-native';

import { colors, fonts } from '../theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  align?: 'center' | 'left';
}

const SIZES = {
  sm: { mark: 34, icon: 18, text: 20 },
  md: { mark: 44, icon: 22, text: 26 },
  lg: { mark: 60, icon: 30, text: 36 },
};

/** Text-based Pizza Place logo with a small pizza mark. */
export function Logo({ size = 'md', showTagline = false, align = 'center' }: LogoProps) {
  const s = SIZES[size];
  return (
    <View style={{ alignItems: align === 'center' ? 'center' : 'flex-start' }}>
      <View style={styles.row}>
        <View style={[styles.mark, { width: s.mark, height: s.mark, borderRadius: s.mark / 2 }]}>
          <Icon name="pizza" size={s.icon} color={colors.white} />
        </View>
        <AppText style={[styles.word, { fontSize: s.text, lineHeight: s.text * 1.2 }]}>
          Pizza <AppText style={[styles.word, styles.accent, { fontSize: s.text, lineHeight: s.text * 1.2 }]}>Place</AppText>
        </AppText>
      </View>
      {showTagline ? (
        <AppText style={[styles.tagline, { textAlign: align }]}>BIG SLICES. BIGGER TASTE.</AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mark: { backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  word: { fontFamily: fonts.displayHeavy, color: colors.text },
  accent: { color: colors.accent },
  tagline: {
    fontFamily: fonts.bold,
    fontSize: 12,
    letterSpacing: 3,
    color: colors.textMuted,
    marginTop: 10,
  },
});
