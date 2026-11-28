import { Platform, TextStyle, ViewStyle } from 'react-native';

/** Brand colour palette (from the project brief). */
export const colors = {
  background: '#F8F6F0', // primary background (off-white)
  backgroundAlt: '#FFF8E9', // secondary background (cream white)
  card: '#FFFFFF',
  text: '#29251F',
  textMuted: '#81786D',
  accent: '#B87545',
  accentDark: '#9A5F35',
  accentSoft: '#F4E6D8',
  border: '#EAE2D5',
  white: '#FFFFFF',
  danger: '#B3452F',
  dangerSoft: '#F8E3DD',
  success: '#4E7D4A',
  successSoft: '#E4EFDF',
  star: '#D99A2B',
  overlay: 'rgba(41, 37, 31, 0.45)',
};

/** Font family names. They match the keys passed to useFonts() in the root layout. */
export const fonts = {
  display: 'PlayfairDisplay_700Bold',
  displayHeavy: 'PlayfairDisplay_800ExtraBold',
  regular: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semibold: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
};

/** Soft card shadow that looks similar on Android and iOS. */
export const shadow: ViewStyle = Platform.select({
  ios: {
    shadowColor: '#29251F',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  default: {
    elevation: 3,
    shadowColor: '#29251F',
  },
}) as ViewStyle;

export const shadowSmall: ViewStyle = Platform.select({
  ios: {
    shadowColor: '#29251F',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  default: {
    elevation: 1.5,
    shadowColor: '#29251F',
  },
}) as ViewStyle;

export type TypographyVariant =
  | 'display'
  | 'title'
  | 'heading'
  | 'subheading'
  | 'body'
  | 'bodyMedium'
  | 'small'
  | 'label'
  | 'caption'
  | 'price';

/** Text presets used by <AppText variant="..."> */
export const typography: Record<TypographyVariant, TextStyle> = {
  display: { fontFamily: fonts.display, fontSize: 34, lineHeight: 40, color: colors.text },
  title: { fontFamily: fonts.display, fontSize: 26, lineHeight: 32, color: colors.text },
  heading: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26, color: colors.text },
  subheading: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.text },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22, color: colors.text },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.textMuted },
  label: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, color: colors.text },
  caption: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 14, color: colors.textMuted, letterSpacing: 0.6 },
  price: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.accent },
};
