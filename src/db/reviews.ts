import type { SQLiteDatabase } from 'expo-sqlite';

import { AppError } from '../lib/errors';
import { emitDataChange } from '../lib/events';
import { validateReviewComment } from '../lib/validation';
import type { RatingSummary, Review, ReviewEligibility } from '../types';

interface ReviewRow {
  id: number;
  customer_id: number;
  customer_name: string;
  pizza_id: number;
  pizza_name: string;
  rating: number;
  comment: string;
  created_at: number;
}

const REVIEW_SELECT = `
  SELECT r.id, r.customer_id, c.full_name AS customer_name, r.pizza_id, p.name AS pizza_name,
         r.rating, r.comment, r.created_at
    FROM reviews r
    JOIN customers c ON c.id = r.customer_id
    JOIN pizzas p ON p.id = r.pizza_id`;

const toReview = (r: ReviewRow): Review => ({
  id: r.id,
  customerId: r.customer_id,
  customerName: r.customer_name,
  pizzaId: r.pizza_id,
  pizzaName: r.pizza_name,
  rating: r.rating,
  comment: r.comment,
  createdAt: r.created_at,
});

/**
 * A customer may review a pizza only if they ordered it (in any order that was
 * not cancelled), and only once per pizza.
 */
export async function getReviewEligibility(db: SQLiteDatabase, customerId: number, pizzaId: number): Promise<ReviewEligibility> {
  const purchased = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
      WHERE o.customer_id = ? AND oi.pizza_id = ? AND o.status != 'Cancelled'`,
    customerId,
    pizzaId,
  );
  const reviewed = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM reviews WHERE customer_id = ? AND pizza_id = ?',
    customerId,
    pizzaId,
  );
  return { hasPurchased: (purchased?.c ?? 0) > 0, alreadyReviewed: !!reviewed };
}

/** pizza ids this customer has already reviewed (used to hide "Write review" buttons). */
export async function getReviewedPizzaIds(db: SQLiteDatabase, customerId: number): Promise<Set<number>> {
  const rows = await db.getAllAsync<{ pizza_id: number }>('SELECT pizza_id FROM reviews WHERE customer_id = ?', customerId);
  return new Set(rows.map((r) => r.pizza_id));
}

export async function submitReview(
  db: SQLiteDatabase,
  customerId: number,
  pizzaId: number,
  rating: number,
  comment: string,
): Promise<number> {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new AppError('Please choose a rating from 1 to 5 stars.');
  const commentError = validateReviewComment(comment);
  if (commentError) throw new AppError(commentError);

  const pizza = await db.getFirstAsync<{ id: number }>('SELECT id FROM pizzas WHERE id = ?', pizzaId);
  if (!pizza) throw new AppError('This pizza is no longer on the menu.');

  const eligibility = await getReviewEligibility(db, customerId, pizzaId);
  if (!eligibility.hasPurchased) throw new AppError('You can review a pizza after you have ordered it.');
  if (eligibility.alreadyReviewed) throw new AppError('You have already reviewed this pizza. Thank you!');

  const result = await db.runAsync(
    'INSERT INTO reviews (customer_id, pizza_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?)',
    customerId,
    pizzaId,
    rating,
    comment.trim(),
    Date.now(),
  );
  emitDataChange('reviews');
  emitDataChange('menu');
  return result.lastInsertRowId;
}

export async function listReviewsForCustomer(db: SQLiteDatabase, customerId: number): Promise<Review[]> {
  const rows = await db.getAllAsync<ReviewRow>(`${REVIEW_SELECT} WHERE r.customer_id = ? ORDER BY r.created_at DESC`, customerId);
  return rows.map(toReview);
}

export async function listReviewsForPizza(db: SQLiteDatabase, pizzaId: number, limit = 20): Promise<Review[]> {
  const rows = await db.getAllAsync<ReviewRow>(
    `${REVIEW_SELECT} WHERE r.pizza_id = ? ORDER BY r.created_at DESC LIMIT ?`,
    pizzaId,
    limit,
  );
  return rows.map(toReview);
}

/** Every review (employees). Pass a pizzaId to filter by pizza variety. */
export async function listAllReviews(db: SQLiteDatabase, pizzaId?: number | null): Promise<Review[]> {
  const rows = pizzaId
    ? await db.getAllAsync<ReviewRow>(`${REVIEW_SELECT} WHERE r.pizza_id = ? ORDER BY r.created_at DESC`, pizzaId)
    : await db.getAllAsync<ReviewRow>(`${REVIEW_SELECT} ORDER BY r.created_at DESC`);
  return rows.map(toReview);
}

/** Average rating and review count for every pizza on the menu. */
export async function getRatingSummaries(db: SQLiteDatabase): Promise<RatingSummary[]> {
  const rows = await db.getAllAsync<{ pizza_id: number; pizza_name: string; avg_rating: number | null; review_count: number }>(
    `SELECT p.id AS pizza_id, p.name AS pizza_name, AVG(r.rating) AS avg_rating, COUNT(r.id) AS review_count
       FROM pizzas p LEFT JOIN reviews r ON r.pizza_id = p.id
      GROUP BY p.id
      ORDER BY review_count DESC, p.sort_order`,
  );
  return rows.map((r) => ({
    pizzaId: r.pizza_id,
    pizzaName: r.pizza_name,
    averageRating: r.avg_rating == null ? null : Math.round(r.avg_rating * 10) / 10,
    reviewCount: r.review_count,
  }));
}
