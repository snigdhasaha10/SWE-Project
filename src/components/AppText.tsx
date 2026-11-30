import { Text, TextProps } from 'react-native';

import { typography, TypographyVariant } from '../theme';

interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: string;
  align?: 'left' | 'center' | 'right';
}

/** Text with the app's fonts. Use variant="title", "body", "small", etc. */
export function AppText({ variant = 'body', color, align, style, ...rest }: AppTextProps) {
  return (
    <Text
      {...rest}
      style={[typography[variant], color ? { color } : null, align ? { textAlign: align } : null, style]}
    />
  );
}
