import type { SQLiteDatabase } from 'expo-sqlite';

import { DEFAULT_DELIVERY_FEE, DEFAULT_EMPLOYEE_ACCESS_CODE, DEMO_EMPLOYEE } from '../config';
import { PIZZA_SIZES } from '../constants/sizes';
import type { PizzaCategory } from '../types';

/** Free-to-use photos from Pexels (pexels.com/license). The app falls back to the bundled illustration if a photo fails. */
function pexels(id: number): string {
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=800`;
}

interface SeedPizza {
  name: string;
  description: string;
  category: PizzaCategory;
  imageKey: string;
  imageUrl: string;
  isVeg: boolean;
  isSpicy: boolean;
  isFeatured: boolean;
}

export const SEED_PIZZAS: SeedPizza[] = [
  {
    name: 'Margherita Pizza',
    description: 'San Marzano tomato sauce, fresh mozzarella pools, basil leaves and a drizzle of olive oil. Simple and classic.',
    category: 'Classic',
    imageKey: 'margherita',
    imageUrl: pexels(14590497),
    isVeg: true,
    isSpicy: false,
    isFeatured: false,
  },
  {
    name: 'Pepperoni Pizza',
    description: 'A generous layer of halal beef pepperoni over stretchy mozzarella and our slow-cooked tomato sauce.',
    category: 'Classic',
    imageKey: 'pepperoni',
    imageUrl: pexels(803290),
    isVeg: false,
    isSpicy: false,
    isFeatured: true,
  },
  {
    name: 'BBQ Chicken Pizza',
    description: 'Smoky barbecue sauce base, grilled chicken, red onion and fresh coriander, finished with a BBQ drizzle.',
    category: 'Chicken',
    imageKey: 'bbq-chicken',
    imageUrl: pexels(1166120),
    isVeg: false,
    isSpicy: false,
    isFeatured: true,
  },
  {
    name: 'Cheese Lovers Pizza',
    description: 'Mozzarella, cheddar and parmesan baked until golden and bubbling. For people who want extra cheese.',
    category: 'Specialty',
    imageKey: 'cheese-lovers',
    imageUrl: pexels(13724267),
    isVeg: true,
    isSpicy: false,
    isFeatured: true,
  },
  {
    name: 'Chicken Supreme Pizza',
    description: 'Roast chicken, mushrooms, green capsicum, black olives and onion on a rich tomato and cheese base.',
    category: 'Chicken',
    imageKey: 'chicken-supreme',
    imageUrl: pexels(11485215),
    isVeg: false,
    isSpicy: false,
    isFeatured: false,
  },
  {
    name: 'Vegetable Pizza',
    description: 'Tri-colour capsicum, sweet corn, tomato, olives and onion. Colourful, crunchy and fully vegetarian.',
    category: 'Veggie',
    imageKey: 'vegetable',
    imageUrl: pexels(2619967),
    isVeg: true,
    isSpicy: false,
    isFeatured: false,
  },
  {
    name: 'Spicy Chicken Pizza',
    description: 'Chilli-marinated chicken, jalapeños, red chilli and onion on a hot tomato base. Brings real heat.',
    category: 'Chicken',
    imageKey: 'spicy-chicken',
    imageUrl: pexels(9792460),
    isVeg: false,
    isSpicy: true,
    isFeatured: true,
  },
  {
    name: 'Mushroom Pizza',
    description: 'Sautéed button mushrooms, garlic and herbs over mozzarella and a light tomato sauce.',
    category: 'Veggie',
    imageKey: 'mushroom',
    imageUrl: pexels(12264180),
    isVeg: true,
    isSpicy: false,
    isFeatured: false,
  },
];

/** Inserts the demo data. Called once, inside the first-launch transaction. */
export async function seedDatabase(db: SQLiteDatabase): Promise<void> {
  const now = Date.now();

  await db.runAsync('INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)', 'employee_access_code', DEFAULT_EMPLOYEE_ACCESS_CODE);
  await db.runAsync('INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)', 'delivery_fee', String(DEFAULT_DELIVERY_FEE));

  await db.runAsync(
    'INSERT OR IGNORE INTO employees (full_name, phone, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)',
    DEMO_EMPLOYEE.fullName,
    DEMO_EMPLOYEE.phone,
    DEMO_EMPLOYEE.passwordHash,
    'Manager',
    now,
  );

  for (let i = 0; i < SEED_PIZZAS.length; i++) {
    const p = SEED_PIZZAS[i];
    const result = await db.runAsync(
      `INSERT INTO pizzas (name, description, category, image_key, image_url, is_available, is_featured, is_veg, is_spicy, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`,
      p.name,
      p.description,
      p.category,
      p.imageKey,
      p.imageUrl,
      p.isFeatured ? 1 : 0,
      p.isVeg ? 1 : 0,
      p.isSpicy ? 1 : 0,
      i + 1,
      now,
      now,
    );
    for (const size of PIZZA_SIZES) {
      await db.runAsync(
        'INSERT INTO pizza_sizes (pizza_id, size_code, label, diameter_inches, price, is_available) VALUES (?, ?, ?, ?, ?, 1)',
        result.lastInsertRowId,
        size.code,
        size.label,
        size.diameter,
        size.defaultPrice,
      );
    }
  }
}
