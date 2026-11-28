/**
 * App-wide configuration.
 *
 * Values here are only used the FIRST time the database is created
 * (seed values). After that, employees can change the access code and
 * delivery fee from inside the app (Employee > Profile), and pizza prices
 * from Employee > Menu.
 */

/** Name of the SQLite file stored on the phone. Change it to start with a fresh database. */
export const DATABASE_NAME = 'pizzaplace.db';

/** Code a new employee must type on the Employee Registration screen. */
export const DEFAULT_EMPLOYEE_ACCESS_CODE = 'PIZZA-STAFF-2026';

/** Delivery charge (in Taka) added at checkout. 0 means free delivery. */
export const DEFAULT_DELIVERY_FEE = 60;

/**
 * bcrypt cost factor (each +1 doubles the work).
 * Phones run this hashing in JavaScript, so 8 keeps register/login to about a
 * second in Expo Go. Servers normally use 10-12; raise it if your phone is fast.
 * Existing passwords keep working after a change because the cost is stored inside each hash.
 */
export const BCRYPT_ROUNDS = 8;

/**
 * When true, pizzas show a real photo from the internet (Pexels) and fall back
 * to the bundled illustration if the photo cannot load (no internet, etc.).
 * Set to false to always use the bundled illustrations (fully offline demo).
 */
export const USE_REMOTE_PHOTOS = true;

/** Largest quantity of a single pizza/size line in the cart. */
export const MAX_ITEM_QUANTITY = 20;

/** Demo employee account created on first launch (shown in README). */
export const DEMO_EMPLOYEE = {
  fullName: 'Demo Manager',
  phone: '01700000000',
  password: 'staff1234',
  // bcrypt hash of "staff1234" (cost 8), pre-computed so first launch is fast.
  passwordHash: '$2b$08$HPR8iph2k/X6lLMeIXyAqOUAev76QJaH5vOdETb.JxSHHxKsvpZc6',
};
