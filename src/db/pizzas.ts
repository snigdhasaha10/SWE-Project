import type { SQLiteDatabase } from 'expo-sqlite';

import { PIZZA_SIZES, SIZE_ORDER } from '../constants/sizes';
import { AppError } from '../lib/errors';
import { emitDataChange } from '../lib/events';
import type { Pizza, PizzaCategory, PizzaInput, PizzaSize, SizeCode } from '../types';

export const PIZZA_CATEGORIES: PizzaCategory[] = ['Classic', 'Chicken', 'Veggie', 'Specialty'];

interface PizzaRow {
  id: number;
  name: string;
  description: string;
  category: PizzaCategory;
  image_key: string;
  image_url: string | null;
  is_available: number;
  is_featured: number;
  is_veg: number;
  is_spicy: number;
  sort_order: number;
  avg_rating: number | null;
  review_count: number;
  ordered_count: number;
}

interface SizeRow {
  id: number;
  pizza_id: number;
  size_code: SizeCode;
  label: string;
  diameter_inches: number;
  price: number;
  is_available: number;
}

const PIZZA_SELECT = `
  SELECT p.*,
    (SELECT AVG(r.rating) FROM reviews r WHERE r.pizza_id = p.id) AS avg_rating,
    (SELECT COUNT(*) FROM reviews r WHERE r.pizza_id = p.id) AS review_count,
    (SELECT COALESCE(SUM(oi.quantity), 0)
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
      WHERE oi.pizza_id = p.id AND o.status != 'Cancelled') AS ordered_count
  FROM pizzas p`;

const toSize = (r: SizeRow): PizzaSize => ({
  id: r.id,
  pizzaId: r.pizza_id,
  sizeCode: r.size_code,
  label: r.label,
  diameterInches: r.diameter_inches,
  price: r.price,
  isAvailable: r.is_available === 1,
});

function toPizza(r: PizzaRow, sizes: PizzaSize[]): Pizza {
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    category: r.category,
    imageKey: r.image_key,
    imageUrl: r.image_url,
    isAvailable: r.is_available === 1,
    isFeatured: r.is_featured === 1,
    isVeg: r.is_veg === 1,
    isSpicy: r.is_spicy === 1,
    sortOrder: r.sort_order,
    sizes: sizes.sort((a, b) => SIZE_ORDER[a.sizeCode] - SIZE_ORDER[b.sizeCode]),
    averageRating: r.avg_rating == null ? null : Math.round(r.avg_rating * 10) / 10,
    reviewCount: r.review_count,
    orderedCount: r.ordered_count,
  };
}

async function attachSizes(db: SQLiteDatabase, rows: PizzaRow[], onlyAvailableSizes: boolean): Promise<Pizza[]> {
  if (rows.length === 0) return [];
  const placeholders = rows.map(() => '?').join(',');
  const sizeRows = await db.getAllAsync<SizeRow>(
    `SELECT * FROM pizza_sizes WHERE pizza_id IN (${placeholders}) ${onlyAvailableSizes ? 'AND is_available = 1' : ''}`,
    ...rows.map((r) => r.id),
  );
  const byPizza = new Map<number, PizzaSize[]>();
  for (const s of sizeRows) {
    const list = byPizza.get(s.pizza_id) ?? [];
    list.push(toSize(s));
    byPizza.set(s.pizza_id, list);
  }
  return rows.map((r) => toPizza(r, byPizza.get(r.id) ?? []));
}

/** Customer menu: only available pizzas that have at least one available size. */
export async function listMenuPizzas(db: SQLiteDatabase): Promise<Pizza[]> {
  const rows = await db.getAllAsync<PizzaRow>(`${PIZZA_SELECT} WHERE p.is_available = 1 ORDER BY p.sort_order, p.name`);
  const pizzas = await attachSizes(db, rows, true);
  return pizzas.filter((p) => p.sizes.length > 0);
}

/** Employee menu management: everything, including hidden pizzas and sizes. */
export async function listAllPizzas(db: SQLiteDatabase): Promise<Pizza[]> {
  const rows = await db.getAllAsync<PizzaRow>(`${PIZZA_SELECT} ORDER BY p.sort_order, p.name`);
  return attachSizes(db, rows, false);
}

/**
 * One pizza. Customers get only available sizes (and null if the pizza is hidden);
 * employees get every size.
 */
export async function getPizzaById(db: SQLiteDatabase, id: number, forCustomer = true): Promise<Pizza | null> {
  const row = await db.getFirstAsync<PizzaRow>(`${PIZZA_SELECT} WHERE p.id = ?`, id);
  if (!row) return null;
  if (forCustomer && row.is_available !== 1) return null;
  const [pizza] = await attachSizes(db, [row], forCustomer);
  if (forCustomer && pizza.sizes.length === 0) return null;
  return pizza;
}

/** Lowest available price, used for "from ৳450" labels. */
export function startingPrice(pizza: Pizza): number | null {
  const prices = pizza.sizes.filter((s) => s.isAvailable).map((s) => s.price);
  return prices.length ? Math.min(...prices) : null;
}

// ---------------------------------------------------------------- management

function assertValidPizzaInput(input: PizzaInput): void {
  const name = input.name.trim();
  if (name.length < 2 || name.length > 40) throw new AppError('Pizza name must be 2 to 40 characters.');
  const desc = input.description.trim();
  if (desc.length < 10 || desc.length > 220) throw new AppError('Description must be 10 to 220 characters.');
  if (!PIZZA_CATEGORIES.includes(input.category)) throw new AppError('Please choose a category.');
  if (input.imageUrl && !/^https:\/\/\S+$/i.test(input.imageUrl.trim())) {
    throw new AppError('Photo link must start with https://');
  }
  if (input.sizes.length !== PIZZA_SIZES.length) throw new AppError('All four sizes need a price.');
  for (const s of input.sizes) {
    if (!Number.isInteger(s.price) || s.price < 50 || s.price > 100000) {
      throw new AppError('Each price must be a whole number between ৳50 and ৳100,000.');
    }
  }
  if (!input.sizes.some((s) => s.isAvailable)) throw new AppError('At least one size must be available.');
}

async function assertUniqueName(db: SQLiteDatabase, name: string, ignoreId?: number): Promise<void> {
  const clash = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM pizzas WHERE name = ? COLLATE NOCASE AND id != ?',
    name.trim(),
    ignoreId ?? -1,
  );
  if (clash) throw new AppError('A pizza with this name already exists.');
}

export async function createPizza(db: SQLiteDatabase, input: PizzaInput): Promise<number> {
  assertValidPizzaInput(input);
  await assertUniqueName(db, input.name);
  const now = Date.now();
  let newId = 0;
  await db.withTransactionAsync(async () => {
    const maxRow = await db.getFirstAsync<{ m: number | null }>('SELECT MAX(sort_order) AS m FROM pizzas');
    const result = await db.runAsync(
      `INSERT INTO pizzas (name, description, category, image_key, image_url, is_available, is_featured, is_veg, is_spicy, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      input.name.trim(),
      input.description.trim(),
      input.category,
      input.imageKey || 'classic',
      input.imageUrl?.trim() || null,
      input.isAvailable ? 1 : 0,
      input.isFeatured ? 1 : 0,
      input.isVeg ? 1 : 0,
      input.isSpicy ? 1 : 0,
      (maxRow?.m ?? 0) + 1,
      now,
      now,
    );
    newId = result.lastInsertRowId;
    for (const size of PIZZA_SIZES) {
      const s = input.sizes.find((x) => x.sizeCode === size.code)!;
      await db.runAsync(
        'INSERT INTO pizza_sizes (pizza_id, size_code, label, diameter_inches, price, is_available) VALUES (?, ?, ?, ?, ?, ?)',
        newId,
        size.code,
        size.label,
        size.diameter,
        s.price,
        s.isAvailable ? 1 : 0,
      );
    }
  });
  emitDataChange('menu');
  return newId;
}

export async function updatePizza(db: SQLiteDatabase, id: number, input: PizzaInput): Promise<void> {
  assertValidPizzaInput(input);
  await assertUniqueName(db, input.name, id);
  const exists = await db.getFirstAsync<{ id: number }>('SELECT id FROM pizzas WHERE id = ?', id);
  if (!exists) throw new AppError('This pizza no longer exists.');

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE pizzas SET name = ?, description = ?, category = ?, image_key = ?, image_url = ?,
              is_available = ?, is_featured = ?, is_veg = ?, is_spicy = ?, updated_at = ?
        WHERE id = ?`,
      input.name.trim(),
      input.description.trim(),
      input.category,
      input.imageKey || 'classic',
      input.imageUrl?.trim() || null,
      input.isAvailable ? 1 : 0,
      input.isFeatured ? 1 : 0,
      input.isVeg ? 1 : 0,
      input.isSpicy ? 1 : 0,
      Date.now(),
      id,
    );
    for (const size of PIZZA_SIZES) {
      const s = input.sizes.find((x) => x.sizeCode === size.code)!;
      await db.runAsync(
        `INSERT INTO pizza_sizes (pizza_id, size_code, label, diameter_inches, price, is_available)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(pizza_id, size_code) DO UPDATE SET price = excluded.price, is_available = excluded.is_available`,
        id,
        size.code,
        size.label,
        size.diameter,
        s.price,
        s.isAvailable ? 1 : 0,
      );
    }
  });
  emitDataChange('menu');
}

export async function setPizzaAvailability(db: SQLiteDatabase, id: number, isAvailable: boolean): Promise<void> {
  await db.runAsync('UPDATE pizzas SET is_available = ?, updated_at = ? WHERE id = ?', isAvailable ? 1 : 0, Date.now(), id);
  emitDataChange('menu');
}

/** Quick price change for one size (used by tests and handy for future screens). */
export async function updateSizePrice(db: SQLiteDatabase, pizzaId: number, sizeCode: SizeCode, price: number): Promise<void> {
  if (!Number.isInteger(price) || price < 50 || price > 100000) {
    throw new AppError('Price must be a whole number between ৳50 and ৳100,000.');
  }
  const result = await db.runAsync('UPDATE pizza_sizes SET price = ? WHERE pizza_id = ? AND size_code = ?', price, pizzaId, sizeCode);
  if (result.changes === 0) throw new AppError('That size was not found.');
  await db.runAsync('UPDATE pizzas SET updated_at = ? WHERE id = ?', Date.now(), pizzaId);
  emitDataChange('menu');
}

/**
 * Deletes a pizza. Not allowed while it is part of an order that is still in progress,
 * because staff still need to prepare it. Past orders keep their own copy of the
 * pizza name and price, so order history stays correct. Reviews of the pizza are removed.
 */
export async function deletePizza(db: SQLiteDatabase, id: number): Promise<void> {
  const active = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(DISTINCT o.id) AS c
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
      WHERE oi.pizza_id = ? AND o.status IN ('Pending', 'Confirmed', 'Preparing', 'Ready for Pickup')`,
    id,
  );
  if (active && active.c > 0) {
    throw new AppError(
      `This pizza is part of ${active.c} active order${active.c > 1 ? 's' : ''}. Mark it unavailable instead, or delete it after those orders are finished.`,
    );
  }
  const result = await db.runAsync('DELETE FROM pizzas WHERE id = ?', id);
  if (result.changes === 0) throw new AppError('This pizza was already deleted.');
  emitDataChange('menu');
  emitDataChange('cart');
  emitDataChange('reviews');
}
