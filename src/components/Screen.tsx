import { ReactElement, ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  RefreshControlProps,
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing } from '../theme';

interface ScreenProps {
  children: ReactNode;
  /** Wrap content in a ScrollView (default true). */
  scroll?: boolean;
  /** Add the standard side padding (default true). */
  padded?: boolean;
  /** Add space for the phone's status bar / notch (default true). */
  safeTop?: boolean;
  /** Add space for the home indicator. Turn off on tab screens (the tab bar handles it). */
  safeBottom?: boolean;
  /** Move content up when the keyboard opens (forms). */
  keyboard?: boolean;
  /** Fixed area at the bottom (for example a checkout button). */
  footer?: ReactNode;
  header?: ReactNode;
  refreshControl?: ReactElement<RefreshControlProps>;
  backgroundColor?: string;
  contentStyle?: StyleProp<ViewStyle>;
}

/** Standard page wrapper: background colour, safe areas, scrolling and keyboard handling. */
export function Screen({
  children,
  scroll = true,
  padded = true,
  safeTop = true,
  safeBottom = true,
  keyboard = false,
  footer,
  header,
  refreshControl,
  backgroundColor = colors.background,
  contentStyle,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = footer ? spacing.lg : (safeBottom ? insets.bottom : 0) + spacing.xxl;

  const body = scroll ? (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[padded && styles.padded, { paddingBottom: bottomPad }, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, padded && styles.padded, contentStyle]}>{children}</View>
  );

  const content = (
    <>
      {header}
      {body}
      {footer ? (
        <View style={[styles.footer, { paddingBottom: (safeBottom ? insets.bottom : 0) + spacing.md }]}>{footer}</View>
      ) : null}
    </>
  );

  return (
    <View style={[styles.flex, { backgroundColor, paddingTop: safeTop ? insets.top : 0 }]}>
      {keyboard ? (
        <KeyboardAvoidingView style={styles.flex} behavior="padding">
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  padded: { paddingHorizontal: spacing.xl },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    backgroundColor: colors.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
