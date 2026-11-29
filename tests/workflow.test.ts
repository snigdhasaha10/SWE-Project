/**
 * Automated test of the Pizza Place database layer (run with: npm run test:db).
 *
 * It follows the customer + employee workflow from the project brief against a
 * REAL SQLite file, using the same src/db code the app uses. expo-sqlite only
 * runs on a phone, so a tiny adapter over Node's built-in node:sqlite stands in
 * for it. Needs Node.js 22.13 or newer.
 */
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const APP = '../src';

// ----- adapter that mimics the parts of expo-sqlite's SQLiteDatabase we use
function openDb(file: string): any {
  const raw = new DatabaseSync(file);
  const norm = (params: any[]) => (params.length === 1 && Array.isArray(params[0]) ? params[0] : params);
  return {
    raw,
    async execAsync(sql: string) { raw.exec(sql); },
    async runAsync(sql: string, ...params: any[]) {
      const r = raw.prepare(sql).run(...norm(params));
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
    async getFirstAsync(sql: string, ...params: any[]) {
      const row = raw.prepare(sql).get(...norm(params));
      return row ? { ...row } : null;
    },
    async getAllAsync(sql: string, ...params: any[]) {
      return raw.prepare(sql).all(...norm(params)).map((r: any) => ({ ...r }));
    },
    async withTransactionAsync(task: () => Promise<void>) {
      raw.exec('BEGIN');
      try { await task(); raw.exec('COMMIT'); } catch (e) { raw.exec('ROLLBACK'); throw e; }
    },
    close() { raw.close(); },
  };
}

async function expectError(promise: Promise<unknown>, includes: string) {
  try {
    await promise;
  } catch (e: any) {
    assert.ok(String(e.message).includes(includes), `expected error containing "${includes}", got "${e.message}"`);
    return;
  }
  assert.fail(`expected an error containing "${includes}"`);
}

let step = 0;
const ok = (msg: string) => console.log(`  ✓ ${String(++step).padStart(2, '0')} ${msg}`);

async function main() {
  const { initializeDatabase } = await import(`${APP}/db/schema.ts`);
  const auth = await import(`${APP}/db/auth.ts`);
  const pizzas = await import(`${APP}/db/pizzas.ts`);
  const cart = await import(`${APP}/db/cart.ts`);
  const orders = await import(`${APP}/db/orders.ts`);
  const reviews = await import(`${APP}/db/reviews.ts`);
  const settings = await import(`${APP}/db/settings.ts`);
  const events = await import(`${APP}/lib/events.ts`);

  const FILE = join(tmpdir(), 'pizzaplace-test.db');
  rmSync(FILE, { force: true });
  rmSync(FILE + '-wal', { force: true });
  rmSync(FILE + '-shm', { force: true });
  let db = openDb(FILE);

  const seen: string[] = [];
  events.subscribeToDataChanges((t: string) => seen.push(t));

  console.log('\nSetup');
  await initializeDatabase(db);
  await initializeDatabase(db); // second run must be a no-op
  const pizzaCount = (await db.getFirstAsync('SELECT COUNT(*) c FROM pizzas')).c;
  const sizeCount = (await db.getFirstAsync('SELECT COUNT(*) c FROM pizza_sizes')).c;
  assert.equal(pizzaCount, 8);
  assert.equal(sizeCount, 32);
  assert.equal((await db.getFirstAsync('PRAGMA foreign_keys')).foreign_keys, 1);
  ok('database created, seeded once (8 pizzas, 32 sizes), foreign keys on');

  console.log('\nCustomer workflow');
  await expectError(auth.registerCustomer(db, { fullName: 'Rahim Uddin', phone: '12345', password: 'pizza1234', confirmPassword: 'pizza1234' }), 'valid 11-digit');
  await expectError(auth.registerCustomer(db, { fullName: 'Rahim Uddin', phone: '01712345678', password: 'pizza1234', confirmPassword: 'pizza9999' }), 'do not match');
  await expectError(auth.registerCustomer(db, { fullName: 'Rahim Uddin', phone: '01712345678', password: 'short', confirmPassword: 'short' }), 'at least 8');
  await expectError(auth.registerCustomer(db, { fullName: '', phone: '01712345678', password: 'pizza1234', confirmPassword: 'pizza1234' }), 'required');
  ok('registration validation rejects bad phone, mismatched/short password, empty name');

  const rahim = await auth.registerCustomer(db, { fullName: '  Rahim   Uddin ', phone: '+880 1712-345678', password: 'pizza1234', confirmPassword: 'pizza1234' });
  assert.equal(rahim.phone, '01712345678');
  assert.equal(rahim.fullName, 'Rahim Uddin');
  const stored = await db.getFirstAsync('SELECT password_hash FROM customers WHERE id = ?', rahim.id);
  assert.ok(stored.password_hash.startsWith('$2') && !stored.password_hash.includes('pizza1234'));
  ok('customer registered (phone normalised, password stored as bcrypt hash)');

  await expectError(auth.registerCustomer(db, { fullName: 'Someone Else', phone: '01712345678', password: 'pizza1234', confirmPassword: 'pizza1234' }), 'already exists');
  ok('duplicate phone number rejected');

  await expectError(auth.loginCustomer(db, '01712345678', 'wrongpass1'), 'incorrect');
  await expectError(auth.loginCustomer(db, '01799999999', 'pizza1234'), 'incorrect');
  const loggedIn = await auth.loginCustomer(db, '01712345678', 'pizza1234');
  assert.equal(loggedIn.id, rahim.id);
  await auth.saveSession(db, 'customer', rahim.id);
  const sess = await auth.getSavedSession(db);
  assert.equal(sess?.role, 'customer');
  ok('login works, wrong password/unknown phone rejected, session saved');

  const menu = await pizzas.listMenuPizzas(db);
  assert.equal(menu.length, 8);
  const pepperoni = menu.find((p: any) => p.name === 'Pepperoni Pizza');
  const margherita = menu.find((p: any) => p.name === 'Margherita Pizza');
  assert.deepEqual(pepperoni.sizes.map((s: any) => [s.label, s.diameterInches, s.price]), [
    ['Small', 10, 450], ['Medium', 16, 850], ['Large', 18, 1050], ['Extra Large', 24, 1650],
  ]);
  ok('menu lists 8 pizzas with 4 sizes each and the demo prices');

  const pepL = pepperoni.sizes.find((s: any) => s.sizeCode === 'L');
  const pepXL = pepperoni.sizes.find((s: any) => s.sizeCode === 'XL');
  const marS = margherita.sizes.find((s: any) => s.sizeCode === 'S');
  await cart.addToCart(db, rahim.id, pepL.id, 2);
  await cart.addToCart(db, rahim.id, marS.id, 1);
  await cart.addToCart(db, rahim.id, pepL.id, 1); // same pizza+size -> quantity goes up
  await cart.addToCart(db, rahim.id, pepXL.id, 1);
  let lines = await cart.getCartItems(db, rahim.id);
  assert.equal(lines.length, 3);
  assert.equal(lines.find((l: any) => l.pizzaSizeId === pepL.id).quantity, 3);
  const xlLine = lines.find((l: any) => l.pizzaSizeId === pepXL.id);
  await cart.setCartItemQuantity(db, rahim.id, xlLine.id, 2);
  await cart.setCartItemQuantity(db, rahim.id, xlLine.id, 1);
  await cart.removeCartItem(db, rahim.id, xlLine.id);
  lines = await cart.getCartItems(db, rahim.id);
  const subtotal = lines.reduce((s: number, l: any) => s + l.lineTotal, 0);
  assert.equal(subtotal, 3 * 1050 + 450);
  ok(`cart: add, merge, +/- quantity, remove; subtotal ৳${subtotal}`);

  await expectError(reviews.submitReview(db, rahim.id, pepperoni.id, 5, 'Great pizza!'), 'after you have ordered');
  ok('review blocked before purchase');

  const before = Date.now();
  const placed = await orders.placeOrder(db, rahim.id, 'House 12, Road 5, Dhanmondi');
  const after = Date.now();
  assert.match(placed.orderCode, /^PP-\d{6}-[A-Z2-9]{4}$/);
  const detail = await orders.getOrderDetail(db, placed.orderId, rahim.id);
  assert.equal(detail.status, 'Pending');
  assert.equal(detail.paymentMethod, 'Cash on Delivery');
  assert.equal(detail.subtotal, 3600);
  assert.equal(detail.deliveryFee, 60);
  assert.equal(detail.total, 3660);
  assert.ok(detail.createdAt >= before && detail.createdAt <= after);
  assert.match(detail.orderDate, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(detail.orderTime, /^\d{2}:\d{2}:\d{2}$/);
  assert.equal(detail.items.length, 2);
  assert.equal(detail.history.length, 1);
  assert.equal((await cart.getCartItems(db, rahim.id)).length, 0);
  ok(`order placed: ${placed.orderCode} on ${detail.orderDate} at ${detail.orderTime}, total ৳${detail.total}, cart cleared`);

  await expectError(orders.placeOrder(db, rahim.id), 'cart is empty');
  ok('empty cart cannot be checked out');

  const myOrders = await orders.listOrdersForCustomer(db, rahim.id);
  assert.equal(myOrders.length, 1);
  assert.deepEqual(myOrders[0].items.map((i: any) => [i.pizzaName, i.sizeLabel, i.quantity]), [
    ['Pepperoni Pizza', 'Large', 3],
    ['Margherita Pizza', 'Small', 1],
  ]);
  ok('My Orders shows the order with pizza names, sizes and quantities');

  await reviews.submitReview(db, rahim.id, pepperoni.id, 5, 'Huge slices and crispy crust. Loved it!');
  await expectError(reviews.submitReview(db, rahim.id, pepperoni.id, 4, 'Second review attempt'), 'already reviewed');
  const mush = menu.find((p: any) => p.name === 'Mushroom Pizza');
  await expectError(reviews.submitReview(db, rahim.id, mush.id, 4, 'Never ordered this one'), 'after you have ordered');
  const mine = await reviews.listReviewsForCustomer(db, rahim.id);
  assert.equal(mine.length, 1);
  const pepAfter = await pizzas.getPizzaById(db, pepperoni.id);
  assert.equal(pepAfter.averageRating, 5);
  assert.equal(pepAfter.reviewCount, 1);
  ok('review submitted for purchased pizza; duplicate and not-purchased blocked; average rating 5.0 on menu');

  await auth.clearSession(db);
  assert.equal(await auth.getSavedSession(db), null);
  ok('customer logged out');

  console.log('\nEmployee workflow');
  const empBase = { fullName: 'Karim Hasan', phone: '01811111111', password: 'staff5678', confirmPassword: 'staff5678' };
  await expectError(auth.registerEmployee(db, { ...empBase, accessCode: 'WRONG-CODE' }), 'access code is not correct');
  await expectError(auth.registerEmployee(db, { ...empBase, accessCode: '' }), 'access code is required');
  ok('employee registration blocked without the right access code');
  const karim = await auth.registerEmployee(db, { ...empBase, accessCode: 'PIZZA-STAFF-2026' });
  assert.equal(karim.role, 'Staff');
  const demo = await auth.loginEmployee(db, '01700000000', 'staff1234');
  assert.equal(demo.fullName, 'Demo Manager');
  await expectError(auth.loginCustomer(db, '01811111111', 'staff5678'), 'incorrect');
  await auth.saveSession(db, 'employee', karim.id);
  ok('employee registered with access code; demo employee login works; employee cannot log in as customer');

  let stats = await orders.getOrderStats(db);
  assert.equal(stats.total, 1);
  assert.equal(stats.pending, 1);
  assert.equal(stats.todayCount, 1);
  assert.equal(stats.todayRevenue, 3660);
  ok(`dashboard stats: total ${stats.total}, pending ${stats.pending}, today ৳${stats.todayRevenue}`);

  const pendingList = await orders.listAllOrders(db, 'Pending');
  assert.equal(pendingList[0].orderCode, placed.orderCode);
  assert.equal(pendingList[0].customerPhone, '01712345678');
  assert.equal((await orders.listAllOrders(db, 'All', '345678')).length, 1);
  assert.equal((await orders.listAllOrders(db, 'Completed')).length, 0);
  ok('employee sees the new order (filter by status and search by phone work)');

  await expectError(orders.updateOrderStatus(db, placed.orderId, 'Completed', karim), 'cannot be changed');
  await orders.updateOrderStatus(db, placed.orderId, 'Confirmed', karim);
  await orders.updateOrderStatus(db, placed.orderId, 'Preparing', karim);
  stats = await orders.getOrderStats(db);
  assert.equal(stats.pending, 0);
  assert.equal(stats.preparing, 1);
  const empDetail = await orders.getOrderDetail(db, placed.orderId);
  assert.deepEqual(empDetail.history.map((h: any) => h.status), ['Pending', 'Confirmed', 'Preparing']);
  assert.equal(empDetail.handledByName, 'Karim Hasan');
  ok('status changed Pending -> Confirmed -> Preparing (skipping steps blocked), history saved');

  const allReviews = await reviews.listAllReviews(db);
  assert.equal(allReviews.length, 1);
  assert.equal(allReviews[0].customerName, 'Rahim Uddin');
  assert.equal((await reviews.listAllReviews(db, pepperoni.id)).length, 1);
  assert.equal((await reviews.listAllReviews(db, mush.id)).length, 0);
  const summary = await reviews.getRatingSummaries(db);
  assert.equal(summary.find((s: any) => s.pizzaId === pepperoni.id).averageRating, 5);
  ok('Reviews section shows the customer review, filter by pizza works, averages correct');

  await pizzas.updateSizePrice(db, pepperoni.id, 'L', 1100);
  const pepEdited = (await pizzas.listMenuPizzas(db)).find((p: any) => p.id === pepperoni.id);
  assert.equal(pepEdited.sizes.find((s: any) => s.sizeCode === 'L').price, 1100);
  const oldOrder = await orders.getOrderDetail(db, placed.orderId);
  assert.equal(oldOrder.items[0].unitPrice, 1050);
  ok('price updated to ৳1,100 and shows in customer menu; old order keeps its original price');

  const fullInput = {
    name: 'Pepperoni Pizza', description: pepperoni.description, category: 'Classic', imageKey: 'pepperoni',
    imageUrl: pepperoni.imageUrl, isAvailable: true, isFeatured: true, isVeg: false, isSpicy: false,
    sizes: [{ sizeCode: 'S', price: 480, isAvailable: true }, { sizeCode: 'M', price: 880, isAvailable: true },
            { sizeCode: 'L', price: 1100, isAvailable: true }, { sizeCode: 'XL', price: 1700, isAvailable: false }],
  };
  await pizzas.updatePizza(db, pepperoni.id, fullInput);
  const pepCustomer = await pizzas.getPizzaById(db, pepperoni.id, true);
  assert.equal(pepCustomer.sizes.length, 3); // XL hidden from customers
  const pepStaff = await pizzas.getPizzaById(db, pepperoni.id, false);
  assert.equal(pepStaff.sizes.length, 4);
  await expectError(pizzas.updatePizza(db, pepperoni.id, { ...fullInput, name: 'margherita pizza' }), 'already exists');
  ok('edit pizza: all four prices + size availability saved; duplicate names blocked');

  const newId = await pizzas.createPizza(db, {
    ...fullInput, name: 'Beef Kala Bhuna Pizza', description: 'Slow-cooked Chattogram style beef with caramelised onion.',
    category: 'Specialty', imageKey: 'classic', imageUrl: null,
    sizes: fullInput.sizes.map((s) => ({ ...s, isAvailable: true })),
  });
  assert.equal((await pizzas.listMenuPizzas(db)).length, 9);
  await pizzas.setPizzaAvailability(db, newId, false);
  assert.equal((await pizzas.listMenuPizzas(db)).length, 8);
  assert.equal((await pizzas.listAllPizzas(db)).length, 9);
  await pizzas.deletePizza(db, newId);
  assert.equal((await pizzas.listAllPizzas(db)).length, 8);
  await expectError(pizzas.deletePizza(db, pepperoni.id), 'active order');
  ok('add new pizza, hide it, delete it; deleting a pizza in an active order is blocked');

  console.log('\nCustomer logs back in');
  await auth.clearSession(db);
  db.close();
  db = openDb(FILE); // simulate closing and reopening the app
  await initializeDatabase(db);
  const back = await auth.loginCustomer(db, '01712345678', 'pizza1234');
  const latest = (await orders.listOrdersForCustomer(db, back.id))[0];
  assert.equal(latest.status, 'Preparing');
  const other = await auth.registerCustomer(db, { fullName: 'Nusrat Jahan', phone: '01911111111', password: 'other1234', confirmPassword: 'other1234' });
  assert.equal(await orders.getOrderDetail(db, placed.orderId, other.id), null);
  await expectError(orders.cancelOrderByCustomer(db, placed.orderId, back.id), 'can no longer be cancelled');
  ok(`after reopening the database the customer sees status "${latest.status}"; other customers cannot open the order`);

  await cart.addToCart(db, back.id, marS.id, 1);
  const second = await orders.placeOrder(db, back.id);
  await orders.cancelOrderByCustomer(db, second.orderId, back.id);
  assert.equal((await orders.getOrderDetail(db, second.orderId, back.id)).status, 'Cancelled');
  await orders.updateOrderStatus(db, placed.orderId, 'Ready for Pickup', karim);
  await orders.updateOrderStatus(db, placed.orderId, 'Completed', karim);
  await expectError(orders.updateOrderStatus(db, placed.orderId, 'Cancelled', karim), 'cannot be changed');
  stats = await orders.getOrderStats(db);
  assert.equal(stats.completed, 1);
  assert.equal(stats.cancelled, 1);
  ok('customer can cancel a Pending order; finished orders are locked; stats updated');

  assert.ok(seen.includes('orders') && seen.includes('cart') && seen.includes('menu') && seen.includes('reviews'));
  ok('change events fired for orders, cart, menu and reviews');

  // Rollback check: a failing order must not leave half-written rows behind.
  const ordersBefore = (await db.getFirstAsync('SELECT COUNT(*) c FROM orders')).c;
  await cart.addToCart(db, back.id, marS.id, 1);
  await db.runAsync('UPDATE pizza_sizes SET is_available = 0 WHERE id = ?', marS.id);
  await expectError(orders.placeOrder(db, back.id), 'no longer available');
  assert.equal((await db.getFirstAsync('SELECT COUNT(*) c FROM orders')).c, ordersBefore);
  assert.equal((await cart.getCartItems(db, back.id)).length, 1);
  ok('unavailable items stop checkout and nothing is half-saved');

  const fee = await settings.getDeliveryFee(db);
  await settings.setEmployeeAccessCode(db, 'NEW-CODE-99');
  await expectError(auth.registerEmployee(db, { ...empBase, phone: '01822222222', accessCode: 'PIZZA-STAFF-2026' }), 'not correct');
  ok(`settings: delivery fee ৳${fee}; access code can be changed and the old one stops working`);

  db.close();
  console.log(`\nAll ${step} checks passed.\n`);
}

main().catch((e) => {
  console.error('\nTEST FAILED:', e);
  process.exit(1);
});
