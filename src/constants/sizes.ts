import type { SizeCode } from '../types';

/** The four pizza sizes every pizza is offered in. Prices live in the database. */
export const PIZZA_SIZES: { code: SizeCode; label: string; diameter: number; defaultPrice: number }[] = [
  { code: 'S', label: 'Small', diameter: 10, defaultPrice: 450 },
  { code: 'M', label: 'Medium', diameter: 16, defaultPrice: 850 },
  { code: 'L', label: 'Large', diameter: 18, defaultPrice: 1050 },
  { code: 'XL', label: 'Extra Large', diameter: 24, defaultPrice: 1650 },
];

export const SIZE_ORDER: Record<SizeCode, number> = { S: 0, M: 1, L: 2, XL: 3 };
