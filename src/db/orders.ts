import type { SQLiteDatabase } from 'expo-sqlite';

import { AppError } from '../lib/errors';
import { emitDataChange } from '../lib/events';
import { toLocalDateString, toLocalTimeString } from '../lib/format';
import type {
  Employee,
  OrderDetail,
  OrderItem,
  OrderStats,
  OrderStatus,
  OrderStatusChange,
  OrderSummary,
} from '../types';
import { getCustomerById } from './auth';
import { getCartItems } from './cart';
import { getDeliveryFee } from './settings';

// ---------------------------------------------------------------- status rules

/** The normal next step for each status (null = finished). */
export const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  Pending: 'Confirmed',
  Confirmed: 'Preparing',
  Preparing: 'Ready for Pickup',
  'Ready for Pickup': 'Completed',
  Completed: null,
  Cancelled: null,
};

/** Statuses from which an order can still be cancelled. */
export const CANCELLABLE: OrderStatus[] = ['Pending', 'Confirmed', 'Preparing'];

export const ACTIVE_STATUSES: OrderStatus[] = ['Pending', 'Confirmed', 'Preparing', 'Ready for Pickup'];

export function allowedNextStatuses(current: OrderStatus): OrderStatus[] {
  const list: OrderStatus[] = [];
  const next = NEXT_STATUS[current];
  if (next) list.push(next);
  if (CANCELLABLE.includes(current)) list.push('Cancelled');
  return list;
}

// ---------------------------------------------------------------- row mapping

interface OrderRow {
  id: number;
  order_code: string;
  customer_id: number;
  customer_name: string;
  customer_phone: string;
  status: OrderStatus;
  payment_method: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  note: string | null;
  order_date: string;
  order_time: string;
  created_at: number;
  updated_at: number;
  handled_by_name: string | null;
}

interface ItemRow {
  id: number;
  order_id: number;
  pizza_id: number | null;
  pizza_name: string;
  size_label: string;
  diameter_inches: number;
  unit_price: number;
  quantity: number;
  line_total: number;
}

const ORDER_SELECT = `
  SELECT o.*, e.full_name AS handled_by_name
    FROM orders o
    LEFT JOIN employees e ON e.id = o.handled_by_employee_id`;

const toItem = (r: ItemRow): OrderItem => ({
  id: r.id,
  orderId: r.order_id,
  pizzaId: r.pizza_id,
  pizzaName: r.pizza_name,
  sizeLabel: r.size_label,
  diameterInches: r.diameter_inches,
  unitPrice: r.unit_price,
  quantity: r.quantity,
  lineTotal: r.line_total,
});

function toSummary(r: OrderRow, items: OrderItem[]): OrderSummary {
  return {
    id: r.id,
    orderCode: r.order_code,
    customerId: r.customer_id,
    customerName: r.customer_name,
    customerPhone: r.customer_phone,
    status: r.status,
    paymentMethod: r.payment_method,
    subtotal: r.subtotal,
    deliveryFee: r.delivery_fee,
    total: r.total,
    note: r.note,
    orderDate: r.order_date,
    orderTime: r.order_time,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    handledByName: r.handled_by_name,
    items,
  };
}

async function withItems(db: SQLiteDatabase, rows: OrderRow[]): Promise<OrderSummary[]> {
  if (rows.length === 0) return [];
  const placeholders = rows.map(() => '?').join(',');
  const itemRows = await db.getAllAsync<ItemRow>(
    `SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id`,
    ...rows.map((r) => r.id),
  );
  const byOrder = new Map<number, OrderItem[]>();
  for (const it of itemRows) {
    const list = byOrder.get(it.order_id) ?? [];
    list.push(toItem(it));
    byOrder.set(it.order_id, list);
  }
  return rows.map((r) => toSummary(r, byOrder.get(r.id) ?? []));
}

// ---------------------------------------------------------------- order id

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I to avoid confusion

/** e.g. "PP-261128-7KQ4" (PP + date + 4 random characters). */
function makeOrderCode(date: Date): string {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  let suffix = '';
  for (let i = 0; i < 4; i++) suffix += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return `PP-${yy}${mm}${dd}-${suffix}`;
}

async function uniqueOrderCode(db: SQLiteDatabase, date: Date): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const code = makeOrderCode(date);
    const clash = await db.getFirstAsync<{ id: number }>('SELECT id FROM orders WHERE order_code = ?', code);
    if (!clash) return code;
  }
  throw new AppError('Could not create an order ID. Please try again.');
}

// ---------------------------------------------------------------- placing orders

export interface PlacedOrder {
  orderId: number;
  orderCode: string;
}

/**
 * Turns the customer's cart into an order (Cash on Delivery).
 * Everything happens inside one transaction: if any step fails, nothing is saved
 * and the cart is left untouched.
 */
export async function placeOrder(db: SQLiteDatabase, customerId: number, note?: string): Promise<PlacedOrder> {
  const cleanNote = note?.trim() ? note.trim().slice(0, 300) : null;
  let placed = null as PlacedOrder | null;

  await db.withTransactionAsync(async () => {
    const customer = await getCustomerById(db, customerId);
    if (!customer) throw new AppError('Your account could not be found. Please log in again.');

    const lines = await getCartItems(db, customerId);
    if (lines.length === 0) throw new AppError('Your cart is empty.');
    if (lines.some((l) => !l.isAvailable)) {
      throw new AppError('Some items in your cart are no longer available. Please remove them first.');
    }

    const deliveryFee = await getDeliveryFee(db);
    const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
    const total = subtotal + deliveryFee;

    // The device's local date and time at the moment the order is placed.
    const now = new Date();
    const orderCode = await uniqueOrderCode(db, now);
    const createdAt = now.getTime();

    const orderResult = await db.runAsync(
      `INSERT INTO orders (order_code, customer_id, customer_name, customer_phone, status, payment_method,
                           subtotal, delivery_fee, total, note, order_date, order_time, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'Pending', 'Cash on Delivery', ?, ?, ?, ?, ?, ?, ?, ?)`,
      orderCode,
      customer.id,
      customer.fullName,
      customer.phone,
      subtotal,
      deliveryFee,
      total,
      cleanNote,
      toLocalDateString(now),
      toLocalTimeString(now),
      createdAt,
      createdAt,
    );
    const orderId = orderResult.lastInsertRowId;

    for (const line of lines) {
      await db.runAsync(
        `INSERT INTO order_items (order_id, pizza_id, pizza_size_id, pizza_name, size_label, diameter_inches, unit_price, quantity, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        orderId,
        line.pizzaId,
        line.pizzaSizeId,
        line.pizzaName,
        line.sizeLabel,
        line.diameterInches,
        line.unitPrice,
        line.quantity,
        line.unitPrice * line.quantity,
      );
    }

    await db.runAsync(
      `INSERT INTO order_status_history (order_id, status, changed_at, changed_by_employee_id, changed_by_label)
       VALUES (?, 'Pending', ?, NULL, 'Customer')`,
      orderId,
      createdAt,
    );

    await db.runAsync('DELETE FROM cart_items WHERE customer_id = ?', customerId);
    placed = { orderId, orderCode };
  });

  if (!placed) throw new AppError('The order could not be placed. Please try again.');
  emitDataChange('orders');
  emitDataChange('cart');
  return placed;
}

// ---------------------------------------------------------------- reading orders

export async function listOrdersForCustomer(db: SQLiteDatabase, customerId: number): Promise<OrderSummary[]> {
  const rows = await db.getAllAsync<OrderRow>(`${ORDER_SELECT} WHERE o.customer_id = ? ORDER BY o.created_at DESC, o.id DESC`, customerId);
  return withItems(db, rows);
}

export type OrderFilter = OrderStatus | 'All' | 'Active';

export async function listAllOrders(db: SQLiteDatabase, filter: OrderFilter = 'All', search = ''): Promise<OrderSummary[]> {
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (filter === 'Active') {
    where.push(`o.status IN (${ACTIVE_STATUSES.map(() => '?').join(',')})`);
    params.push(...ACTIVE_STATUSES);
  } else if (filter !== 'All') {
    where.push('o.status = ?');
    params.push(filter);
  }
  const q = search.trim();
  if (q) {
    where.push('(o.order_code LIKE ? OR o.customer_phone LIKE ? OR o.customer_name LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  const sql = `${ORDER_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY o.created_at DESC, o.id DESC`;
  const rows = await db.getAllAsync<OrderRow>(sql, ...params);
  return withItems(db, rows);
}

/**
 * Full order with its status history.
 * Pass customerId when a customer is asking, so they can only open their own orders.
 */
export async function getOrderDetail(db: SQLiteDatabase, orderId: number, customerId?: number): Promise<OrderDetail | null> {
  const row = await db.getFirstAsync<OrderRow>(`${ORDER_SELECT} WHERE o.id = ?`, orderId);
  if (!row) return null;
  if (customerId != null && row.customer_id !== customerId) return null;
  const [summary] = await withItems(db, [row]);
  const historyRows = await db.getAllAsync<{
    id: number;
    order_id: number;
    status: OrderStatus;
    changed_at: number;
    changed_by_label: string;
  }>('SELECT id, order_id, status, changed_at, changed_by_label FROM order_status_history WHERE order_id = ? ORDER BY changed_at, id', orderId);
  const history: OrderStatusChange[] = historyRows.map((h) => ({
    id: h.id,
    orderId: h.order_id,
    status: h.status,
    changedAt: h.changed_at,
    changedByLabel: h.changed_by_label,
  }));
  return { ...summary, history };
}

// ---------------------------------------------------------------- status updates

async function writeStatus(
  db: SQLiteDatabase,
  orderId: number,
  newStatus: OrderStatus,
  employeeId: number | null,
  label: string,
): Promise<void> {
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE orders SET status = ?, updated_at = ?, handled_by_employee_id = COALESCE(?, handled_by_employee_id) WHERE id = ?`,
      newStatus,
      now,
      employeeId,
      orderId,
    );
    await db.runAsync(
      `INSERT INTO order_status_history (order_id, status, changed_at, changed_by_employee_id, changed_by_label)
       VALUES (?, ?, ?, ?, ?)`,
      orderId,
      newStatus,
      now,
      employeeId,
      label,
    );
  });
  emitDataChange('orders');
}

/** Employee changes an order's status. Only the next step or "Cancelled" is allowed. */
export async function updateOrderStatus(
  db: SQLiteDatabase,
  orderId: number,
  newStatus: OrderStatus,
  employee: Pick<Employee, 'id' | 'fullName'>,
): Promise<void> {
  const row = await db.getFirstAsync<{ status: OrderStatus }>('SELECT status FROM orders WHERE id = ?', orderId);
  if (!row) throw new AppError('Order not found.');
  if (!allowedNextStatuses(row.status).includes(newStatus)) {
    throw new AppError(`An order that is "${row.status}" cannot be changed to "${newStatus}".`);
  }
  await writeStatus(db, orderId, newStatus, employee.id, employee.fullName);
}

/** Customers may cancel their own order while it is still Pending. */
export async function cancelOrderByCustomer(db: SQLiteDatabase, orderId: number, customerId: number): Promise<void> {
  const row = await db.getFirstAsync<{ status: OrderStatus; customer_id: number }>(
    'SELECT status, customer_id FROM orders WHERE id = ?',
    orderId,
  );
  if (!row || row.customer_id !== customerId) throw new AppError('Order not found.');
  if (row.status !== 'Pending') {
    throw new AppError('This order is already being handled by the restaurant and can no longer be cancelled from the app.');
  }
  await writeStatus(db, orderId, 'Cancelled', null, 'Customer');
}

// ---------------------------------------------------------------- dashboard numbers

export async function getOrderStats(db: SQLiteDatabase): Promise<OrderStats> {
  const rows = await db.getAllAsync<{ status: OrderStatus; c: number }>('SELECT status, COUNT(*) AS c FROM orders GROUP BY status');
  const count = (s: OrderStatus) => rows.find((r) => r.status === s)?.c ?? 0;
  const today = toLocalDateString(new Date());
  const todayRow = await db.getFirstAsync<{ c: number; revenue: number | null }>(
    `SELECT COUNT(*) AS c, SUM(CASE WHEN status != 'Cancelled' THEN total ELSE 0 END) AS revenue
       FROM orders WHERE order_date = ?`,
    today,
  );
  return {
    total: rows.reduce((sum, r) => sum + r.c, 0),
    pending: count('Pending'),
    confirmed: count('Confirmed'),
    preparing: count('Preparing'),
    ready: count('Ready for Pickup'),
    completed: count('Completed'),
    cancelled: count('Cancelled'),
    todayCount: todayRow?.c ?? 0,
    todayRevenue: todayRow?.revenue ?? 0,
  };
}
