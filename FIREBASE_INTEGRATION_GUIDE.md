# B2B OrderMate - Complete Firebase Integration Guide

## Table of Contents
1. [Project Overview](#project-overview)
2. [Current Project Structure](#current-project-structure)
3. [Firebase Project Setup](#firebase-project-setup)
4. [Firebase Authentication (Phone OTP)](#firebase-authentication-phone-otp)
5. [Firebase Firestore Database](#firebase-firestore-database)
6. [Firebase Hosting Deployment](#firebase-hosting-deployment)
7. [Razorpay Payment Integration](#razorpay-payment-integration)
8. [Security Rules](#security-rules)
9. [Environment Variables](#environment-variables)
10. [Complete Code Files](#complete-code-files)

---

## 1. Project Overview

**B2B OrderMate** is a production-ready full-stack B2B ordering system with:
- Customer Portal: Browse categories → subcategories → products with variants → cart → checkout
- Admin Panel: Full CRUD for categories, subcategories, products, orders, and customers
- Phone OTP Authentication
- Order Management with status tracking
- Variant-based pricing with images and descriptions

### User Roles
1. **Customer** - Browse products, place orders, track order history
2. **Admin** - Manage catalog, process orders, view customers

---

## 2. Current Project Structure

```
b2b-ordermate/
├── app/
│   ├── api/
│   │   └── [[...path]]/
│   │       └── route.js          # All API endpoints
│   ├── globals.css               # Global styles with Tailwind
│   ├── layout.js                 # Root layout
│   └── page.js                   # Main application (2500+ lines)
├── components/
│   └── ui/                       # shadcn/ui components
├── lib/
│   ├── mongodb.js                # MongoDB connection (replace with Firebase)
│   ├── seed.js                   # Sample data generator
│   └── utils.js                  # Utility functions
├── .env                          # Environment variables
├── package.json                  # Dependencies
├── tailwind.config.js            # Tailwind configuration
└── next.config.js                # Next.js configuration
```

---

## 3. Firebase Project Setup

### Step 1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add Project"
3. Enter project name: `b2b-ordermate`
4. Enable/Disable Google Analytics (optional)
5. Click "Create Project"

### Step 2: Enable Required Services

#### A. Authentication
1. In Firebase Console → Authentication → Get Started
2. Click "Sign-in method" tab
3. Enable "Phone" provider
4. Add your domain to authorized domains

#### B. Firestore Database
1. In Firebase Console → Firestore Database → Create Database
2. Choose "Start in production mode" (we'll add rules later)
3. Select closest region (e.g., `asia-south1` for India)

#### C. Firebase Hosting
1. In Firebase Console → Hosting → Get Started
2. Follow the setup wizard

### Step 3: Get Firebase Configuration

1. Go to Project Settings (gear icon)
2. Under "Your apps" → Click web icon (</>)
3. Register app with nickname: `b2b-ordermate-web`
4. Copy the Firebase config object:

```javascript
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "b2b-ordermate.firebaseapp.com",
  projectId: "b2b-ordermate",
  storageBucket: "b2b-ordermate.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
```

### Step 4: Install Firebase CLI

```bash
npm install -g firebase-tools
firebase login
firebase init
```

Select:
- Firestore
- Hosting
- Functions (optional)

---

## 4. Firebase Authentication (Phone OTP)

### Install Firebase SDK

```bash
npm install firebase
# or
yarn add firebase
```

### Create Firebase Configuration File

Create `lib/firebase.js`:

```javascript
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db, RecaptchaVerifier, signInWithPhoneNumber };
```

### Phone OTP Implementation

Update the Login component to use Firebase Phone Auth:

```javascript
// In your Login component
import { auth, RecaptchaVerifier, signInWithPhoneNumber } from '@/lib/firebase';
import { useState, useEffect } from 'react';

function LoginPage({ onLogin }) {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState('phone');
  const [loading, setLoading] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState(null);

  useEffect(() => {
    // Initialize reCAPTCHA
    if (typeof window !== 'undefined' && !window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible',
        callback: () => {
          // reCAPTCHA solved
        }
      });
    }
  }, []);

  const sendOTP = async () => {
    if (phone.length < 10) {
      toast.error('Please enter a valid phone number');
      return;
    }
    
    setLoading(true);
    try {
      const phoneNumber = '+91' + phone;
      const appVerifier = window.recaptchaVerifier;
      const result = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
      setConfirmationResult(result);
      toast.success('OTP sent successfully!');
      setStep('otp');
    } catch (error) {
      console.error('Error sending OTP:', error);
      toast.error(error.message || 'Failed to send OTP');
      // Reset reCAPTCHA on error
      window.recaptchaVerifier.render().then((widgetId) => {
        window.grecaptcha.reset(widgetId);
      });
    }
    setLoading(false);
  };

  const verifyOTP = async () => {
    if (!confirmationResult) {
      toast.error('Please request OTP first');
      return;
    }
    
    setLoading(true);
    try {
      const result = await confirmationResult.confirm(otp);
      const user = result.user;
      
      // Check if user exists in Firestore, if not create
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      
      if (!userDoc.exists()) {
        // New user - create profile
        await setDoc(doc(db, 'users', user.uid), {
          id: user.uid,
          phone: user.phoneNumber,
          role: 'customer',
          createdAt: new Date().toISOString()
        });
        onLogin({ id: user.uid, phone: user.phoneNumber, role: 'customer' }, user.accessToken, true);
      } else {
        // Existing user
        const userData = userDoc.data();
        onLogin(userData, user.accessToken, !userData.name);
      }
      
      toast.success('Login successful!');
    } catch (error) {
      console.error('Error verifying OTP:', error);
      toast.error('Invalid OTP. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div>
      {/* Add invisible reCAPTCHA container */}
      <div id="recaptcha-container"></div>
      
      {/* Rest of your login UI */}
    </div>
  );
}
```

---

## 5. Firebase Firestore Database

### Database Schema

#### Collections Structure:

```
firestore/
├── users/
│   └── {userId}/
│       ├── id: string
│       ├── phone: string
│       ├── name: string
│       ├── storeName: string
│       ├── address: string
│       ├── role: 'customer' | 'admin'
│       ├── createdAt: timestamp
│       └── updatedAt: timestamp
│
├── categories/
│   └── {categoryId}/
│       ├── id: string
│       ├── name: string
│       ├── description: string
│       ├── image: string
│       ├── isActive: boolean
│       ├── createdAt: timestamp
│       └── updatedAt: timestamp
│
├── subcategories/
│   └── {subcategoryId}/
│       ├── id: string
│       ├── categoryId: string
│       ├── name: string
│       ├── description: string
│       ├── isActive: boolean
│       ├── createdAt: timestamp
│       └── updatedAt: timestamp
│
├── products/
│   └── {productId}/
│       ├── id: string
│       ├── subcategoryId: string
│       ├── name: string
│       ├── description: string
│       ├── image: string
│       ├── variants: [
│       │   {
│       │     id: string,
│       │     name: string,
│       │     description: string,
│       │     image: string,
│       │     price: number,
│       │     stock: number
│       │   }
│       │ ]
│       ├── isActive: boolean
│       ├── createdAt: timestamp
│       └── updatedAt: timestamp
│
├── carts/
│   └── {userId}/
│       ├── userId: string
│       ├── items: [
│       │   {
│       │     productId: string,
│       │     productName: string,
│       │     variantId: string,
│       │     variantName: string,
│       │     price: number,
│       │     quantity: number,
│       │     image: string
│       │   }
│       │ ]
│       └── updatedAt: timestamp
│
├── orders/
│   └── {orderId}/
│       ├── id: string
│       ├── orderNumber: string
│       ├── userId: string
│       ├── items: array
│       ├── customerDetails: {
│       │   name: string,
│       │   phone: string,
│       │   storeName: string,
│       │   address: string
│       │ }
│       ├── totalAmount: number
│       ├── transportMode: string
│       ├── status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled'
│       ├── paymentStatus: 'pending' | 'paid' | 'failed'
│       ├── paymentId: string
│       ├── createdAt: timestamp
│       └── updatedAt: timestamp
│
└── payments/
    └── {paymentId}/
        ├── id: string
        ├── orderId: string
        ├── userId: string
        ├── amount: number
        ├── razorpayOrderId: string
        ├── razorpayPaymentId: string
        ├── status: 'created' | 'success' | 'failed'
        ├── createdAt: timestamp
        └── updatedAt: timestamp
```

### Firestore Helper Functions

Create `lib/firestore.js`:

```javascript
import { db } from './firebase';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp
} from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';

// ============ CATEGORIES ============
export async function getCategories() {
  const q = query(
    collection(db, 'categories'),
    where('isActive', '==', true),
    orderBy('createdAt', 'desc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function createCategory(data) {
  const id = uuidv4();
  const categoryData = {
    id,
    ...data,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  await setDoc(doc(db, 'categories', id), categoryData);
  return categoryData;
}

export async function updateCategory(id, data) {
  await updateDoc(doc(db, 'categories', id), {
    ...data,
    updatedAt: serverTimestamp()
  });
}

export async function deleteCategory(id) {
  await updateDoc(doc(db, 'categories', id), {
    isActive: false,
    updatedAt: serverTimestamp()
  });
}

// ============ SUBCATEGORIES ============
export async function getSubcategories(categoryId = null) {
  let q = query(
    collection(db, 'subcategories'),
    where('isActive', '==', true)
  );
  
  if (categoryId) {
    q = query(q, where('categoryId', '==', categoryId));
  }
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function createSubcategory(data) {
  const id = uuidv4();
  const subcategoryData = {
    id,
    ...data,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  await setDoc(doc(db, 'subcategories', id), subcategoryData);
  return subcategoryData;
}

export async function updateSubcategory(id, data) {
  await updateDoc(doc(db, 'subcategories', id), {
    ...data,
    updatedAt: serverTimestamp()
  });
}

export async function deleteSubcategory(id) {
  await updateDoc(doc(db, 'subcategories', id), {
    isActive: false,
    updatedAt: serverTimestamp()
  });
}

// ============ PRODUCTS ============
export async function getProducts(subcategoryId = null) {
  let q = query(
    collection(db, 'products'),
    where('isActive', '==', true)
  );
  
  if (subcategoryId) {
    q = query(q, where('subcategoryId', '==', subcategoryId));
  }
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function getProduct(id) {
  const docSnap = await getDoc(doc(db, 'products', id));
  return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
}

export async function createProduct(data) {
  const id = uuidv4();
  const productData = {
    id,
    ...data,
    variants: data.variants.map(v => ({ ...v, id: v.id || uuidv4() })),
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  await setDoc(doc(db, 'products', id), productData);
  return productData;
}

export async function updateProduct(id, data) {
  await updateDoc(doc(db, 'products', id), {
    ...data,
    updatedAt: serverTimestamp()
  });
}

export async function deleteProduct(id) {
  await updateDoc(doc(db, 'products', id), {
    isActive: false,
    updatedAt: serverTimestamp()
  });
}

// ============ ORDERS ============
export async function getOrders(userId = null, isAdmin = false) {
  let q;
  
  if (isAdmin) {
    q = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc')
    );
  } else {
    q = query(
      collection(db, 'orders'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
  }
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function getOrder(id) {
  const docSnap = await getDoc(doc(db, 'orders', id));
  return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
}

export async function createOrder(data) {
  const id = uuidv4();
  const orderData = {
    id,
    orderNumber: `ORD-${Date.now()}`,
    ...data,
    status: 'pending',
    paymentStatus: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  await setDoc(doc(db, 'orders', id), orderData);
  
  // Clear user's cart
  if (data.userId) {
    await setDoc(doc(db, 'carts', data.userId), {
      userId: data.userId,
      items: [],
      updatedAt: serverTimestamp()
    });
  }
  
  return orderData;
}

export async function updateOrderStatus(id, status, paymentStatus = null) {
  const updateData = {
    status,
    updatedAt: serverTimestamp()
  };
  if (paymentStatus) {
    updateData.paymentStatus = paymentStatus;
  }
  await updateDoc(doc(db, 'orders', id), updateData);
}

// ============ CART ============
export async function getCart(userId) {
  const docSnap = await getDoc(doc(db, 'carts', userId));
  return docSnap.exists() ? docSnap.data() : { userId, items: [] };
}

export async function updateCart(userId, items) {
  await setDoc(doc(db, 'carts', userId), {
    userId,
    items,
    updatedAt: serverTimestamp()
  });
}

// ============ USERS ============
export async function getUser(userId) {
  const docSnap = await getDoc(doc(db, 'users', userId));
  return docSnap.exists() ? docSnap.data() : null;
}

export async function updateUser(userId, data) {
  await updateDoc(doc(db, 'users', userId), {
    ...data,
    updatedAt: serverTimestamp()
  });
}

export async function getAllUsers() {
  const snapshot = await getDocs(collection(db, 'users'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

// ============ ADMIN STATS ============
export async function getAdminStats() {
  const [categories, products, orders, users] = await Promise.all([
    getDocs(query(collection(db, 'categories'), where('isActive', '==', true))),
    getDocs(query(collection(db, 'products'), where('isActive', '==', true))),
    getDocs(collection(db, 'orders')),
    getDocs(collection(db, 'users'))
  ]);
  
  const recentOrders = await getDocs(
    query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(5))
  );
  
  return {
    totalCategories: categories.size,
    totalProducts: products.size,
    totalOrders: orders.size,
    totalUsers: users.size,
    recentOrders: recentOrders.docs.map(doc => doc.data())
  };
}
```

---

## 6. Firebase Hosting Deployment

### Step 1: Build the Next.js App

```bash
npm run build
# or
yarn build
```

### Step 2: Configure Firebase Hosting

Create `firebase.json`:

```json
{
  "hosting": {
    "source": ".",
    "ignore": [
      "firebase.json",
      "**/.*",
      "**/node_modules/**"
    ],
    "frameworksBackend": {
      "region": "asia-south1"
    }
  },
  "firestore": {
    "rules": "firestore.rules",
    "indexes": "firestore.indexes.json"
  }
}
```

### Step 3: Deploy

```bash
firebase deploy
```

### Alternative: Export as Static (if no SSR needed)

Update `next.config.js`:

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true
  }
};

module.exports = nextConfig;
```

Then:

```bash
npm run build
firebase deploy --only hosting
```

---

## 7. Razorpay Payment Integration

### Step 1: Get Razorpay Credentials

1. Sign up at [Razorpay Dashboard](https://dashboard.razorpay.com/)
2. Go to Settings → API Keys
3. Generate Test/Live API Keys
4. Copy Key ID and Key Secret

### Step 2: Install Razorpay SDK

```bash
npm install razorpay
# For frontend
# Razorpay checkout script is loaded via CDN
```

### Step 3: Create Payment API Endpoints

Create `app/api/payment/route.js`:

```javascript
import Razorpay from 'razorpay';
import { NextResponse } from 'next/server';
import crypto from 'crypto';

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// Create Razorpay Order
export async function POST(request) {
  try {
    const { amount, orderId, customerName, customerPhone } = await request.json();
    
    const razorpayOrder = await razorpay.orders.create({
      amount: amount * 100, // Razorpay expects amount in paise
      currency: 'INR',
      receipt: orderId,
      notes: {
        orderId,
        customerName,
        customerPhone
      }
    });
    
    return NextResponse.json({
      success: true,
      orderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency
    });
  } catch (error) {
    console.error('Razorpay order creation failed:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

Create `app/api/payment/verify/route.js`:

```javascript
import { NextResponse } from 'next/server';
import crypto from 'crypto';

export async function POST(request) {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderId
    } = await request.json();
    
    // Verify signature
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');
    
    const isValid = expectedSignature === razorpay_signature;
    
    if (isValid) {
      // Update order payment status in Firestore
      // await updateOrderStatus(orderId, 'confirmed', 'paid');
      
      return NextResponse.json({
        success: true,
        message: 'Payment verified successfully'
      });
    } else {
      return NextResponse.json({
        success: false,
        message: 'Invalid signature'
      }, { status: 400 });
    }
  } catch (error) {
    console.error('Payment verification failed:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

### Step 4: Frontend Payment Component

```javascript
// PaymentButton component
function PaymentButton({ order, onSuccess, onFailure }) {
  const initiatePayment = async () => {
    try {
      // Create Razorpay order
      const response = await fetch('/api/payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: order.totalAmount,
          orderId: order.id,
          customerName: order.customerDetails.name,
          customerPhone: order.customerDetails.phone
        })
      });
      
      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error);
      }
      
      // Open Razorpay checkout
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: data.amount,
        currency: data.currency,
        name: 'B2B OrderMate',
        description: `Order #${order.orderNumber}`,
        order_id: data.orderId,
        handler: async function (response) {
          // Verify payment
          const verifyResponse = await fetch('/api/payment/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              orderId: order.id
            })
          });
          
          const verifyData = await verifyResponse.json();
          
          if (verifyData.success) {
            onSuccess(response);
          } else {
            onFailure(verifyData.message);
          }
        },
        prefill: {
          name: order.customerDetails.name,
          contact: order.customerDetails.phone
        },
        theme: {
          color: '#3B82F6'
        }
      };
      
      const razorpay = new window.Razorpay(options);
      razorpay.open();
      
    } catch (error) {
      console.error('Payment initiation failed:', error);
      onFailure(error.message);
    }
  };
  
  return (
    <Button onClick={initiatePayment}>
      Pay ₹{order.totalAmount}
    </Button>
  );
}
```

Add Razorpay script to `app/layout.js`:

```javascript
import Script from 'next/script';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      </head>
      <body>{children}</body>
    </html>
  );
}
```

---

## 8. Security Rules

### Firestore Security Rules

Create `firestore.rules`:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Helper function to check if user is admin
    function isAdmin() {
      return request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    // Helper function to check if user is authenticated
    function isAuthenticated() {
      return request.auth != null;
    }
    
    // Helper function to check if user owns the document
    function isOwner(userId) {
      return request.auth.uid == userId;
    }
    
    // Users collection
    match /users/{userId} {
      allow read: if isAuthenticated() && (isOwner(userId) || isAdmin());
      allow create: if isAuthenticated() && isOwner(userId);
      allow update: if isAuthenticated() && (isOwner(userId) || isAdmin());
      allow delete: if isAdmin();
    }
    
    // Categories collection
    match /categories/{categoryId} {
      allow read: if true; // Public read
      allow write: if isAdmin();
    }
    
    // Subcategories collection
    match /subcategories/{subcategoryId} {
      allow read: if true; // Public read
      allow write: if isAdmin();
    }
    
    // Products collection
    match /products/{productId} {
      allow read: if true; // Public read
      allow write: if isAdmin();
    }
    
    // Carts collection
    match /carts/{userId} {
      allow read, write: if isAuthenticated() && isOwner(userId);
    }
    
    // Orders collection
    match /orders/{orderId} {
      allow read: if isAuthenticated() && 
        (resource.data.userId == request.auth.uid || isAdmin());
      allow create: if isAuthenticated();
      allow update: if isAdmin();
      allow delete: if isAdmin();
    }
    
    // Payments collection
    match /payments/{paymentId} {
      allow read: if isAuthenticated() && 
        (resource.data.userId == request.auth.uid || isAdmin());
      allow create: if isAuthenticated();
      allow update: if isAdmin();
    }
  }
}
```

Deploy rules:

```bash
firebase deploy --only firestore:rules
```

---

## 9. Environment Variables

### `.env.local` (for local development)

```env
# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=b2b-ordermate.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=b2b-ordermate
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=b2b-ordermate.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123

# Razorpay Configuration
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_xxxxx
RAZORPAY_KEY_SECRET=your_secret_key

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Firebase Environment Variables (for production)

Set in Firebase Console → Hosting → Environment Variables

---

## 10. Complete Code Files

The complete source code is available in this project. Key files:

1. **`/app/page.js`** - Main application (2500+ lines) with all components
2. **`/app/api/[[...path]]/route.js`** - All API endpoints
3. **`/lib/mongodb.js`** - Database connection (replace with firebase.js)
4. **`/lib/seed.js`** - Sample data generator

### Quick Start Commands

```bash
# Clone/Download the project
git clone <your-repo>
cd b2b-ordermate

# Install dependencies
yarn install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your Firebase config

# Run development server
yarn dev

# Build for production
yarn build

# Deploy to Firebase
firebase deploy
```

---

## Summary Checklist

- [ ] Create Firebase project
- [ ] Enable Phone Authentication
- [ ] Create Firestore database
- [ ] Install Firebase SDK (`yarn add firebase`)
- [ ] Create `lib/firebase.js` configuration
- [ ] Create `lib/firestore.js` helper functions
- [ ] Update Login component with Firebase Phone Auth
- [ ] Replace API calls with Firestore functions
- [ ] Add Firestore security rules
- [ ] Get Razorpay API keys
- [ ] Create payment API endpoints
- [ ] Add Razorpay checkout to frontend
- [ ] Set environment variables
- [ ] Deploy to Firebase Hosting

---

## Support

For any issues or questions:
1. Check Firebase Console logs
2. Check browser console for errors
3. Verify environment variables are set correctly
4. Ensure Firestore rules allow your operations

---

**Note**: This guide provides the complete migration path from MongoDB to Firebase. The current code uses MongoDB - you'll need to replace the database calls with the Firestore functions provided above.
