# Pizza Place

**BIG SLICES. BIGGER TASTE.**

Pizza Place is a restaurant ordering and management app built with React Native, Expo (SDK 58), TypeScript, Expo Router and SQLite. Customers register, browse eight large-format pizzas in four sizes (10" to 24"), order with Cash on Delivery and review what they ate. Employees run the kitchen side: a live dashboard, order status updates, customer reviews and menu and price management.

Everything is stored on the phone in a SQLite database. There's no server, no Firebase and nothing to pay for.

---

## Contents

1. [What you need](#1-what-you-need)
2. [Quick start (5 commands)](#2-quick-start)
3. [Step-by-step setup on Windows 11](#3-step-by-step-setup-on-windows-11)
4. [Demo accounts and codes](#4-demo-accounts-and-codes)
5. [Demo script for your screen recording](#5-demo-script-for-your-screen-recording)
6. [How to screen-record the app](#6-how-to-screen-record-the-app)
7. [Resetting the demo data](#7-resetting-the-demo-data)
8. [Project structure](#8-project-structure)
9. [How the app works](#9-how-the-app-works)
10. [Database design](#10-database-design)
11. [Configuration](#11-configuration)
12. [npm scripts](#12-npm-scripts)
13. [Troubleshooting](#13-troubleshooting)
14. [Feature checklist](#14-feature-checklist)
15. [What was tested](#15-what-was-tested)
16. [Known limitations](#16-known-limitations)
17. [Credits](#17-credits)

---

## 1. What you need

| Item | Version / note |
| --- | --- |
| Windows 11 PC | Any recent laptop is fine |
| Node.js | **24 LTS** recommended. 22.13 or newer also works. Expo SDK 58 will not run on older Node versions. |
| Android phone | With the **Expo Go** app from the Google Play Store |
| Same Wi-Fi network | The phone and the PC must be on the same Wi-Fi |
| (Optional) Android Studio | Only if you want an Android emulator instead of a real phone |
| (Optional) VS Code | Handy for reading and editing the code |

You don't need a Mac, an Expo account, Android Studio or any paid service to run the app on your phone.

---

## 2. Quick start

Open **Command Prompt** inside the project folder and run:

```bat
node -v
npm install
npx expo start
```

Then open **Expo Go** on your Android phone, tap **Scan QR code** and scan the QR code shown in the terminal. The first load takes 30 to 90 seconds while the app is bundled.

If any of that is unfamiliar, follow section 3. It assumes no prior React Native or Expo experience.

---

## 3. Step-by-step setup on Windows 11

### 3.1 Install Node.js

1. Go to <https://nodejs.org> and download the **LTS** installer for Windows.
2. Run it and keep the default options (leave "Add to PATH" ticked).
3. Close any open terminals, then open a new **Command Prompt** (press `Win`, type `cmd`, press Enter).
4. Check that it worked:

   ```bat
   node -v
   npm -v
   ```

   `node -v` should print `v24.x.x` (or `v22.13.0` or higher).

### 3.2 Put the project in a short path

Extract the zip to a short folder that is **not** inside OneDrive, for example:

```
C:\Projects\pizza-place
```

Deep paths and OneDrive-synced folders (Desktop and Documents are often synced) cause slow installs and odd file-lock errors on Windows.

### 3.3 Install the project's packages

```bat
cd C:\Projects\pizza-place
npm install
```

This downloads everything listed in `package.json` into a `node_modules` folder. It takes a few minutes the first time. Warnings are normal. Only an `ERR!` line means something failed (see section 13).

### 3.4 Install Expo Go on your phone

Install **Expo Go** from the Google Play Store. This project uses **Expo SDK 58**. As far as I know, the Play Store version of Expo Go supports SDK 58 as of November 2026. If Expo Go later says the project is incompatible, see section 13.

### 3.5 Connect the phone and the PC to the same Wi-Fi

* Both devices must be on the **same Wi-Fi network**. A phone on mobile data won't connect.
* On the PC, set the Wi-Fi network profile to **Private**: Settings > Network & internet > Wi-Fi > (your network) > Network profile type > Private.
* University and public Wi-Fi networks often block device-to-device traffic. If that's your situation, use a phone hotspot (connect the PC to the phone's hotspot) or tunnel mode (section 3.7).

### 3.6 Start the app

```bat
npx expo start
```

* The first time, **Windows Defender Firewall** may ask whether Node.js can use the network. Tick **Private networks** and click **Allow**.
* A QR code appears in the terminal.
* On the phone, open **Expo Go** > **Scan QR code** and scan it.
* The splash screen shows, then the Pizza Place welcome screen.

Useful keys in the Expo terminal:

| Key | What it does |
| --- | --- |
| `r` | Reload the app |
| `a` | Open on a running Android emulator |
| `m` | Open the developer menu on the phone |
| `Ctrl + C` | Stop the server |

### 3.7 If the phone can't connect: tunnel mode

Tunnel mode sends the connection through the internet instead of your local network. It's slower but works on locked-down Wi-Fi.

```bat
npx expo start --tunnel
```

The first time, Expo asks to install `@expo/ngrok`. Type `y`. Both the PC and the phone need internet access for this.

### 3.8 Optional: run on an Android emulator

1. Install **Android Studio** from <https://developer.android.com/studio>.
2. Open Android Studio > **More Actions** > **Virtual Device Manager** > **Create device**. Pick a Pixel phone and the newest recommended system image, then finish.
3. Press the play button to start the emulator and wait until the Android home screen appears.
4. In the project folder run `npx expo start` and press **`a`**. Expo installs Expo Go on the emulator and opens the app.

If `a` says no device was found, make sure the emulator is fully booted, then press `a` again.

---

## 4. Demo accounts and codes

| What | Value |
| --- | --- |
| **Employee access code** | `PIZZA-STAFF-2026` (not case-sensitive) |
| Demo employee login | Phone `01700000000`, password `staff1234` |
| Sample customer (create it yourself) | Name `Rahim Uddin`, phone `01712345678`, password `pizza1234` |

Rules the forms enforce:

* **Phone**: 11-digit Bangladeshi mobile number starting with 013 to 019 (for example `01712345678`). `+880 1712-345678` is accepted and cleaned automatically.
* **Password**: at least 8 characters, with at least one letter and one number.
* **Name**: letters (English or Bangla), spaces, dots, apostrophes and hyphens.
* A phone number can only be registered once per account type.

The access code is stored in the database. Employees can view or change it in **Employee > Profile**. The starting value lives in `src/config.ts`.

---

## 5. Demo script for your screen recording

This follows the test workflow from the project brief. Each step lists what to point out on screen.

**Customer**

1. Open Pizza Place. Show the welcome screen, logo, tagline and the two options.
2. Tap **Customer**, then **Create an account**.
3. Tap **Create account** with empty fields once to show validation. Then register (`Rahim Uddin`, `01712345678`, `pizza1234` twice). A success message appears and you're taken to the login screen with the phone number filled in.
4. Log in. You land on the customer home screen ("Welcome, Rahim").
5. Open **Menu**. Show search, category chips, ratings and "from ৳450" prices.
6. Tap **Pepperoni Pizza**, pick **Large (18")**, set quantity 2 and tap **Add**.
7. Go back and use **Add to Cart** on **Margherita Pizza**, choose **Small** and add it. The cart badge counts the pizzas.
8. Open **Cart**. Change a quantity, show the subtotal, delivery fee and total. Tap **Checkout**.
9. On checkout, show name, phone, items, sizes, quantities, prices and **Cash on Delivery**. Tap **Place Order**.
10. On the confirmation screen, show the **Order ID** (like `PP-261128-7KQ4`), the date and the exact time placed.
11. Tap **Track this order**, or open **My Orders**.
12. Show the order details: progress tracker, items, totals and status history.
13. Tap **Rate & review** on the Pepperoni line, give 5 stars, write a review and submit.

**Employee**

1. Go to **Profile** > **Log out**.
2. Tap **Employee**. Either register (use the access code `PIZZA-STAFF-2026`) or log in with `01700000000` / `staff1234`. A wrong code shows an error, which is worth showing once.
3. The **dashboard** shows total, pending, confirmed, preparing, ready and completed counts plus today's sales.
4. Under **Needs attention** (or the **Orders** tab) find the new order.
5. Open it. Show customer name, phone, items, sizes, quantities, total, date and time.
6. Tap **Confirm order**, then **Start preparing**. Each change is saved with a timestamp in the status history.
7. Open **Reviews**. The customer's review is there, with the star breakdown and the per-pizza averages. Try the pizza filter chips.
8. Open **Menu**, tap **Pepperoni Pizza**, change the **Large** price (for example to 1100) and tap **Save changes**.

**Back to the customer**

1. Log out, log in again as the customer.
2. **My Orders** now shows the status the employee set ("Preparing").
3. Open Pepperoni Pizza: the Large size shows the new price and the 5.0 rating.

Bonus things you can show: closing Expo Go completely and reopening it (you stay logged in and the cart is still there), hiding a pizza with the switch in Menu Management, and adding a brand new pizza.

---

## 6. How to screen-record the app

**On an Android phone (simplest)**

1. Swipe down twice to open Quick Settings. Look for **Screen record** (Android 11 and newer; on some Samsung phones it's called **Screen recorder**). If you can't see it, tap the pencil icon and drag it in.
2. Optional: turn on **Show touches** (Settings > Developer options) so viewers can see your taps.
3. Turn on **Do Not Disturb** so notifications don't appear in the video.
4. Start recording, run through the demo script, stop recording. The video is saved in your gallery.

**On the Android emulator**

* Click the **...** (Extended controls) button on the emulator's side bar > **Record and Playback** > **Start recording**. Or
* Press `Win + Alt + R` on Windows to record the emulator window with the Xbox Game Bar.

**Mirroring a real phone to your PC (optional)**

[scrcpy](https://github.com/Genymobile/scrcpy) shows your phone on the PC over USB. Run `scrcpy --record demo.mp4` to record while you use the phone. It needs USB debugging turned on.

Tip: reset the demo data before the final take (section 7) so the recording starts clean.

---

## 7. Resetting the demo data

The database lives inside Expo Go's storage on the phone. Two ways to start fresh:

* **Recommended:** open `src/config.ts`, change `DATABASE_NAME` (for example from `pizzaplace.db` to `pizzaplace-demo2.db`), save, and press `r` in the terminal. The app creates a new database with the eight demo pizzas, the demo employee and the default access code.
* Or clear Expo Go's data: Android Settings > Apps > Expo Go > Storage > **Clear data**. This also forgets any other projects you opened in Expo Go.

---

## 8. Project structure

```
pizza-place/
├─ app.json                    App name, icons, splash screen, Expo plugins
├─ package.json                Dependencies and npm scripts
├─ tsconfig.json               TypeScript settings (the "@/..." import alias)
├─ assets/
│  ├─ icon.png, splash-icon.png, android-icon-*.png, favicon.png
│  └─ images/
│     ├─ hero-pizza.png        Welcome-screen pizza
│     └─ pizzas/*.png          Bundled illustration for every pizza style
├─ src/
│  ├─ app/                     SCREENS (Expo Router: every file is a route)
│  │  ├─ _layout.tsx           Root: fonts, database, login, role-based routing
│  │  ├─ index.tsx             Welcome screen (Customer / Employee)
│  │  ├─ auth/                 Login and registration for both roles
│  │  ├─ customer/
│  │  │  ├─ _layout.tsx        Customer-only stack
│  │  │  ├─ (tabs)/            Bottom tabs: index (Home), menu, cart, orders, profile
│  │  │  ├─ pizza/[id].tsx     Pizza details, size picker, reviews
│  │  │  ├─ checkout.tsx       Checkout (Cash on Delivery)
│  │  │  ├─ order-placed/[id].tsx  Order confirmation
│  │  │  ├─ order/[id].tsx     Order details, status history, review buttons
│  │  │  ├─ review/[pizzaId].tsx   Write a review
│  │  │  └─ my-reviews.tsx     Reviews the customer has written
│  │  └─ employee/
│  │     ├─ _layout.tsx        Employee-only stack
│  │     ├─ (tabs)/            Bottom tabs: index (Dashboard), orders, menu, reviews, profile
│  │     ├─ order/[id].tsx     Order details and status buttons
│  │     └─ pizza-editor.tsx   Add or edit a pizza and its four prices
│  ├─ components/              Reusable UI (Button, TextField, PizzaCard, OrderCard, ...)
│  ├─ context/                 SessionContext (who is logged in), CartContext
│  ├─ db/                      ALL database code (no SQL inside screens)
│  │  ├─ schema.ts             Tables, indexes, migrations
│  │  ├─ seed.ts               Demo pizzas, prices, employee, settings
│  │  ├─ auth.ts               Register, login, saved session
│  │  ├─ pizzas.ts             Menu queries and menu management
│  │  ├─ cart.ts               Cart stored per customer
│  │  ├─ orders.ts             Place order, order history, status changes, stats
│  │  ├─ reviews.ts            Review rules and queries
│  │  └─ settings.ts           Access code and delivery fee
│  ├─ hooks/                   useLiveData (auto-refreshing data), tab bar options
│  ├─ lib/                     Validation, formatting, password hashing, dialogs, events
│  ├─ constants/               Pizza sizes, illustration list
│  ├─ config.ts                Settings you might want to change
│  ├─ theme.ts                 Colours, fonts, spacing, shadows
│  └─ types.ts                 Shared TypeScript types
└─ tests/
   └─ workflow.test.ts         Automated test of the database workflow (npm run test:db)
```

---

## 9. How the app works

### Navigation and roles
Expo Router turns each file in `src/app` into a screen. The root layout (`src/app/_layout.tsx`) uses `Stack.Protected` with the logged-in role:

* logged out: only the welcome, login and registration screens can open;
* customer: only `/customer/...`;
* employee: only `/employee/...`.

When someone logs in or out, Expo Router removes the screens they're no longer allowed to see and moves them to the right place. A customer who types an employee link ends up back in the customer area. Each area's own layout checks the role a second time.

### Staying logged in
After a successful login the user's id and role are written to the `app_session` table. On the next launch the app reads that row, so the person stays logged in until they tap **Log out** (which deletes the row).

### Passwords
Passwords are never stored. The app stores a **bcrypt** hash with a random salt (`bcryptjs`, with salts from the phone's secure random generator via `expo-crypto`). The cost factor is 8. Phones run bcrypt in JavaScript, and I chose 8 so registration and login stay around a second inside Expo Go. That's an estimate, not a measurement on your phone. Servers usually use 10 to 12, and you can raise `BCRYPT_ROUNDS` in `src/config.ts` if your phone handles it. Old hashes keep working after a change.

### Orders
`placeOrder()` runs inside one SQLite transaction. It re-reads current prices from the database, checks every item is still available, creates the order with a unique ID (`PP-YYMMDD-XXXX`), copies each item (name, size, price, quantity) into `order_items`, writes the first status (`Pending`) to `order_status_history` and empties the cart. If anything fails, nothing is saved. The order date and time come from the phone's clock and are saved as text (`2026-11-28`, `18:05:09`) and as a timestamp.

Because order items keep their own copy of the price, changing a pizza's price later doesn't change old orders.

### Status flow
`Pending → Confirmed → Preparing → Ready for Pickup → Completed`, with **Cancelled** allowed from Pending, Confirmed or Preparing. Employees can only move an order one step forward (or cancel it). Completed and cancelled orders are locked. Customers can cancel their own order while it's still Pending. Every change is saved in `order_status_history` with the time and who made it.

### Reviews
A customer can review a pizza only if they ordered it (in any order that wasn't cancelled), and only once per pizza. The database enforces the "once" rule too, with a `UNIQUE (customer_id, pizza_id)` constraint. Average ratings are calculated live from the reviews table and shown on menu cards.

### Live updates
Database functions announce changes (`orders`, `menu`, `reviews`, `cart`) through a tiny event helper. Screens like the employee dashboard listen and reload automatically. They also reload whenever you return to them, and every list supports pull-to-refresh.

### Pictures
Each pizza has a bundled illustration that ships inside the app. Seeded pizzas also have a free photo link from Pexels. When the phone has internet the photo fades in on top of the illustration. If the photo can't load (no internet, broken link) the illustration stays, so a picture problem can never crash a screen. Set `USE_REMOTE_PHOTOS = false` in `src/config.ts` for a fully offline look. Employees can pick an illustration and paste an `https://` photo link for any pizza in Menu Management.

---

## 10. Database design

SQLite with foreign keys switched on (`PRAGMA foreign_keys = ON`). Tables are created on first launch by `src/db/schema.ts` and filled by `src/db/seed.ts`. The `PRAGMA user_version` number tracks which migrations have run.

| Table (brief name) | Purpose | Key relationships |
| --- | --- | --- |
| `customers` (Customers) | Customer accounts, unique phone, bcrypt hash | 1 customer → many orders, cart items, reviews |
| `employees` (Employees) | Staff accounts, unique phone, bcrypt hash, role | 1 employee → many status changes / handled orders |
| `pizzas` (Pizzas) | Name, description, category, picture, available, featured, veg, spicy | 1 pizza → 4 sizes, many reviews |
| `pizza_sizes` (PizzaSizes) | S / M / L / XL, diameter, **price**, available | `pizza_id → pizzas` (cascade delete), unique per pizza + size |
| `orders` (Orders) | Order ID, customer snapshot, status, payment, subtotal, delivery fee, total, note, local date and time | `customer_id → customers`, `handled_by_employee_id → employees` |
| `order_items` (OrderItems) | Pizza name, size, price and quantity at the time of ordering | `order_id → orders` (cascade), `pizza_id → pizzas` (set null on delete) |
| `order_status_history` (OrderStatusHistory) | Every status change with time and who made it | `order_id → orders`, `changed_by_employee_id → employees` |
| `reviews` (Reviews) | Rating 1 to 5, comment, date | `customer_id → customers`, `pizza_id → pizzas`, unique customer + pizza |
| `cart_items` | Saved cart per customer | `customer_id → customers`, `pizza_size_id → pizza_sizes` |
| `app_settings` | Employee access code, delivery fee | |
| `app_session` | Who is logged in on this device (single row) | |

Seed data: 8 pizzas (Margherita, Pepperoni, BBQ Chicken, Cheese Lovers, Chicken Supreme, Vegetable, Spicy Chicken, Mushroom), each in Small 10" ৳450, Medium 16" ৳850, Large 18" ৳1,050 and Extra Large 24" ৳1,650. No fake orders or fake reviews are seeded: every order and review in the app comes from someone using it.

---

## 11. Configuration

`src/config.ts`:

| Setting | Default | Meaning |
| --- | --- | --- |
| `DATABASE_NAME` | `pizzaplace.db` | Change it to start with a fresh database |
| `DEFAULT_EMPLOYEE_ACCESS_CODE` | `PIZZA-STAFF-2026` | Starting staff access code (editable in the app later) |
| `DEFAULT_DELIVERY_FEE` | `60` | Starting delivery charge in Taka (editable in the app later) |
| `BCRYPT_ROUNDS` | `8` | Password hashing cost |
| `USE_REMOTE_PHOTOS` | `true` | Show internet photos when available |
| `MAX_ITEM_QUANTITY` | `20` | Largest quantity for one pizza and size in the cart |
| `DEMO_EMPLOYEE` | `01700000000` / `staff1234` | Account created on first launch |

Values marked "editable in the app later" are only used when the database is first created. After that, change them in Employee > Profile.

Colours and fonts live in `src/theme.ts`. Prices are never hard-coded in screens. They always come from the `pizza_sizes` table.

---

## 12. npm scripts

| Command | What it does |
| --- | --- |
| `npm start` or `npx expo start` | Start the development server (scan the QR code with Expo Go) |
| `npm run start:clear` | Same, but clears the bundler cache first (fixes most "weird" errors) |
| `npm run start:tunnel` | Start in tunnel mode for networks that block local connections |
| `npm run android` | Start and open on an Android emulator |
| `npm run typecheck` | Check the TypeScript code for errors |
| `npm run test:db` | Run the automated database workflow test (27 checks) |

---

## 13. Troubleshooting

**`'node' is not recognized` or `'npm' is not recognized`**
Node.js isn't installed or the terminal was open during installation. Install Node.js, close every terminal, open a new one.

**PowerShell says "running scripts is disabled on this system"**
This is a Windows PowerShell security setting. Use **Command Prompt** instead, or run this once in PowerShell and answer `Y`:
```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

**`npm install` fails with `ERESOLVE` (dependency conflict)**
Try:
```bat
npm install --legacy-peer-deps
```

**Expo Go says "Project is incompatible with this version of Expo Go"**
The project uses Expo SDK 58. Update Expo Go from the Play Store. If the Play Store version has moved on to a newer SDK, open <https://expo.dev/go> on the phone and install the Expo Go build for SDK 58.

**The phone scans the QR code but keeps loading or times out**
* Check that the phone and PC are on the same Wi-Fi.
* Make sure the Wi-Fi profile on Windows is **Private** and that Node.js is allowed through the firewall (Windows Security > Firewall & network protection > Allow an app through firewall > tick Node.js for Private).
* Switch off any VPN on the PC or the phone.
* Try `npx expo start --tunnel`.

**"Port 8081 is being used by another process"**
Another Expo server is still running. Close the other terminal, or answer `Y` to use a different port.

**Red error screen or strange errors after changing files**
Stop the server and run `npx expo start --clear`.

**Pizza cards show drawings instead of photos**
The phone has no internet access (or photos are switched off in `src/config.ts`). This is the intended fallback. Everything else works offline.

**Login or registration feels slow**
Password hashing runs in JavaScript on the phone. Lower `BCRYPT_ROUNDS` in `src/config.ts` (for example to 7) and reload. New passwords use the new setting.

**Forgot a password**
There's no password reset in this version. Register a new account, or reset the demo data (section 7).

**The emulator doesn't open when pressing `a`**
Start the emulator from Android Studio's Device Manager first, wait for the home screen, then press `a`.

---

## 14. Feature checklist

**Setup and stack**
- [x] React Native + Expo SDK 58 (managed), TypeScript, Expo Router
- [x] SQLite via `expo-sqlite`, no paid or external services
- [x] Runs with `npm install` and `npx expo start` in Expo Go
- [x] Data persists after closing and reopening the app

**Branding and design**
- [x] Name, tagline and the exact colour palette from the brief
- [x] Playfair Display + DM Sans fonts, rounded cards, soft shadows, custom tab bars
- [x] Pizza photos with bundled illustration fallbacks (no crash if a photo fails)
- [x] Layouts that adapt to different phone widths and safe areas

**Welcome screen**
- [x] Logo, tagline, large pizza illustration, Customer and Employee options with icons

**Customer**
- [x] Registration with validation (name, BD phone, password strength, matching passwords, duplicate phone check)
- [x] Hashed passwords (bcrypt + salt)
- [x] Login by phone and password, stays logged in until logout
- [x] Dashboard: welcome by name, branding, featured pizzas, popular pizzas, quick links, cart badge
- [x] Menu: 8 pizzas, photos, descriptions, 4 sizes with prices, average ratings, search, category filters, Add to Cart
- [x] Pizza details with size picker, quantity and reviews
- [x] Cart: add, choose size, increase/decrease, remove, line prices, subtotal, delivery fee, total (saved in SQLite)
- [x] Checkout with name, phone, items, sizes, quantities, prices, total, Cash on Delivery
- [x] Order placement: saved in SQLite, unique order ID, local date and exact time, items saved, status Pending, cart cleared, confirmation screen
- [x] My Orders: ID, date, time, pizzas, sizes, quantities, total, live status; tap for full details and history
- [x] Reviews: 5-star rating, written review, date; only after purchase; one per pizza; "My reviews" list
- [x] Customer can cancel an order while it's Pending

**Employee**
- [x] Separate registration with a configurable access code (changeable in the app)
- [x] Separate login and permissions; customers can't open employee screens and vice versa
- [x] Dashboard: total, pending, confirmed, preparing, ready, completed, cancelled, today's orders and sales; updates automatically
- [x] Order management: all orders with customer name, phone, pizzas, sizes, quantities, total, date, time and status; filters and search
- [x] Order details with status buttons (Pending → Confirmed → Preparing → Ready for Pickup → Completed, or Cancelled), each change saved with history
- [x] Reviews section: customer, pizza, stars, comment, date; filter by pizza; averages and star breakdown
- [x] Menu management: view all, add pizza, edit name and description, update all four prices, size availability, show/hide pizza, featured flag, delete (blocked while the pizza is in an active order)
- [x] Changes show up in the customer menu straight away
- [x] Settings: access code and delivery fee

**Database**
- [x] Customers, Employees, Pizzas, PizzaSizes, Orders, OrderItems, Reviews, OrderStatusHistory (+ cart, settings, session)
- [x] Primary keys, foreign keys, unique constraints, check constraints, indexes
- [x] Versioned initialisation (`PRAGMA user_version`) and seed data
- [x] Database code separated from UI components (`src/db/`)

**Quality**
- [x] TypeScript types and interfaces throughout
- [x] Loading indicators, empty states, friendly error messages and validation on every form
- [x] Reusable components, one file per component
- [x] Automated workflow test (`npm run test:db`)

---

## 15. What was tested

Before packaging, these checks were run on the project:

* `npx tsc --noEmit`: no TypeScript errors.
* `npx expo export --platform android`: the full Android JavaScript bundle builds (every screen and import resolves).
* `npm run test:db`: 27 checks covering the full customer and employee workflow from the brief against a real SQLite file. It covers registration rules, duplicate phones, login, the cart, order placement and timestamps, review rules, the access code, status changes, price updates, deleting pizzas and persistence after reopening the database.
* A click-through of the whole demo script in a phone-sized browser window (a temporary web build, removed again afterwards). Every step worked, and no app errors were logged.

I couldn't run it on a physical Android phone from my side, so please do one full run-through on your phone before recording. If something behaves differently there, the troubleshooting section covers the usual causes.

---

## 16. Known limitations

* Payment is Cash on Delivery only (as requested for the demo). There's no online payment.
* All data lives on one phone. Customers and employees using the app on the **same device** share one database, which is what makes the single-phone demo possible. A real restaurant would need a server so many phones share the same data.
* No password reset or account editing.
* There's no live map or rider tracking. "Delivery address or note" is a free-text field.
* Photos need internet. Without it the bundled illustrations are shown.
* The project is set up for Android and iOS through Expo Go. Web isn't configured.

---

## 17. Credits

* Pizza photos: [Pexels](https://www.pexels.com) (free to use under the Pexels license), loaded by link.
* Pizza illustrations, app icon and welcome image: drawn for this project.
* Fonts: Playfair Display and DM Sans (Google Fonts, SIL Open Font License) via `@expo-google-fonts`.
* Icons: Ionicons via `@expo/vector-icons`.
