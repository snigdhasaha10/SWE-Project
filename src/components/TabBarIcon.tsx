import type { ColorValue } from 'react-native';

import { colors } from '../theme';
import { Icon, IconName } from './Icon';

/** Filled icon when the tab is active, outline when not. */
export function TabBarIcon({ name, focused, color }: { name: string; focused: boolean; color: ColorValue }) {
  const icon = (focused ? name : `${name}-outline`) as IconName;
  return <Icon name={icon} size={23} color={typeof color === 'string' ? color : colors.textMuted} />;
}
