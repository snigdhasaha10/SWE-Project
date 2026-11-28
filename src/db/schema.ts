import type { SQLiteDatabase } from 'expo-sqlite';

import { seedDatabase } from './seed';

/**
 * Database version. When you change the schema later, bump this number and
 * add a new "if (currentVersion < N)" block inside initializeDatabase().
 */
export const DATABASE_VERSION = 1;

/**
 * Tables (spec name -> table name):
 *   Customers          -> customers
 *   Employees          -> employees
 *   Pizzas             -> pizzas
 *   PizzaSizes         -> pizza_sizes
 *   Orders             -> orders
 *   OrderItems         -> order_items
 *   Reviews            -> reviews
 *   OrderStatusHistory -> order_status_history
 * plus helper tables: cart_items, app_settings, app_session
 */
export const SCHEMA_V1 = `
CREATE TABLE IF NOT EXISTS customers (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name     TEXT    NOT NULL,
  phone         TEXT    NOT NULL UNIQUE,
  password_hash TEXT    NOT NULL,
  created_at    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS employees (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name     TEXT    NOT NULL,
  phone         TEXT    NOT NULL UNIQUE,
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL DEFAULT 'Staff',
  created_at    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS pizzas (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  name         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  description  TEXT    NOT NULL,
  category     TEXT    NOT NULL DEFAULT 'Classic',
  image_key    TEXT    NOT NULL DEFAULT 'classic',
  image_url    TEXT,
  is_available INTEGER NOT NULL DEFAULT 1 CHECK (is_available IN (0, 1)),
  is_featured  INTEGER NOT NULL DEFAULT 0 CHECK (is_featured IN (0, 1)),
  is_veg       INTEGER NOT NULL DEFAULT 0 CHECK (is_veg IN (0, 1)),
  is_spicy     INTEGER NOT NULL DEFAULT 0 CHECK (is_spicy IN (0, 1)),
  sort_order   INTEGER NOT NULL DEFAULT 0,
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS pizza_sizes (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  pizza_id        INTEGER NOT NULL REFERENCES pizzas(id) ON DELETE CASCADE,
  size_code       TEXT    NOT NULL CHECK (size_code IN ('S', 'M', 'L', 'XL')),
  label           TEXT    NOT NULL,
  diameter_inches INTEGER NOT NULL,
  price           INTEGER NOT NULL CHECK (price > 0),
  is_available    INTEGER NOT NULL DEFAULT 1 CHECK (is_available IN (0, 1)),
  UNIQUE (pizza_id, size_code)
);

CREATE TABLE IF NOT EXISTS cart_items (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id   INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  pizza_size_id INTEGER NOT NULL REFERENCES pizza_sizes(id) ON DELETE CASCADE,
  quantity      INTEGER NOT NULL CHECK (quantity > 0),
  added_at      INTEGER NOT NULL,
  UNIQUE (customer_id, pizza_size_id)
);

CREATE TABLE IF NOT EXISTS orders (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  order_code             TEXT    NOT NULL UNIQUE,
  customer_id            INTEGER NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  customer_name          TEXT    NOT NULL,
  customer_phone         TEXT    NOT NULL,
  status                 TEXT    NOT NULL DEFAULT 'Pending'
                         CHECK (status IN ('Pending', 'Confirmed', 'Preparing', 'Ready for Pickup', 'Completed', 'Cancelled')),
  payment_method         TEXT    NOT NULL DEFAULT 'Cash on Delivery',
  subtotal               INTEGER NOT NULL,
  delivery_fee           INTEGER NOT NULL DEFAULT 0,
  total                  INTEGER NOT NULL,
  note                   TEXT,
  order_date             TEXT    NOT NULL,
  order_time             TEXT    NOT NULL,
  created_at             INTEGER NOT NULL,
  updated_at             INTEGER NOT NULL,
  handled_by_employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS order_items (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id        INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  pizza_id        INTEGER REFERENCES pizzas(id) ON DELETE SET NULL,
  pizza_size_id   INTEGER REFERENCES pizza_sizes(id) ON DELETE SET NULL,
  pizza_name      TEXT    NOT NULL,
  size_label      TEXT    NOT NULL,
  diameter_inches INTEGER NOT NULL,
  unit_price      INTEGER NOT NULL,
  quantity        INTEGER NOT NULL CHECK (quantity > 0),
  line_total      INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS order_status_history (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id               INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status                 TEXT    NOT NULL,
  changed_at             INTEGER NOT NULL,
  changed_by_employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
  changed_by_label       TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  pizza_id    INTEGER NOT NULL REFERENCES pizzas(id) ON DELETE CASCADE,
  rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT    NOT NULL,
  created_at  INTEGER NOT NULL,
  UNIQUE (customer_id, pizza_id)
);

CREATE TABLE IF NOT EXISTS app_settings (
  key   TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS app_session (
  id           INTEGER PRIMARY KEY CHECK (id = 1),
  role         TEXT    NOT NULL CHECK (role IN ('customer', 'employee')),
  user_id      INTEGER NOT NULL,
  logged_in_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_pizza_sizes_pizza   ON pizza_sizes(pizza_id);
CREATE INDEX IF NOT EXISTS idx_cart_customer       ON cart_items(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer     ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status       ON orders(status);
CREATE INDEX IF NOT EXISTS idx_order_items_order   ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_pizza   ON order_items(pizza_id);
CREATE INDEX IF NOT EXISTS idx_history_order       ON order_status_history(order_id);
CREATE INDEX IF NOT EXISTS idx_reviews_pizza       ON reviews(pizza_id);
CREATE INDEX IF NOT EXISTS idx_reviews_customer    ON reviews(customer_id);
`;

/**
 * Runs every time the app opens the database (passed to <SQLiteProvider onInit>).
 * 1. Turns on foreign keys (SQLite needs this for every new connection).
 * 2. Creates the tables and demo data the very first time.
 */
export async function initializeDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await db.execAsync('PRAGMA journal_mode = WAL;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = row?.user_version ?? 0;
  if (currentVersion >= DATABASE_VERSION) return;

  if (currentVersion < 1) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(SCHEMA_V1);
      await seedDatabase(db);
    });
  }

  // Future migrations go here, e.g.
  // if (currentVersion < 2) { await db.execAsync('ALTER TABLE ...'); }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}
