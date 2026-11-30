/**
 * Bundled pizza illustrations (require() gives a number id for each asset). They ship inside the app, so they always work
 * (even offline) and are used as the fallback when a photo cannot load.
 */
export const PIZZA_ART: Record<string, number> = {
  margherita: require('../../assets/images/pizzas/margherita.png'),
  pepperoni: require('../../assets/images/pizzas/pepperoni.png'),
  'bbq-chicken': require('../../assets/images/pizzas/bbq-chicken.png'),
  'cheese-lovers': require('../../assets/images/pizzas/cheese-lovers.png'),
  'chicken-supreme': require('../../assets/images/pizzas/chicken-supreme.png'),
  vegetable: require('../../assets/images/pizzas/vegetable.png'),
  'spicy-chicken': require('../../assets/images/pizzas/spicy-chicken.png'),
  mushroom: require('../../assets/images/pizzas/mushroom.png'),
  classic: require('../../assets/images/pizzas/classic.png'),
};

/** Labels shown in Menu Management when an employee picks an illustration. */
export const PIZZA_ART_OPTIONS: { key: string; label: string }[] = [
  { key: 'classic', label: 'House' },
  { key: 'margherita', label: 'Margherita' },
  { key: 'pepperoni', label: 'Pepperoni' },
  { key: 'bbq-chicken', label: 'BBQ' },
  { key: 'cheese-lovers', label: 'Cheese' },
  { key: 'chicken-supreme', label: 'Supreme' },
  { key: 'vegetable', label: 'Veggie' },
  { key: 'spicy-chicken', label: 'Spicy' },
  { key: 'mushroom', label: 'Mushroom' },
];

export const HERO_PIZZA: number = require('../../assets/images/hero-pizza.png');

export function getPizzaArt(key: string | null | undefined): number {
  return (key && PIZZA_ART[key]) || PIZZA_ART.classic;
}
