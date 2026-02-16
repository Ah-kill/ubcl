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
- **Hosting:** Firebase Hosting (static export)
- **Icons:** lucide-react

---

## Project Structure

```
FIREBASE_READY_PROJECT/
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
├── firebase.json                  ← Hosting config (serves from /out)
├── firestore.rules                ← Security rules (open in dev — lock for prod)
├── firestore.indexes.json         ← Firestore composite indexes
├── next.config.js                 ← Static export mode (output: 'export')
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

App runs at `http://localhost:3000`. API routes work in dev mode even with static export.

### Seed the Database
Once running, POST to seed endpoint to populate Firestore with sample data:
```bash
curl -X POST http://localhost:3000/api/seed
```
Or open http://localhost:3000 in browser — the frontend has a seed button in admin.

### Build & Deploy to Firebase Hosting
```bash
npm run build       # Creates /out folder (static export)
firebase deploy     # Deploys /out to Firebase Hosting + Firestore rules
```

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
| `users` | id, phone, role, name, storeName, address |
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
- `POST /api/auth/verify-otp` — verify OTP, creates user if new
- `POST /api/auth/update-profile` — set name/storeName/address
- `POST /api/auth/admin-login` — credentials: `admin` / `admin123`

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

### Admin & Utility
- `GET /api/admin/stats`
- `GET /api/users`
- `POST /api/seed` — seeds DB with sample data (no-op if already seeded)
- `GET /api/health`

---

## Key Architectural Notes

### Static Export + API Routes
`next.config.js` sets `output: 'export'`. This means:
- `npm run dev` → API routes work fine (Next.js dev server)
- `npm run build` → creates `/out` static files, **API routes are excluded**
- For production, the frontend in `page.js` must call Firestore directly, OR use Firebase Cloud Functions

### Current Setup (Dev Only)
The API routes (`route.js`) use `lib/firestore-db.js` which is a Firestore adapter matching the MongoDB API shape (`findOne`, `find`, `insertOne`, etc.). This allows local development with full API functionality.

### Authentication
- Customer: phone number → OTP (hardcoded `123456` in dev)
- Admin: username `admin`, password `admin123`
- Token is base64-encoded JSON stored in localStorage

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
| API routes 404 in production | Expected — static export drops API routes. Use Firestore SDK directly in frontend for prod |
| Firestore permission denied | Check `firestore.rules` — in dev should be `allow read, write: if true` |
| OTP never works | In dev, always use `123456`. For real OTP enable Firebase Phone Auth in console |
