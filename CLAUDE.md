# B2B OrderMate - Firebase Project

## Project Overview

A B2B ordering platform built with **Next.js 14** and **Firebase (Firestore)**. Users login via phone OTP, browse products by category, add to cart, and place orders. Admin manages products and order statuses.

**Firebase Project ID:** `b2b-ordermate`
**Live URL:** https://b2b-ordermate.web.app

---

## Tech Stack

- **Framework:** Next.js 14.2.3
- **Database:** Firebase Firestore (client SDK v10)
- **Auth:** Firebase Phone Authentication (OTP via SMS)
- **Server Auth:** Firebase Admin SDK (token verification)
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
│   ├── firebase.js                ← Firebase client SDK (auth, db)
│   ├── firebase-admin.js          ← Firebase Admin SDK (server-side token verification)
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
cd SDLM
npm install
npm run dev
```

App runs at `http://localhost:3000`. API routes work in both dev and production.

### Local Auth Setup (Required for Token Verification)

Firebase Admin SDK needs credentials for local development. Choose one:

**Option 1: Service Account File (Recommended)**
1. Go to [Firebase Console → Service Accounts](https://console.firebase.google.com/project/b2b-ordermate/settings/serviceaccounts/adminsdk)
2. Click "Generate new private key"
3. Save as `service-account.json` in project root
4. Restart dev server

**Option 2: Environment Variables**
Create `.env.local`:
```env
FIREBASE_ADMIN_CLIENT_EMAIL=your-email@b2b-ordermate.iam.gserviceaccount.com
FIREBASE_ADMIN_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

**Note:** Production deployment doesn't need service account - Application Default Credentials are provided automatically by Cloud Functions!

See `SETUP_LOCAL_AUTH.md` for detailed instructions.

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
2. Authentication → Sign-in method → Phone → Enable
3. (Optional) Configure reCAPTCHA settings for production domains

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

All routes are under `/api/[...path]`. Auth uses **Firebase ID tokens** (JWT format).

### Auth
- `POST /api/auth/send-otp` — No-op endpoint (OTP sent client-side via Firebase)
- `POST /api/auth/verify-otp` — Verifies Firebase ID token, creates/updates user; returns user data
  - Request: `{ idToken: string, phone: string }`
  - Response: `{ success: true, user: {...}, token: string, isNewUser: bool }`
- `POST /api/auth/update-profile` — Updates user profile
  - Request: `{ userId: string, name: string, storeName?: string, address?: string }`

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

**Token Verification Pattern:**
```js
async function extractToken(request) {
  const auth = request.headers.get('Authorization');
  const idToken = auth.slice(7); // Remove "Bearer "

  // Verify with Firebase Admin SDK
  const decodedToken = await verifyIdToken(idToken);

  // Get user from Firestore to check admin status
  const user = await users.findOne({ phone: decodedToken.phone_number });

  return { userId: user.id, phone: user.phone, isAdmin: user.isAdmin };
}
```

### Authentication & Guards

**Firebase Phone Authentication Flow:**
1. **Client-side OTP**:
   - User enters phone number
   - `RecaptchaVerifier` initialized (invisible)
   - `signInWithPhoneNumber(auth, phoneNumber, recaptchaVerifier)` sends OTP
   - User enters OTP received via SMS
   - `confirmationResult.confirm(otp)` verifies OTP
   - Firebase returns authenticated user with ID token

2. **Backend Token Verification**:
   - Client sends Firebase ID token to `/api/auth/verify-otp`
   - Backend verifies token using Firebase Admin SDK
   - Creates/updates user in Firestore
   - Returns user data + token to client

3. **Session Management**:
   - **Token**: Firebase ID token (JWT format, 1 hour expiry)
   - **Storage**: localStorage (`b2b_token`)
   - **Auto-logout**: Client checks token expiry, auto-logout before expiration
   - **API Auth**: Every request sends `Authorization: Bearer <token>` header
   - **Server Verification**: Backend verifies token with Admin SDK on every request

4. **Admin Access**:
   - Users with `isAdmin: true` in Firestore get admin panel access
   - Admin can switch to customer view via "View Shop" button
   - **First admin**: Manually set `isAdmin: true` on user doc in Firestore console
   - **Grant admin**: Admins can grant admin to others via "Add Admin" in Users tab
   - **Admin-only endpoints**: categories/subcategories/products (write), orders (all), users, stats, seed

5. **Token Expiry & Auto-Logout**:
   - Firebase ID tokens expire after **1 hour**
   - Client decodes JWT payload to get expiry timestamp
   - `scheduleAutoLogout()` sets timer to logout before expiry
   - Pre-request check: API calls fail fast if token expired
   - On expiry: Toast notification + redirect to `/login`
   - Token refresh: User must re-authenticate (Firebase requirement)

6. **reCAPTCHA**:
   - Invisible reCAPTCHA prevents SMS abuse
   - Initialized on-demand (lazy loading)
   - Proper cleanup on resend/change number
   - DOM ref-based (fixes `auth/argument-error`)

### Soft Deletes
Categories, subcategories, and products are never hard-deleted. `isActive: false` is set instead.

### Firebase Admin SDK - Cloud Functions Compatibility

**Critical Pattern for Cloud Functions Deployment:**

```js
// lib/firebase-admin.js
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

function initializeFirebaseAdmin() {
  const firebaseAdminApps = getApps();

  // ✅ Use getApps()[0] instead of getApp()
  // This prevents "default app does not exist" error in Cloud Functions
  if (firebaseAdminApps.length > 0) {
    return firebaseAdminApps[0];
  }

  // Production: Use Application Default Credentials (ADC)
  const isProduction = process.env.FUNCTION_NAME || process.env.K_SERVICE;
  if (isProduction) {
    return initializeApp({ projectId: "b2b-ordermate" });
  }

  // Local dev: Try service account file or env vars
  // Falls back gracefully with warning
}

const firebaseAdmin = initializeFirebaseAdmin();

// ✅ Pass app instance explicitly
export const adminAuth = getAuth(firebaseAdmin);
export const adminDb = getFirestore(firebaseAdmin);
```

**Why this matters:**
- `getApp()` throws errors in Firebase Cloud Functions
- `getApps()[0]` works reliably in all environments
- ADC is auto-provided in production (no service account needed)
- See `DEPLOYMENT.md` for complete deployment guide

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
| **"Invalid or expired token" error** | Firebase Admin SDK needs service account in local dev. See "Local Auth Setup" section above or `SETUP_LOCAL_AUTH.md` |
| **"The default Firebase app does not exist"** | Fixed in `lib/firebase-admin.js` using `getApps()[0]` pattern. Update to latest code. |
| **reCAPTCHA `auth/argument-error`** | Fixed in `app/login/page.js` using DOM ref and lazy initialization. Update to latest code. |
| **Token expires too quickly** | Firebase ID tokens expire after 1 hour (Firebase default). User must re-authenticate. Auto-logout implemented. |
| **SMS quota exceeded** | Free tier: 10 SMS/day. Upgrade to Blaze plan for higher limits (~$0.01 per SMS). |
| **reCAPTCHA "already rendered" error** | Fixed with proper cleanup. Update to latest `app/login/page.js`. |
| **Can't send OTP in production** | Enable Phone Auth in Firebase Console → Authentication → Sign-in method. Add domain to authorized list. |
| **Can't access admin panel** | Set `isAdmin: true` on user doc in Firestore console for first admin. |
| **Session doesn't logout automatically** | Auto-logout implemented in `app/providers.js`. Token expiry checked on load and before each API call. |
| **`firebase deploy` fails** | Ensure Blaze plan active, run `firebase experiments:enable webframeworks`, check `next.config.js` has webpack externals for firebase-admin |
| **Firestore permission denied** | Check `firestore.rules` — in dev should be `allow read, write: if true` |
| **Build fails with firebase-admin error** | Check `next.config.js` has webpack externals configuration for server-side bundling |

---

## Additional Documentation

- **`DEPLOYMENT.md`** - Complete deployment guide for Cloud Functions
- **`SETUP_LOCAL_AUTH.md`** - Quick setup for local Firebase Auth testing
- **`GIT_DIFF_VERIFICATION.md`** - Verification of all Firebase Auth changes

---

## Security Notes

### Development
- ⚠️ Firestore rules are open: `allow read, write: if true`
- ⚠️ Service account file (`service-account.json`) must NOT be committed
- ⚠️ Environment variables (`.env.local`) must NOT be committed
- ✅ Both are in `.gitignore`

### Production
Lock down Firestore rules before production:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Authenticated users can read
    match /{document=**} {
      allow read: if request.auth != null;
    }

    // Only admins can write
    match /{document=**} {
      allow write: if request.auth != null &&
                      request.auth.token.admin == true;
    }

    // Users can read/write their own data
    match /users/{userId} {
      allow read, write: if request.auth != null &&
                            request.auth.uid == userId;
    }
  }
}
```

### Token Security
- ✅ Firebase ID tokens are signed JWTs (tamper-proof)
- ✅ Server-side verification on every request
- ✅ Tokens expire after 1 hour
- ✅ Admin status checked from Firestore (not from token claims)
- ✅ Auto-logout prevents expired token usage
