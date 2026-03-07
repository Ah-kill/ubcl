# B2B OrderMate - Firebase Project

## Project Overview

A B2B ordering platform for **UBCL (United Bakers' Co-operative Society Limited)**, built with **Next.js 14** and **Firebase (Firestore)**. Bakery member shops login via phone OTP, browse products by category, add to cart, and place orders. Admin manages products and order statuses.

**Brand:** UBCL — "The voice of the baking industry" | Secunderabad, Hyderabad
**Firebase Project ID:** `b2b-ordermate`
**Live URL:** https://b2b-ordermate.web.app
**Theme Color:** `#AA7418` (gold — HSL 38, 75%, 38%)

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
│   ├── categories/page.js         ← Customer storefront (product browsing + Swiggy-style cart)
│   ├── admin/page.js              ← Admin panel (products, orders, users, settings)
│   ├── login/page.js              ← Firebase Phone OTP login
│   ├── layout.js                  ← Root layout with Toaster
│   └── globals.css                ← Gold theme CSS variables
├── lib/
│   ├── firebase.js                ← Firebase client SDK (auth, db)
│   ├── firebase-admin.js          ← Firebase Admin SDK (server-side token verification)
│   ├── firestore-db.js            ← Firestore adapter (MongoDB-like API)
│   ├── pricing-config.js          ← Pricing & shipping calculation engine
│   ├── seed.js                    ← Seed data: 10 UBCL bakery categories + products
│   └── utils.js                   ← cn() helper for Tailwind class merging
├── components/
│   ├── install-prompt.js          ← PWA install banner (UBCL branded)
│   └── ui/                        ← shadcn/ui components
├── public/
│   └── logo.jpg                   ← UBCL logo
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
| `users` | id, phone, isAdmin, name, storeName, address, email |
| `categories` | id, name, isActive |
| `products` | id, categoryId, name, price, **gstSlab** (0/5/12/18), sku, image, isActive |
| `carts` | userId, items[] |
| `orders` | id, userId, orderNumber, status, paymentStatus, items[], **pricing{}** |
| `configurations` | name, id, [config-specific fields] |

> **Note:** No subcategories — structure is flat: categories → products. Products are simple (price directly on product, no variants). `gstSlab` is per-product GST percentage (Indian tax law).

### Order Pricing Breakdown (Industry Standard)

Orders now include complete pricing breakdown following e-commerce industry standards:

```js
{
  id: "order-123",
  orderNumber: "ORD-1234567890",
  userId: "user-1",
  items: [...],

  // Complete Pricing Breakdown
  pricing: {
    // Item details
    items: 3,
    itemDetails: [
      { name: "Product A", variant: "1kg", price: 100, quantity: 2, total: 200 },
      // ...
    ],

    // Step 1: Subtotal
    subtotal: 1000,

    // Step 2: Product Discount
    discount: {
      applied: true,
      type: "percentage", // or "fixed"
      value: 10,  // 10% or ₹10
      amount: 100, // calculated discount
      label: "Special Discount"
    },
    discountedSubtotal: 900,

    // Step 3: Shipping
    shipping: {
      fee: 50,
      zone: "Regional",
      freeShippingApplied: false,
      discount: {
        applied: false,
        type: null,
        value: 0,
        amount: 0,
        label: "Shipping Discount"
      },
      finalFee: 50
    },

    // Step 4: Tax (optional)
    tax: {
      applied: true,
      type: "GST",
      rate: 18,
      amount: 171, // 18% of (900 + 50)
      label: "GST (18%)"
    },

    // Final Total
    total: 1121,

    // Savings Summary
    savings: {
      productDiscount: 100,
      shippingDiscount: 0,
      total: 100
    }
  },

  // Order status
  status: "pending",
  paymentStatus: "pending",

  // Customer details
  customerName: "John Doe",
  deliveryAddress: "123 Main St",

  createdAt: "2024-02-21T...",
  updatedAt: "2024-02-21T..."
}
```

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
- `GET /api/products?categoryId=X`
- `GET /api/products/:id`
- `POST /api/products` — `{ categoryId, name, price, gstSlab, sku?, image? }`
- `PUT /api/products/:id`
- `DELETE /api/products/:id`

### Excel Import / Export
- `GET /api/export` — Download Excel with two sheets: Categories and Products
  - Categories sheet: `Code | Name | Description | Image | isActive`
  - Products sheet: `CategoryCode | ProductCode | ProductName | ProductDescription | ProductImage | Price | GST | SKU | isActive`
- `POST /api/import` — Upload same Excel to create/update everything
  - `GST` column: must be one of `0`, `5`, `12`, `18`
  - Categories auto-created by code/name if they don't exist

### Orders — Export
- `GET /api/export-orders?from=YYYY-MM-DD&to=YYYY-MM-DD&status=all` — Download filtered orders as Excel (admin-only)
  - Columns: Order ID, Customer Name, Phone, Store Name, Products, Total Amount (₹), Status, Payment Status, Delivery Address, Date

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

### Configurations (Store Settings)
- `GET /api/configurations/store-config` — Get store-wide pricing & shipping configuration
- `PUT /api/configurations/store-config` — Update store configuration (admin-only)
  - Request: Complete config object (see Store Configuration section)
- `GET /api/configurations/banner` — Get banner configuration
- `PUT /api/configurations/banner` — Update banner (admin-only)

### Admin & Utility
- `GET /api/admin/stats`
- `POST /api/seed` — seeds DB with UBCL product data (no-op if already seeded)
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

### Store Configuration System

**Industry Standard Pricing & Shipping Configuration**

The app includes a comprehensive configuration system for pricing, shipping, discounts, and taxes - similar to Shopify, WooCommerce, etc.

**Configuration Structure** (`configurations` collection, `name: "store-config"`):

```js
{
  id: "store-config",
  name: "store-config",

  // Shipping Configuration
  shipping: {
    enabled: true,
    defaultFee: 50,  // ₹50
    freeShippingThreshold: 500,  // Free shipping on orders ≥ ₹500
    zones: [
      { name: "Local", fee: 30, minDays: 1, maxDays: 2 },
      { name: "Regional", fee: 50, minDays: 3, maxDays: 5 },
      { name: "National", fee: 80, minDays: 5, maxDays: 7 }
    ],
    defaultZone: "Regional"
  },

  // Product Discount Configuration
  discount: {
    enabled: false,
    type: "percentage",  // "percentage" or "fixed"
    value: 10,  // 10% or ₹10
    minOrderAmount: 0,  // Apply only if order ≥ this amount
    maxDiscountAmount: 0,  // Cap discount (0 = unlimited)
    label: "Special Discount"
  },

  // Shipping Discount Configuration
  shippingDiscount: {
    enabled: false,
    type: "percentage",
    value: 0,
    label: "Shipping Discount"
  },

  // Note: No global tax config — GST is per-product (gstSlab on each product document)

  // Banner Configuration
  banner: {
    enabled: true,
    text: "Free shipping on orders above ₹500!",
    backgroundColor: "#4F46E5",
    textColor: "#FFFFFF",
    position: "top"
  },

  // Currency Settings
  currency: {
    code: "INR",
    symbol: "₹",
    position: "before"  // "before" or "after" amount
  },

  updatedAt: "2024-02-21T...",
  updatedBy: "admin-id"
}
```

**Pricing Calculation Flow:**

1. **Subtotal** = Sum of all item prices × quantities
2. **Product Discount** (if enabled & min order met):
   - Percentage: `subtotal × (value / 100)`
   - Fixed: `value` amount
   - Capped by `maxDiscountAmount` if set
3. **Discounted Subtotal** = Subtotal - Product Discount
4. **Shipping Fee**:
   - Free if `discountedSubtotal ≥ freeShippingThreshold`
   - Otherwise: Zone-based fee
5. **Shipping Discount** (if enabled):
   - Applied to shipping fee
6. **Total** = Discounted Subtotal + Final Shipping Fee

**Implementation Files:**
- `lib/pricing-config.js` - Configuration schema & calculation logic
- API: `GET/PUT /api/configurations/store-config`
- Used in: `POST /api/orders` (auto-calculates pricing on order creation)

---

## 💰 Pricing & Shipping System (Complete Implementation)

### Overview

Industry-standard pricing system following Shopify/WooCommerce patterns. All backend is complete and deployed.

### Features Implemented

✅ **Store Configuration** - Centralized config for all pricing rules
✅ **Multi-Zone Shipping** - Local/Regional/National with different fees
✅ **Free Shipping Threshold** - Auto-free shipping above configured amount
✅ **Product Discounts** - Percentage or fixed amount with min order & max cap
✅ **Shipping Discounts** - Separate discount on shipping fees
✅ **Tax Support** - GST configuration with auto-calculation
✅ **Complete Order Breakdown** - Every order stores full pricing details
✅ **Savings Display** - Shows customer total savings
✅ **Admin Visibility** - All pricing details visible in order management

### Pricing Calculation Flow

```
Cart Items: ₹1000
    ↓
Step 1: Subtotal = ₹1000
    ↓
Step 2: Product Discount (10%) = -₹100
    ↓
Discounted Subtotal = ₹900
    ↓
Step 3: Shipping Fee (Regional) = +₹50
  → If subtotal ≥ free threshold: ₹0
  → Otherwise: Zone-based fee
    ↓
Step 4: Shipping Discount (50%) = -₹25
    ↓
Final Shipping = ₹25
    ↓
Step 5: Tax (18% GST) = +₹166.50
  → Applied on (₹900 + ₹25)
    ↓
═══════════════════════════
TOTAL = ₹1091.50
═══════════════════════════

You Saved: ₹125 🎉
```

### Frontend UI Requirements (Mobile-First)

**⚠️ IMPORTANT: All UI must be mobile-friendly (responsive design)**

#### 1. Admin Settings Tab

Create "Settings" tab in admin panel with sections:

**a) Shipping Configuration**
```jsx
<div className="settings-section">
  <h3>Shipping Settings</h3>

  <label className="flex items-center gap-2">
    <Switch checked={config.shipping.enabled} onChange={...} />
    <span>Enable Shipping</span>
  </label>

  {config.shipping.enabled && (
    <>
      <Input
        label="Default Shipping Fee (₹)"
        type="number"
        value={config.shipping.defaultFee}
      />

      <Input
        label="Free Shipping Above (₹)"
        type="number"
        value={config.shipping.freeShippingThreshold}
        helpText="Set to 0 to disable free shipping"
      />

      <div className="shipping-zones">
        {config.shipping.zones.map(zone => (
          <div key={zone.name} className="zone-config">
            <h4>{zone.name}</h4>
            <Input label="Fee (₹)" value={zone.fee} />
            <Input label="Min Days" value={zone.minDays} />
            <Input label="Max Days" value={zone.maxDays} />
          </div>
        ))}
      </div>
    </>
  )}
</div>
```

**b) Product Discount Configuration**
```jsx
<div className="settings-section">
  <h3>Product Discount</h3>

  <Switch checked={config.discount.enabled} />

  {config.discount.enabled && (
    <>
      <RadioGroup value={config.discount.type}>
        <Radio value="percentage">Percentage (%)</Radio>
        <Radio value="fixed">Fixed Amount (₹)</Radio>
      </RadioGroup>

      <Input
        label={config.discount.type === 'percentage' ? 'Discount (%)' : 'Discount (₹)'}
        type="number"
        value={config.discount.value}
      />

      <Input
        label="Minimum Order Amount (₹)"
        value={config.discount.minOrderAmount}
        helpText="Apply discount only if order ≥ this amount"
      />

      <Input
        label="Maximum Discount Cap (₹)"
        value={config.discount.maxDiscountAmount}
        helpText="0 = unlimited"
      />

      <Input
        label="Display Label"
        value={config.discount.label}
        placeholder="e.g. Special Discount"
      />
    </>
  )}
</div>
```

**c) Shipping Discount, Tax, Banner** (similar pattern)

**API Integration:**
```js
// Load config
const config = await api.get('/configurations/store-config');

// Update config
await api.put('/configurations/store-config', updatedConfig);
```

#### 2. Checkout Pricing Display (Mobile-First)

**Mobile-optimized pricing breakdown:**

```jsx
<div className="checkout-summary bg-white rounded-lg shadow p-4 mb-4">
  {/* Items List */}
  <div className="mb-4">
    <h3 className="font-semibold mb-2">Order Items</h3>
    {pricing.itemDetails.map((item, i) => (
      <div key={i} className="flex justify-between text-sm py-1">
        <span className="flex-1">
          {item.name} ({item.variant}) × {item.quantity}
        </span>
        <span className="font-medium">₹{item.total}</span>
      </div>
    ))}
  </div>

  <div className="border-t pt-3 space-y-2">
    {/* Subtotal */}
    <div className="flex justify-between">
      <span>Subtotal</span>
      <span className="font-medium">₹{pricing.subtotal}</span>
    </div>

    {/* Discount */}
    {pricing.discount.applied && (
      <div className="flex justify-between text-green-600">
        <span>
          {pricing.discount.label}
          ({pricing.discount.value}
          {pricing.discount.type === 'percentage' ? '%' : '₹'} off)
        </span>
        <span>-₹{pricing.discount.amount}</span>
      </div>
    )}

    {/* Shipping */}
    <div className="flex justify-between">
      <span>
        Shipping ({pricing.shipping.zone})
      </span>
      <span>
        {pricing.shipping.freeShippingApplied ? (
          <span className="text-green-600 font-medium">FREE</span>
        ) : (
          `₹${pricing.shipping.fee}`
        )}
      </span>
    </div>

    {/* Shipping Discount */}
    {pricing.shipping.discount.applied && (
      <div className="flex justify-between text-green-600 text-sm">
        <span>{pricing.shipping.discount.label}</span>
        <span>-₹{pricing.shipping.discount.amount}</span>
      </div>
    )}

    {/* Tax */}
    {pricing.tax.applied && (
      <div className="flex justify-between text-sm">
        <span>{pricing.tax.label}</span>
        <span>₹{pricing.tax.amount}</span>
      </div>
    )}
  </div>

  {/* Total */}
  <div className="border-t-2 border-gray-800 mt-3 pt-3">
    <div className="flex justify-between items-center">
      <span className="text-lg font-bold">TOTAL</span>
      <span className="text-2xl font-bold">₹{pricing.total}</span>
    </div>
  </div>

  {/* Savings */}
  {pricing.savings.total > 0 && (
    <div className="mt-2 bg-green-50 rounded p-2 text-center">
      <span className="text-green-700 font-medium">
        🎉 You Save: ₹{pricing.savings.total}
      </span>
    </div>
  )}
</div>
```

**Real-time Calculation:**
```js
import { calculateOrderPricing } from '@/lib/pricing-config';

// On cart update
const config = await api.get('/configurations/store-config');
const pricing = calculateOrderPricing(cart, config, { shippingZone: 'Regional' });
setPricing(pricing);
```

#### 3. Admin Order View

Show complete pricing breakdown from `order.pricing`:

```jsx
<div className="order-pricing">
  <h3 className="font-semibold mb-3">Pricing Breakdown</h3>

  <div className="space-y-2 text-sm">
    <div className="flex justify-between">
      <span>Subtotal ({order.pricing.items} items)</span>
      <span>₹{order.pricing.subtotal}</span>
    </div>

    {order.pricing.discount.applied && (
      <div className="flex justify-between text-green-600">
        <span>{order.pricing.discount.label}</span>
        <span>-₹{order.pricing.discount.amount}</span>
      </div>
    )}

    <div className="flex justify-between">
      <span>Shipping ({order.pricing.shipping.zone})</span>
      <span>₹{order.pricing.shipping.finalFee}</span>
    </div>

    {order.pricing.tax.applied && (
      <div className="flex justify-between">
        <span>{order.pricing.tax.label}</span>
        <span>₹{order.pricing.tax.amount}</span>
      </div>
    )}

    <div className="border-t pt-2 flex justify-between font-bold">
      <span>Total</span>
      <span>₹{order.pricing.total}</span>
    </div>

    {order.pricing.savings.total > 0 && (
      <div className="text-green-600">
        Customer Saved: ₹{order.pricing.savings.total}
      </div>
    )}
  </div>
</div>
```

### Mobile-First Design Guidelines

✅ **Responsive Breakpoints:**
```css
/* Mobile First */
.container { padding: 1rem; }

/* Tablet */
@media (min-width: 768px) {
  .container { padding: 2rem; }
}

/* Desktop */
@media (min-width: 1024px) {
  .container { padding: 3rem; max-width: 1200px; }
}
```

✅ **Touch-Friendly:**
- Minimum button height: 44px
- Adequate spacing between interactive elements
- Large tap targets for switches/checkboxes

✅ **Mobile Navigation:**
- Sticky totals on checkout
- Collapsible sections for settings
- Bottom sheet for zone selection

✅ **Performance:**
- Lazy load pricing calculations
- Debounce input changes
- Optimize re-renders

### Testing Checklist

**Scenario 1: No Discounts**
- Config: Shipping ₹50, No discounts, No tax
- Cart: ₹1000
- Expected: ₹1050 total

**Scenario 2: Free Shipping**
- Config: Free shipping above ₹500, 10% discount
- Cart: ₹600
- Expected: Subtotal ₹600, Discount ₹60, Shipping ₹0, Total ₹540

**Scenario 3: Full Config**
- Config: All enabled (10% discount, ₹50 shipping, 50% shipping discount, 18% GST)
- Cart: ₹300
- Expected: Subtotal ₹300, Discount ₹30, Shipping ₹25, Tax ₹58.50, Total ₹353.50

### Implementation Status

| Component | Status |
|-----------|--------|
| Backend API | ✅ Complete |
| Pricing Logic | ✅ Complete |
| Order Schema | ✅ Complete |
| Admin Settings UI | ✅ Complete |
| Checkout UI | ✅ Complete |
| Order View UI | ✅ Complete |
| Per-Product GST (0/5/12/18%) | ✅ Complete |
| Swiggy-style Cart UX | ✅ Complete |
| Order Date/Status Filters | ✅ Complete |
| Order Export to Excel | ✅ Complete |
| Production Sheet View | ✅ Complete |
| Excel Import/Export (with GST) | ✅ Complete |
| PWA Install Prompt (UBCL branded) | ✅ Complete |

### Files Reference

- `lib/pricing-config.js` - Pricing calculation engine
- `app/api/[[...path]]/route.js` - API endpoints
- `CLAUDE.md` - This documentation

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

`lib/seed.js` provides the **official UBCL product catalog** (from price list W.E.F 01.02.2026):

**10 Categories with products:**
1. Puffs (8 products)
2. Breads (16 products) — includes plain/milk/wheat/sandwich breads at 0% GST
3. Toast & Khari (10 products)
4. Sweet Bakes (11 products)
5. Muffins (7 products)
6. Cookies (27 products)
7. Cakes (18 products)
8. Plum Cakes (13 products)
9. Snacks (9 products)
10. Special Items (7 products)

**GST assignment in seed data:**
- `gstSlab: 0` — Plain Bread 180/400/800g, Milk Bread 400/800g, Sandwich Bread, Wheat Bread 200/400g
- `gstSlab: 5` — all other bakery products (default)

---

## Product Schema

Products are simple (no multi-variant system) — price and GST are directly on the product:

```js
{
  id: "uuid",
  code: "PRD-001",
  categoryId: "...",
  categoryName: "Breads",
  name: "Milk Bread 400gms",
  description: "",
  price: 35,        // GST-inclusive landing price (as on price list)
  gstSlab: 0,       // 0 | 5 | 12 | 18 — per Indian GST law
  sku: "BRD-001",
  image: null,
  isActive: true,
  createdAt: "..."
}
```

## Per-Product GST System

Each product carries its own `gstSlab` (valid values: `0`, `5`, `12`, `18`).

**Price stored = GST-inclusive landing price** (as printed on the official price list).

**Display breakdown formula:**
```js
function calcGst(price, gstSlab) {
  if (!gstSlab || gstSlab === 0) return null;
  const taxable = price / (1 + gstSlab / 100);
  const gstAmt = price - taxable;
  return {
    taxable: taxable.toFixed(2),
    cgst: (gstAmt / 2).toFixed(2),   // Central GST
    sgst: (gstAmt / 2).toFixed(2),   // State GST
    rate: gstSlab,
  };
}
```

Displayed on product card as: `Incl. 5% GST · Taxable ₹X.XX · CGST ₹X.XX + SGST ₹X.XX`

**GST rates per UBCL price list (W.E.F 01.02.2026):**
- **0%** — Plain Bread (all sizes), Milk Bread, Sandwich Bread, Wheat Bread
- **5%** — all other bakery products

---

## Cart / Order Item Schema

```js
{
  productId: "uuid",
  productName: "Milk Bread 400gms",
  variantId: "uuid",          // same as productId for simple products
  combination: {},
  combinationLabel: '',
  sku: "BRD-001",
  variantName: '',
  price: 35,
  quantity: 3,
  image: null
}
```

---

## Storefront (app/categories/page.js)

### Swiggy/Zomato-style Cart UX

Product cards use inline cart controls — no separate cart page needed for quick add:

- **qty === 0**: Shows "Add" button with `+` icon (border-primary, full width)
- **qty > 0**: Shows inline `[-] qty [+]` row (border-primary, same height)
- Cart state read directly from `useApp()` → `cart` array
- `getCartQty(productId)` — finds item in cart where `variantId === productId`
- Add: `addToCart({productId, productName, price, quantity:1, image, sku})`
- Increase: `updateCartQuantity(product.id, product.id, qty + 1)`
- Decrease: `updateCartQuantity(product.id, product.id, qty - 1)` (or `removeFromCart` if qty ≤ 1)

### GST Display
Each product card shows GST breakdown below the price when `gstSlab > 0`.

---

## Admin Panel (app/admin/page.js)

### Orders Tab Features

**Filters (default: today's orders):**
```js
const todayStr = new Date().toISOString().slice(0, 10);
const [orderDateFrom, setOrderDateFrom] = useState(todayStr);
const [orderDateTo, setOrderDateTo] = useState(todayStr);
const [orderStatusFilter, setOrderStatusFilter] = useState('all');
```
- Date range pickers (from / to)
- Status filter (all / pending / confirmed / shipped / delivered / cancelled)
- Quick buttons: "Today" / "All Time"
- Export to Excel button → calls `GET /api/export-orders`

**Two sub-views:**
1. **Orders List** — filtered order cards with status badges
2. **Production Sheet** — consolidated item quantities across filtered orders:
```js
// Aggregates items from all filtered orders by productId
const consolidated = {};
filtered.forEach(order => {
  (order.items || []).forEach(item => {
    const key = item.productId || item.productName;
    if (!consolidated[key]) {
      consolidated[key] = { name: item.productName, sku: item.sku || '', qty: 0 };
    }
    consolidated[key].qty += (item.quantity || 1);
  });
});
```

### Product Form
- **GST Slab** dropdown: 0%, 5%, 12%, 18%
- Price field labelled "GST-inclusive (landing) price"
- GST% shown as amber badge in products table

### Theme
- All buttons/accents use gold theme `#AA7418` (no purple anywhere)
- Admin badge: `text-amber-800 bg-amber-100`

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
