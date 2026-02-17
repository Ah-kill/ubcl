# OTP & Order Notifications — Implementation Plan

## Current State

- Demo OTP: hardcoded `123456` for all users
- No real SMS sending
- No order status notifications to users

---

## 1. Real OTP System

### Approach

Self-managed OTP stored in Firestore + external SMS provider to deliver the code.

### Firestore Collection: `otps`

**Keyed by phone number** — max 1 document per phone at any time.

```
otps/{phone_hash}
├── phone: "+919876543210"       ← full phone number
├── otp: "482917"                ← 6-digit random code
├── expiresAt: Timestamp         ← createdAt + 5 minutes
├── attempts: 0                  ← wrong guess counter (max 3)
├── createdAt: Timestamp
```

### OTP Lifecycle

```
REQUEST OTP (send-otp endpoint)
│
├── Generate 6-digit random OTP
├── Upsert doc in otps collection (overwrite if exists)
│   → New OTP, attempts = 0, fresh 5 min expiry
├── Send OTP via SMS provider
└── Return success to client

RESEND OTP (same endpoint, called again)
│
├── Same flow as above — overwrites old doc
├── Old OTP is dead (doc overwritten with new OTP)
└── Rate limit: max 3 resends per phone per 15 min (optional)

VERIFY OTP (verify-otp endpoint)
│
├── Fetch doc from otps collection by phone
├── Check: doc exists?
│   └── No → return "OTP not found, request a new one"
├── Check: expiresAt > now?
│   └── No → delete doc, return "OTP expired"
├── Check: attempts < 3?
│   └── No → delete doc, return "Too many attempts, request new OTP"
├── Check: submitted OTP === stored OTP?
│   ├── Yes → DELETE doc → proceed with login/user creation
│   └── No → increment attempts, return "Invalid OTP"
```

### Edge Cases

| Scenario | Behavior |
|----------|----------|
| User requests new OTP | Old one overwritten, only latest works |
| User enters old OTP after resend | Won't match — doc has new OTP value |
| OTP expires (5 min) | Verification rejects, doc cleaned up |
| Brute force (3 wrong guesses) | Doc deleted, must request fresh OTP |
| User verifies successfully | Doc deleted immediately |
| Multiple phones requesting OTP | Each phone has its own doc, no conflicts |
| Orphan docs (never verified) | Auto-cleaned by Firestore TTL policy or ignored (overwritten on next request) |

### Rate Limiting (Recommended)

Add a `rateLimits` collection or fields on the OTP doc:

```
otps/{phone_hash}
├── ... (existing fields)
├── sendCount: 3                 ← how many times OTP sent in current window
├── windowStart: Timestamp       ← when the rate limit window started
```

- Max 3 OTP requests per phone per 15 minutes
- Max 5 OTP requests per phone per hour
- Prevents SMS cost abuse

---

## 2. SMS Provider Options

### Option A: MSG91 (Recommended for India)

- **Cost:** ~₹0.15–0.20 per SMS
- **DLT Registration:** Required for India (transactional SMS)
- **API:** Simple REST API
- **Setup:**
  1. Create MSG91 account → get authKey
  2. Register DLT template for OTP message
  3. API call: `POST https://control.msg91.com/api/v5/otp`

```js
// Example MSG91 OTP send
const response = await fetch('https://control.msg91.com/api/v5/otp', {
  method: 'POST',
  headers: {
    'authkey': process.env.MSG91_AUTH_KEY,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    mobile: '919876543210',
    template_id: 'YOUR_DLT_TEMPLATE_ID',
    otp_length: 6
  })
});
```

### Option B: Twilio

- **Cost:** ~$0.05 per SMS (global)
- **Setup:** Account SID + Auth Token
- **Better for:** International users, global reach

```js
// Example Twilio send
const client = require('twilio')(accountSid, authToken);
await client.messages.create({
  body: `Your OTP is: ${otp}`,
  from: '+1XXXXXXXXXX',
  to: '+919876543210'
});
```

### Option C: Zoho (If Included in Premium)

- Check Zoho premium plan for: **Zoho SMS** or **Zoho Flow** with SMS integration
- If available, no extra cost since already paying for premium
- API integration similar to above

### Option D: Firebase Phone Auth (Alternative)

- Firebase handles OTP generation, sending, and verification entirely
- **Cost:** $0.06/verification (first 10K/month free on Blaze)
- **Drawback:** Requires reCAPTCHA, less control over SMS content
- **Benefit:** Zero custom code for OTP logic — Firebase SDK handles everything

---

## 3. Order Status Notifications

### When to Notify

Trigger notification when admin updates order status via `PUT /api/orders/:id`.

Status transitions that trigger notification:

| Old Status | New Status | Message Template |
|------------|-----------|-----------------|
| Pending | Confirmed | "Your order {orderNumber} has been confirmed!" |
| Confirmed | Processing | "Your order {orderNumber} is being processed." |
| Processing | Shipped | "Your order {orderNumber} has been shipped!" |
| Shipped | Delivered | "Your order {orderNumber} has been delivered." |
| Any | Cancelled | "Your order {orderNumber} has been cancelled." |
| — | Payment Received | "Payment received for order {orderNumber}." |

### Firestore Collection: `notifications`

```
notifications/{docId}
├── userId: "user123"
├── orderId: "order456"
├── orderNumber: "ORD-001"
├── type: "order_status"
├── oldStatus: "pending"
├── newStatus: "confirmed"
├── message: "Your order ORD-001 has been confirmed!"
├── channel: "sms" | "whatsapp" | "fcm"
├── deliveryStatus: "pending" | "sent" | "failed"
├── phone: "+919876543210"
├── createdAt: Timestamp
├── sentAt: Timestamp | null
```

### Notification Channels

#### Channel A: SMS (Same provider as OTP)

- Simple, reliable, works on all phones
- Cost per notification: same as OTP SMS cost
- Best for: critical updates (shipped, delivered)

#### Channel B: WhatsApp Business API

- Higher open rate than SMS (~98%)
- Via MSG91 / Twilio WhatsApp API
- Requires WhatsApp Business account + approved templates
- **Cost:** ~₹0.50-1.00 per message (India, via BSP)
- Best for: B2B where all users have WhatsApp

#### Channel C: Firebase Cloud Messaging (FCM) — Free

- Push notifications to browser/app
- **Cost:** Free
- **Requirement:** User must grant notification permission in browser
- Best for: non-critical updates, in-app notifications
- Can be used as **fallback** alongside SMS/WhatsApp

### Recommended Strategy

```
Primary:   SMS (same provider as OTP — already integrated)
Optional:  WhatsApp (if users prefer it, add later)
Free add:  FCM push notifications (supplement, not replace)
```

---

## 4. Implementation Order

### Phase 1: Real OTP

1. Add `otps` collection logic in `lib/firestore-db.js`
2. Create SMS service module: `lib/sms.js` (provider-agnostic wrapper)
3. Update `POST /api/auth/send-otp` — generate OTP, store in Firestore, send SMS
4. Update `POST /api/auth/verify-otp` — validate against Firestore, delete on success
5. Add rate limiting
6. Keep demo mode toggle via env variable: `DEMO_OTP=true` for local dev
7. Environment variables needed:
   ```
   SMS_PROVIDER=msg91          # or twilio, zoho
   MSG91_AUTH_KEY=xxx
   MSG91_TEMPLATE_ID=xxx
   DEMO_OTP=true               # set false in production
   ```

### Phase 2: Order Status Notifications

1. Add `notifications` collection logic
2. Create notification service: `lib/notifications.js`
3. Update `PUT /api/orders/:id` — after status change, create notification + send SMS
4. Add notification history API: `GET /api/notifications?userId=X`
5. (Optional) Add FCM for browser push notifications
6. (Optional) Add WhatsApp channel

---

## 5. Updated DB Structure (Full)

### Existing Collections (No Changes)

```
users          → id, phone, isAdmin, name, storeName, address
categories     → id, name, isActive
subcategories  → id, categoryId, name, isActive
products       → id, subcategoryId, name, variants[], isActive
carts          → userId, items[]
orders         → id, userId, orderNumber, status, paymentStatus, items[]
```

### New Collections

```
otps
├── {phone_hash}
│   ├── phone: string
│   ├── otp: string (6 digits)
│   ├── expiresAt: Timestamp
│   ├── attempts: number (max 3)
│   ├── sendCount: number (rate limit counter)
│   ├── windowStart: Timestamp (rate limit window)
│   └── createdAt: Timestamp

notifications
├── {auto_id}
│   ├── userId: string
│   ├── orderId: string
│   ├── orderNumber: string
│   ├── type: "order_status" | "otp" | "general"
│   ├── oldStatus: string | null
│   ├── newStatus: string | null
│   ├── message: string
│   ├── channel: "sms" | "whatsapp" | "fcm"
│   ├── deliveryStatus: "pending" | "sent" | "failed"
│   ├── phone: string
│   ├── errorMessage: string | null
│   ├── createdAt: Timestamp
│   └── sentAt: Timestamp | null
```

---

## 6. Cost Estimate (Monthly)

Assuming 500 users, 2 OTPs/user/month, 3 orders/user/month:

| Item | Count | Cost (MSG91) | Cost (Twilio) |
|------|-------|-------------|--------------|
| OTP SMS | 1,000 | ₹150–200 | $50 |
| Order notifications | 4,500 | ₹675–900 | $225 |
| **Total** | **5,500** | **₹825–1,100/mo** | **$275/mo** |

MSG91 is significantly cheaper for India-based users.

---

## 7. Security Considerations

- Never log or expose OTP values in API responses (only return "OTP sent")
- Hash phone numbers for Firestore doc IDs if needed
- Delete OTP docs immediately after successful verification
- Rate limit OTP requests to prevent SMS bombing (cost + abuse)
- Validate phone number format before sending SMS
- Use environment variables for all API keys — never hardcode
- Keep `DEMO_OTP=true` only in development, never in production
