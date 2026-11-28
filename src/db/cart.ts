import type { SQLiteDatabase } from 'expo-sqlite';

import { MAX_ITEM_QUANTITY } from '../config';
import { AppError } from '../lib/errors';
import { emitDataChange } from '../lib/events';
import type { CartLine, SizeCode } from '../types';

interface CartRow {
  id: number;
  customer_id: number;
  pizza_size_id: number;
  quantity: number;
  pizza_id: number;
  pizza_name: string;
  image_key: string;
  image_url: string | null;
  size_code: SizeCode;
  size_label: string;
  diameter_inches: number;
  price: number;
  pizza_available: number;
  size_available: number;
}

/** Cart lines with the CURRENT price of each pizza size. */
export async function getCartItems(db: SQLiteDatabase, customerId: number): Promise<CartLine[]> {
  const rows = await db.getAllAsync<CartRow>(
    `SELECT c.id, c.customer_id, c.pizza_size_id, c.quantity,
            p.id AS pizza_id, p.name AS pizza_name, p.image_key, p.image_url, p.is_available AS pizza_available,
            s.size_code, s.label AS size_label, s.diameter_inches, s.price, s.is_available AS size_available
       FROM cart_items c
       JOIN pizza_sizes s ON s.id = c.pizza_size_id
       JOIN pizzas p ON p.id = s.pizza_id
      WHERE c.customer_id = ?
      ORDER BY c.added_at ASC, c.id ASC`,
    customerId,
  );
  return rows.map((r) => ({
    id: r.id,
    customerId: r.customer_id,
    pizzaId: r.pizza_id,
    pizzaSizeId: r.pizza_size_id,
    pizzaName: r.pizza_name,
    imageKey: r.image_key,
    imageUrl: r.image_url,
    sizeCode: r.size_code,
    sizeLabel: r.size_label,
    diameterInches: r.diameter_inches,
    unitPrice: r.price,
    quantity: r.quantity,
    lineTotal: r.price * r.quantity,
    isAvailable: r.pizza_available === 1 && r.size_available === 1,
  }));
}

/** Adds pizzas to the cart. Adding the same pizza + size again increases the quantity. */
export async function addToCart(db: SQLiteDatabase, customerId: number, pizzaSizeId: number, quantity: number): Promise<void> {
  if (!Number.isInteger(quantity) || quantity < 1) throw new AppError('Quantity must be at least 1.');

  const size = await db.getFirstAsync<{ size_ok: number; pizza_ok: number }>(
    `SELECT s.is_available AS size_ok, p.is_available AS pizza_ok
       FROM pizza_sizes s JOIN pizzas p ON p.id = s.pizza_id WHERE s.id = ?`,
    pizzaSizeId,
  );
  if (!size || size.size_ok !== 1 || size.pizza_ok !== 1) {
    throw new AppError('Sorry, this pizza size is not available right now.');
  }

  const existing = await db.getFirstAsync<{ id: number; quantity: number }>(
    'SELECT id, quantity FROM cart_items WHERE customer_id = ? AND pizza_size_id = ?',
    customerId,
    pizzaSizeId,
  );
  if (existing) {
    const next = existing.quantity + quantity;
    if (next > MAX_ITEM_QUANTITY) {
      throw new AppError(`You can order up to ${MAX_ITEM_QUANTITY} of the same pizza and size.`);
    }
    await db.runAsync('UPDATE cart_items SET quantity = ? WHERE id = ?', next, existing.id);
  } else {
    if (quantity > MAX_ITEM_QUANTITY) {
      throw new AppError(`You can order up to ${MAX_ITEM_QUANTITY} of the same pizza and size.`);
    }
    await db.runAsync(
      'INSERT INTO cart_items (customer_id, pizza_size_id, quantity, added_at) VALUES (?, ?, ?, ?)',
      customerId,
      pizzaSizeId,
      quantity,
      Date.now(),
    );
  }
  emitDataChange('cart');
}

export async function setCartItemQuantity(db: SQLiteDatabase, customerId: number, cartItemId: number, quantity: number): Promise<void> {
  if (!Number.isInteger(quantity)) throw new AppError('Invalid quantity.');
  if (quantity <= 0) {
    await removeCartItem(db, customerId, cartItemId);
    return;
  }
  if (quantity > MAX_ITEM_QUANTITY) {
    throw new AppError(`You can order up to ${MAX_ITEM_QUANTITY} of the same pizza and size.`);
  }
  await db.runAsync('UPDATE cart_items SET quantity = ? WHERE id = ? AND customer_id = ?', quantity, cartItemId, customerId);
  emitDataChange('cart');
}

export async function removeCartItem(db: SQLiteDatabase, customerId: number, cartItemId: number): Promise<void> {
  await db.runAsync('DELETE FROM cart_items WHERE id = ? AND customer_id = ?', cartItemId, customerId);
  emitDataChange('cart');
}

export async function clearCart(db: SQLiteDatabase, customerId: number): Promise<void> {
  await db.runAsync('DELETE FROM cart_items WHERE customer_id = ?', customerId);
  emitDataChange('cart');
}
