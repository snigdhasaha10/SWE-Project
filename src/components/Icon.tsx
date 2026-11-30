import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

export type IconName = ComponentProps<typeof Ionicons>['name'];
type IconColor = ComponentProps<typeof Ionicons>['color'];

interface IconProps {
  name: IconName;
  size?: number;
  color?: IconColor;
}

/** Thin wrapper so every screen uses the same icon set (Ionicons). */
export function Icon({ name, size = 20, color = '#29251F' }: IconProps) {
  return <Ionicons name={name} size={size} color={color} />;
}
