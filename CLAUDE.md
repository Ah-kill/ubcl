# B2B OrderMate - Firebase Project

## Project Overview

A B2B ordering platform built with **Next.js 14** and **Firebase (Firestore)**. Users login via phone OTP, browse products by category, add to cart, and place orders. Admin manages products and order statuses.

**Firebase Project ID:** `b2b-ordermate`
**Live URL:** https://b2b-ordermate.web.app

---

## Tech Stack

- **Framework:** Next.js 14.2.3
- **Database:** Firebase Firestore (client SDK v10)
- **Auth:** Phone OTP (mock in dev — always use `123456`)
- **Styling:** Tailwind CSS + shadcn/ui components
- **Hosting:** Firebase Hosting with SSR (Cloud Functions)
- **Icons:** lucide-react

---

## Project Structure

```

├── app/
│   ├── api/[[...path]]/route.js   ← All API endpoints (GET/POST/PUT/DELETE)
│   ├── page.js                    ← Entire frontend SPA (~27KB, client component)
│   ├── layout.js                  ← Root layout with Toaster
│   └── globals.css
├── lib/
│   ├── firebase.js                ← Firebase app, auth, db init (real credentials)
│   ├── firestore-db.js            ← Firestore adapter (MongoDB-like API)
│   ├── seed.js                    ← Seed data: categories, subcategories, products
│   └── utils.js                   ← cn() helper for Tailwind class merging
├── components/ui/                 ← 48 shadcn/ui components
├── firebase.json                  ← Hosting config (SSR via web frameworks)
├── firestore.rules                ← Security rules (open in dev — lock for prod)
├── firestore.indexes.json         ← Firestore composite indexes
├── next.config.js                 ← Next.js config (SSR mode)
└── package.json
```

---

## How to Run Locally

### Prerequisites
```bash
npm install -g firebase-tools
firebase login
```

### Install & Run
```bash
cd FIREBASE_READY_PROJECT
npm install
npm run dev
```

App runs at `http://localhost:3000`. API routes work in both dev and production.

### Seed the Database
Once running, POST to seed endpoint to populate Firestore with sample data:
```bash
curl -X POST http://localhost:3000/api/seed
```
Or open http://localhost:3000 in browser — the frontend has a seed button in admin.

### Build & Deploy to Firebase Hosting (SSR)
```bash
firebase experiments:enable webframeworks   # One-time setup
npm run build                               # Standard Next.js build
firebase deploy                             # Deploys SSR app via Cloud Functions + Firestore rules
```
**Note:** Requires Firebase Blaze plan (pay-as-you-go) for Cloud Functions.

---

## Firebase Configuration

Config is hardcoded in `lib/firebase.js` (safe for client-side, Firebase projects use security rules for access control):

```js
apiKey: "AIzaSyAIrV7Gj5QFuUNTksOx3E9vsFDmB0dAFgw"
authDomain: "b2b-ordermate.firebaseapp.com"
projectId: "b2b-ordermate"
storageBucket: "b2b-ordermate.firebasestorage.app"
messagingSenderId: "604789417515"
appId: "1:604789417515:web:c7afe6a25c9f4b20f76c6e"
```

**Enable in Firebase Console:**
1. Firestore Database → Create database (start in test mode)
2. Authentication → Phone (optional for real OTP)

---

## Firestore Collections

| Collection | Key Fields |
|---|---|
| `users` | id, phone, isAdmin, name, storeName, address |
| `categories` | id, name, isActive |
| `subcategories` | id, categoryId, name, isActive |
| `products` | id, subcategoryId, name, variants[], isActive |
| `carts` | userId, items[] |
| `orders` | id, userId, orderNumber, status, paymentStatus, items[] |

---

## API Endpoints

All routes are under `/api/[...path]`. Auth uses a base64-encoded token.

### Auth
- `POST /api/auth/send-otp` — sends OTP (dev: always returns 123456)
- `POST /api/auth/verify-otp` — verify OTP, creates user if new; returns `isAdmin` flag
- `POST /api/auth/update-profile` — set name/storeName/address

### Categories
- `GET /api/categories`
- `POST /api/categories` — `{ name }`
- `PUT /api/categories/:id`
- `DELETE /api/categories/:id` — soft delete (sets isActive: false)

### Subcategories
- `GET /api/subcategories?categoryId=X`
- `POST /api/subcategories` — `{ categoryId, name }`
- `PUT /api/subcategories/:id`
- `DELETE /api/subcategories/:id`

### Products
- `GET /api/products?subcategoryId=X`
- `GET /api/products/:id`
- `POST /api/products` — `{ subcategoryId, name, variants: [{name, price, unit}] }`
- `PUT /api/products/:id`
- `DELETE /api/products/:id`

### Cart
- `GET /api/cart?userId=X`
- `POST /api/cart` — `{ userId, items }`
- `DELETE /api/cart?userId=X`

### Orders
- `GET /api/orders?userId=X` or `?admin=true`
- `GET /api/orders/:id`
- `POST /api/orders` — `{ userId, items, totalAmount, deliveryAddress }`
- `PUT /api/orders/:id` — `{ status, paymentStatus }`

### Users (admin-only)
- `GET /api/users` — list all users
- `POST /api/users` — `{ phone, name?, storeName?, address? }` — create/upsert user and grant admin (409 if already admin)
- `PUT /api/users/:id` — `{ isAdmin: true/false }` — grant/revoke admin access (409 if already admin)

### Admin & Utility
- `GET /api/admin/stats`
- `POST /api/seed` — seeds DB with sample data (no-op if already seeded)
- `GET /api/health`

---

## Key Architectural Notes

### SSR Deployment via Firebase Web Frameworks
The app deploys as a full SSR Next.js app using Firebase's web frameworks experiment:
- `firebase.json` uses `"source": "."` to auto-detect the Next.js framework
- Firebase builds the app and deploys it on Cloud Functions (us-central1)
- API routes work in both dev and production
- No static export — the full Next.js server runs in the cloud

### API Routes
The API routes (`route.js`) use `lib/firestore-db.js` which is a Firestore adapter matching the MongoDB API shape (`findOne`, `find`, `insertOne`, etc.).

### Authentication & Guards
- All users log in via phone OTP (hardcoded `123456` in dev)
- Users with `isAdmin: true` in Firestore get admin panel access
- Admin can also switch to customer/shop view via "View Shop" button
- Token is base64-encoded JSON `{ userId, phone, isAdmin }` stored in localStorage
- API sends token as `Authorization: Bearer <token>` header on every request
- Admin-only API endpoints: categories/subcategories/products (write), orders (all), users, admin/stats, seed — return 403 if not admin
- To create the first admin: manually set `isAdmin: true` on a user document in Firestore console
- Once first admin exists, they can grant admin to others via "Add Admin" button in Users tab (full form: phone + name + storeName + address)

### Soft Deletes
Categories, subcategories, and products are never hard-deleted. `isActive: false` is set instead.

---

## Seed Data Structure

`lib/seed.js` provides:
- `seedCategories` — 5 B2B categories (Food, Household, Personal Care, Stationery, Electronics)
- `generateSubcategories(categoryId, categoryName)` — 3 subcats per category
- `generateProducts(subcategoryId, subcategoryName)` — 4 products per subcat, each with 3 variants

---

## Security Rules (firestore.rules)

Currently open for development:
```
allow read, write: if true;
```

**Before going to production**, lock this down:
```
allow read: if request.auth != null;
allow write: if request.auth.token.admin == true;
```

---

## Common Issues

| Issue | Fix |
|---|---|
| `Cannot find module '@/lib/mongodb'` | Route.js now imports from `@/lib/firestore-db` — make sure that file exists |
| `Cannot find module '@/lib/seed'` | `lib/seed.js` must exist — run seed endpoint to populate data |
| `firebase deploy` fails | Ensure Blaze plan is active and `firebase experiments:enable webframeworks` has been run |
| Firestore permission denied | Check `firestore.rules` — in dev should be `allow read, write: if true` |
| OTP never works | In dev, always use `123456`. For real OTP enable Firebase Phone Auth in console |
| Can't access admin panel | Set `isAdmin: true` on the user doc in Firestore console for the first admin |
| "User is already an admin" error | The user already has `isAdmin: true` — no action needed |
