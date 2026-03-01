import { NextResponse } from 'next/server';
import { connectToDatabase, getCollection } from '@/lib/firestore-db';
import { v4 as uuidv4 } from 'uuid';
import { seedCategories, generateSubcategories, generateProducts, resetSeedCounters } from '@/lib/seed';
import * as XLSX from 'xlsx';
import { DEFAULT_CONFIG, calculateOrderPricing } from '@/lib/pricing-config';

// Lazy-loaded to prevent module crash from breaking all API routes
let _verifyIdToken;
async function verifyIdToken(idToken) {
  if (!_verifyIdToken) {
    const mod = await import('@/lib/firebase-admin');
    _verifyIdToken = mod.verifyIdToken;
  }
  return _verifyIdToken(idToken);
}

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function jsonResponse(data, status = 200) {
  return NextResponse.json(data, { status, headers: corsHeaders });
}

// Extract and verify Firebase ID token from request headers
async function extractToken(request) {
  const auth = request.headers.get('Authorization');
  if (!auth || !auth.startsWith('Bearer ')) return null;

  const idToken = auth.slice(7);
  try {
    const decodedToken = await verifyIdToken(idToken);

    // Clean phone number to match Firestore format
    // Firebase returns: +919876543210
    // Firestore stores: 9876543210
    const phoneNumber = decodedToken.phone_number || '';
    const cleanPhone = phoneNumber.replace(/^\+91/, '').replace(/\D/g, '');

    console.log('[extractToken] Phone from token:', phoneNumber, '→ Clean:', cleanPhone);

    // Get user from Firestore to check admin status
    const users = await getCollection('users');
    const user = await users.findOne({ phone: cleanPhone });

    if (!user) {
      console.warn('[extractToken] User not found in Firestore for phone:', cleanPhone);
    } else {
      console.log('[extractToken] User found:', { id: user.id, isAdmin: user.isAdmin });
    }

    return {
      userId: user?.id || decodedToken.uid,
      phone: cleanPhone,
      isAdmin: user?.isAdmin === true,
      uid: decodedToken.uid,
      name: user?.name || null,
    };
  } catch (error) {
    console.error('[extractToken] Token verification failed:', error.message);
    return null;
  }
}

// Returns error response if not admin, null if OK
async function requireAdmin(request) {
  const token = await extractToken(request);

  console.log('[requireAdmin] Token:', token ? { userId: token.userId, phone: token.phone, isAdmin: token.isAdmin } : 'null');

  if (!token) {
    console.warn('[requireAdmin] No token found - returning 401');
    return jsonResponse({ error: 'Authentication required' }, 401);
  }

  if (token.isAdmin !== true) {
    console.warn('[requireAdmin] User is not admin - returning 403');
    return jsonResponse({
      error: 'Admin access required',
      debug: process.env.NODE_ENV === 'development' ? {
        userId: token.userId,
        phone: token.phone,
        isAdmin: token.isAdmin
      } : undefined
    }, 403);
  }

  console.log('[requireAdmin] Admin access granted for user:', token.userId);
  return null;
}

// ============ AUTH HANDLERS (Firebase Phone Auth) ============
async function handleSendOTP(req) {
  const { phone } = await req.json();
  if (!phone || phone.length < 10) {
    return jsonResponse({ error: 'Valid phone number required' }, 400);
  }

  // In development: Firebase Phone Auth is handled client-side with RecaptchaVerifier
  // This endpoint is a no-op for Firebase Auth (OTP is sent directly from client to Firebase)
  // Keeping this for backward compatibility with the frontend flow
  return jsonResponse({
    success: true,
    message: 'Please complete phone verification in your browser'
  });
}

async function handleVerifyOTP(req) {
  const { idToken, phone } = await req.json();

  console.log('[handleVerifyOTP] Received request:', { hasToken: !!idToken, phone });

  if (!idToken) {
    return jsonResponse({ error: 'Firebase ID token required' }, 400);
  }

  try {
    console.log('[handleVerifyOTP] Verifying Firebase ID token...');

    // Verify the Firebase ID token
    const decodedToken = await verifyIdToken(idToken);

    console.log('[handleVerifyOTP] Token verified successfully:', {
      uid: decodedToken.uid,
      phone_number: decodedToken.phone_number
    });

    const phoneNumber = decodedToken.phone_number;

    if (!phoneNumber) {
      console.error('[handleVerifyOTP] Phone number not found in token');
      return jsonResponse({ error: 'Phone number not found in token' }, 400);
    }

    // Extract just the digits (remove +91 country code if present)
    const cleanPhone = phoneNumber.replace(/^\+91/, '').replace(/\D/g, '');
    console.log('[handleVerifyOTP] Clean phone:', cleanPhone);

    // Get or create user in Firestore
    const users = await getCollection('users');
    let user = await users.findOne({ phone: cleanPhone });

    if (!user) {
      console.log('[handleVerifyOTP] Creating new user');
      user = {
        id: uuidv4(),
        phone: cleanPhone,
        isAdmin: false,
        createdAt: new Date().toISOString()
      };
      await users.insertOne(user);
    } else {
      console.log('[handleVerifyOTP] Found existing user:', user.id);
    }

    const isAdmin = user.isAdmin === true;

    return jsonResponse({
      success: true,
      user: {
        id: user.id,
        phone: user.phone,
        isAdmin,
        name: user.name,
        storeName: user.storeName,
        address: user.address,
        email: user.email || null,
      },
      token: idToken, // Return the Firebase ID token
      isNewUser: !user.name
    });
  } catch (error) {
    console.error('[handleVerifyOTP] ERROR:', error);
    console.error('[handleVerifyOTP] Error details:', {
      message: error.message,
      code: error.code,
      stack: error.stack
    });
    return jsonResponse({
      error: 'Invalid or expired token',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    }, 401);
  }
}

async function handleUpdateProfile(req) {
  const { userId, name, storeName, address, email } = await req.json();
  if (!name || !name.trim()) {
    return jsonResponse({ error: 'Name is required' }, 400);
  }
  if (email && email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return jsonResponse({ error: 'Invalid email address' }, 400);
  }
  const users = await getCollection('users');

  const updateFields = { name: name.trim(), storeName: storeName || '', address: address || '', updatedAt: new Date().toISOString() };
  if (email && email.trim()) updateFields.email = email.trim().toLowerCase();

  await users.updateOne({ id: userId }, { $set: updateFields });

  const user = await users.findOne({ id: userId });
  return jsonResponse({ success: true, user });
}

// Create or update a user and grant admin access (used by admin to add new admins)
async function handleCreateAdmin(req) {
  const { phone, name, storeName, address } = await req.json();
  if (!phone || phone.length < 10) {
    return jsonResponse({ error: 'Valid phone number required' }, 400);
  }
  if (!name || !name.trim()) {
    return jsonResponse({ error: 'Name is required' }, 400);
  }

  const users = await getCollection('users');
  let user = await users.findOne({ phone });

  if (user) {
    if (user.isAdmin === true) {
      return jsonResponse({ error: 'User is already an admin' }, 409);
    }
    // Update existing user to admin + fill any provided profile fields
    const updates = { isAdmin: true, updatedAt: new Date().toISOString() };
    if (name) updates.name = name.trim();
    if (storeName) updates.storeName = storeName;
    if (address) updates.address = address;
    await users.updateOne({ id: user.id }, { $set: updates });
  } else {
    // Create new user with admin flag
    user = {
      id: uuidv4(),
      phone,
      name: name.trim(),
      storeName: storeName || null,
      address: address || null,
      isAdmin: true,
      createdAt: new Date().toISOString()
    };
    await users.insertOne(user);
  }

  const updated = await users.findOne({ phone });
  return jsonResponse({ success: true, user: updated }, 201);
}

async function handleMakeAdmin(req, userId) {
  const { isAdmin } = await req.json();
  const users = await getCollection('users');

  const user = await users.findOne({ id: userId });
  if (!user) {
    return jsonResponse({ error: 'User not found' }, 404);
  }

  if (isAdmin && user.isAdmin === true) {
    return jsonResponse({ error: 'User is already an admin' }, 409);
  }

  await users.updateOne(
    { id: userId },
    { $set: { isAdmin: isAdmin === true, updatedAt: new Date().toISOString() } }
  );

  const updated = await users.findOne({ id: userId });
  return jsonResponse({ success: true, user: updated });
}

// ============ CATEGORY HANDLERS ============
async function handleGetCategories(all = false) {
  const categories = await getCollection('categories');
  const filter = all ? {} : { isActive: true };
  const result = await categories.find(filter).toArray();
  return jsonResponse(result);
}

async function handleCreateCategory(req) {
  const data = await req.json();
  if (!data.code || !data.code.trim()) {
    return jsonResponse({ error: 'Code is required' }, 400);
  }
  const categories = await getCollection('categories');
  const existing = await categories.findOne({ code: data.code.trim().toUpperCase() });
  if (existing) {
    return jsonResponse({ error: `Code "${data.code}" is already in use` }, 409);
  }

  const category = {
    id: uuidv4(),
    ...data,
    code: data.code.trim().toUpperCase(),
    isActive: true,
    createdAt: new Date().toISOString()
  };

  await categories.insertOne(category);
  return jsonResponse(category, 201);
}

async function handleUpdateCategory(req, categoryId) {
  const data = await req.json();
  const categories = await getCollection('categories');

  if (data.code !== undefined) {
    if (!data.code || !data.code.trim()) {
      return jsonResponse({ error: 'Code is required' }, 400);
    }
    data.code = data.code.trim().toUpperCase();
    const dup = await categories.findOne({ code: data.code });
    if (dup && dup.id !== categoryId) {
      return jsonResponse({ error: `Code "${data.code}" is already in use` }, 409);
    }
  }

  await categories.updateOne(
    { id: categoryId },
    { $set: { ...data, updatedAt: new Date().toISOString() } }
  );

  // Cascade isActive changes to all subcategories and their products
  if (data.isActive !== undefined) {
    const subcategories = await getCollection('subcategories');
    const products = await getCollection('products');
    const now = new Date().toISOString();
    const subs = await subcategories.find({ categoryId }).toArray();
    for (const sub of subs) {
      await subcategories.updateOne({ id: sub.id }, { $set: { isActive: data.isActive, updatedAt: now } });
      const prods = await products.find({ subcategoryId: sub.id }).toArray();
      for (const prod of prods) {
        await products.updateOne({ id: prod.id }, { $set: { isActive: data.isActive, updatedAt: now } });
      }
    }
  }

  const category = await categories.findOne({ id: categoryId });
  return jsonResponse(category);
}

async function handleDeleteCategory(categoryId) {
  const categories = await getCollection('categories');
  const subcategories = await getCollection('subcategories');
  const products = await getCollection('products');

  // Cascade: hard-delete all products under each subcategory, then subcategories, then category
  const subs = await subcategories.find({ categoryId }).toArray();
  for (const sub of subs) {
    await products.deleteMany({ subcategoryId: sub.id });
  }
  await subcategories.deleteMany({ categoryId });
  await categories.deleteMany({ id: categoryId });
  return jsonResponse({ success: true });
}

// ============ SUBCATEGORY HANDLERS ============
async function handleGetSubcategories(categoryId, all = false) {
  const subcategories = await getCollection('subcategories');
  const filter = categoryId
    ? (all ? { categoryId } : { categoryId, isActive: true })
    : (all ? {} : { isActive: true });
  const result = await subcategories.find(filter).toArray();
  return jsonResponse(result);
}

async function handleCreateSubcategory(req) {
  const data = await req.json();

  if (!data.code || !data.code.trim()) {
    return jsonResponse({ error: 'Code is required' }, 400);
  }
  if (!data.categoryId) {
    return jsonResponse({ error: 'categoryId is required' }, 400);
  }

  // Validate parent category exists
  const categories = await getCollection('categories');
  const category = await categories.findOne({ id: data.categoryId, isActive: true });
  if (!category) {
    return jsonResponse({ error: 'Category not found or inactive' }, 400);
  }

  const subcategories = await getCollection('subcategories');
  const existing = await subcategories.findOne({ code: data.code.trim().toUpperCase() });
  if (existing) {
    return jsonResponse({ error: `Code "${data.code}" is already in use` }, 409);
  }

  const subcategory = {
    id: uuidv4(),
    ...data,
    code: data.code.trim().toUpperCase(),
    categoryName: category.name,
    isActive: true,
    createdAt: new Date().toISOString()
  };

  await subcategories.insertOne(subcategory);
  return jsonResponse(subcategory, 201);
}

async function handleUpdateSubcategory(req, subcategoryId) {
  const data = await req.json();
  const subcategories = await getCollection('subcategories');

  if (data.code !== undefined) {
    if (!data.code || !data.code.trim()) {
      return jsonResponse({ error: 'Code is required' }, 400);
    }
    data.code = data.code.trim().toUpperCase();
    const dup = await subcategories.findOne({ code: data.code });
    if (dup && dup.id !== subcategoryId) {
      return jsonResponse({ error: `Code "${data.code}" is already in use` }, 409);
    }
  }

  await subcategories.updateOne(
    { id: subcategoryId },
    { $set: { ...data, updatedAt: new Date().toISOString() } }
  );

  // Cascade isActive changes to all products under this subcategory
  if (data.isActive !== undefined) {
    const products = await getCollection('products');
    const now = new Date().toISOString();
    const prods = await products.find({ subcategoryId }).toArray();
    for (const prod of prods) {
      await products.updateOne({ id: prod.id }, { $set: { isActive: data.isActive, updatedAt: now } });
    }
  }

  const subcategory = await subcategories.findOne({ id: subcategoryId });
  return jsonResponse(subcategory);
}

async function handleDeleteSubcategory(subcategoryId) {
  const subcategories = await getCollection('subcategories');
  const products = await getCollection('products');

  // Cascade: hard-delete all products under this subcategory, then delete subcategory
  await products.deleteMany({ subcategoryId });
  await subcategories.deleteMany({ id: subcategoryId });
  return jsonResponse({ success: true });
}

// ============ PRODUCT HANDLERS ============
async function handleGetProducts(subcategoryId, all = false) {
  const products = await getCollection('products');
  const filter = subcategoryId
    ? (all ? { subcategoryId } : { subcategoryId, isActive: true })
    : (all ? {} : { isActive: true });
  const result = await products.find(filter).toArray();
  return jsonResponse(result);
}

async function handleGetProduct(productId) {
  const products = await getCollection('products');
  const product = await products.findOne({ id: productId });
  if (!product) {
    return jsonResponse({ error: 'Product not found' }, 404);
  }
  return jsonResponse(product);
}

async function handleCreateProduct(req) {
  const data = await req.json();

  if (!data.code || !data.code.trim()) {
    return jsonResponse({ error: 'Code is required' }, 400);
  }
  if (!data.subcategoryId) {
    return jsonResponse({ error: 'subcategoryId is required' }, 400);
  }

  // Validate parent subcategory exists
  const subcategories = await getCollection('subcategories');
  const subcategory = await subcategories.findOne({ id: data.subcategoryId, isActive: true });
  if (!subcategory) {
    return jsonResponse({ error: 'Subcategory not found or inactive' }, 400);
  }

  const products = await getCollection('products');
  const existing = await products.findOne({ code: data.code.trim().toUpperCase() });
  if (existing) {
    return jsonResponse({ error: `Code "${data.code}" is already in use` }, 409);
  }

  // New multi-dimensional variant schema: each variant has a combination object
  const variants = (data.variants || []).map(v => ({
    ...v,
    id: v.id || uuidv4(),
    isActive: v.isActive !== false,
  }));

  const product = {
    id: uuidv4(),
    ...data,
    code: data.code.trim().toUpperCase(),
    subcategoryName: subcategory.name,
    attributes: data.attributes || [],
    variants,
    isActive: true,
    createdAt: new Date().toISOString()
  };

  await products.insertOne(product);
  return jsonResponse(product, 201);
}

async function handleUpdateProduct(req, productId) {
  const data = await req.json();
  const products = await getCollection('products');

  if (data.code !== undefined) {
    if (!data.code || !data.code.trim()) {
      return jsonResponse({ error: 'Code is required' }, 400);
    }
    data.code = data.code.trim().toUpperCase();
    const dup = await products.findOne({ code: data.code });
    if (dup && dup.id !== productId) {
      return jsonResponse({ error: `Code "${data.code}" is already in use` }, 409);
    }
  }

  // Preserve existing variant IDs when updating
  if (data.variants) {
    const existing = await products.findOne({ id: productId });
    data.variants = data.variants.map(v => {
      if (!v.id) {
        // Try to match by combination key to preserve id
        const match = existing?.variants?.find(ev =>
          ev.combination && v.combination &&
          JSON.stringify(ev.combination) === JSON.stringify(v.combination)
        );
        return { ...v, id: match?.id || uuidv4(), isActive: v.isActive !== false };
      }
      return { ...v, isActive: v.isActive !== false };
    });
  }

  await products.updateOne(
    { id: productId },
    { $set: { ...data, updatedAt: new Date().toISOString() } }
  );

  const product = await products.findOne({ id: productId });
  return jsonResponse(product);
}

async function handleDeleteProduct(productId) {
  const products = await getCollection('products');
  await products.deleteMany({ id: productId });
  return jsonResponse({ success: true });
}

// ============ CART HANDLERS ============
async function handleGetCart(userId) {
  const carts = await getCollection('carts');
  let cart = await carts.findOne({ userId });
  
  if (!cart) {
    cart = { userId, items: [], updatedAt: new Date().toISOString() };
  }
  
  return jsonResponse(cart);
}

async function handleUpdateCart(req) {
  const { userId, items } = await req.json();
  const carts = await getCollection('carts');
  
  await carts.updateOne(
    { userId },
    { $set: { items, updatedAt: new Date().toISOString() } },
    { upsert: true }
  );
  
  const cart = await carts.findOne({ userId });
  return jsonResponse(cart);
}

async function handleClearCart(userId) {
  const carts = await getCollection('carts');
  await carts.updateOne(
    { userId },
    { $set: { items: [], updatedAt: new Date().toISOString() } }
  );
  return jsonResponse({ success: true });
}

// ============ ORDER HANDLERS ============
async function handleGetOrders(userId, isAdmin) {
  const orders = await getCollection('orders');
  let result;
  if (isAdmin) {
    // Admin: no where clause → single-field sort works without composite index
    result = await orders.find({}).sort({ createdAt: -1 }).toArray();
  } else {
    // User: where(userId) + orderBy would need a composite index; sort client-side instead
    result = await orders.find({ userId }).toArray();
    result.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }
  return jsonResponse(result);
}

async function handleGetOrder(orderId) {
  const orders = await getCollection('orders');
  const order = await orders.findOne({ id: orderId });
  if (!order) {
    return jsonResponse({ error: 'Order not found' }, 404);
  }
  return jsonResponse(order);
}

async function handleCreateOrder(req) {
  const data = await req.json();

  // Get store configuration for pricing calculation
  const configurations = await getCollection('configurations');
  const storeConfig = await configurations.findOne({ name: 'store-config' }) || DEFAULT_CONFIG;

  // Calculate complete pricing breakdown (wrapped to prevent 500 on bad data)
  let pricingBreakdown;
  try {
    pricingBreakdown = calculateOrderPricing(
      data.items || [],
      storeConfig,
      {
        shippingZone: data.shippingZone || storeConfig.shipping?.defaultZone,
        couponCode: data.couponCode
      }
    );
  } catch (pricingErr) {
    console.error('[handleCreateOrder] Pricing calculation failed:', pricingErr);
    // Fallback: use raw total from client
    const rawTotal = (data.items || []).reduce((s, i) => s + ((i.price || 0) * (i.quantity || 1)), 0);
    pricingBreakdown = { items: (data.items || []).length, subtotal: rawTotal, discountedSubtotal: rawTotal, discount: { applied: false, amount: 0, label: 'Discount', type: null, value: 0 }, shipping: { fee: 0, zone: data.shippingZone || 'Standard', freeShippingApplied: false, discount: { applied: false, amount: 0, label: 'Shipping Discount', type: null, value: 0 }, finalFee: 0 }, tax: { applied: false, type: null, rate: 0, amount: 0, label: 'Tax' }, total: rawTotal, savings: { productDiscount: 0, shippingDiscount: 0, total: 0 }, itemDetails: [] };
  }

  const orders = await getCollection('orders');
  const carts = await getCollection('carts');

  const order = {
    id: uuidv4(),
    userId: data.userId,
    orderNumber: `ORD-${Date.now()}`,

    // Customer details
    customerName: data.customerName || data.name || '',
    customerPhone: data.customerPhone || data.phone || '',
    storeName: data.storeName || '',
    deliveryAddress: data.deliveryAddress || data.address || '',

    // Fulfillment details
    transportMode: data.transportMode || 'standard',
    shippingZone: data.shippingZone || storeConfig.shipping?.defaultZone || 'Regional',

    // Order items
    items: data.items,

    // Complete pricing breakdown (discounts, shipping, tax all captured at order time)
    pricing: pricingBreakdown,

    // Legacy field for backward compatibility
    totalAmount: pricingBreakdown.total,

    // Order status
    status: 'pending',
    paymentStatus: 'pending',

    // Timestamps
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),

    notes: data.notes || '',
    couponCode: data.couponCode || null,
  };

  await orders.insertOne(order);

  // Write initial history entry
  const historyCol = await getCollection('order_status_history');
  await historyCol.insertOne({
    id: uuidv4(),
    orderId: order.id,
    fromStatus: null,
    toStatus: 'pending',
    fromPaymentStatus: null,
    toPaymentStatus: 'pending',
    updatedBy: { userId: data.userId, name: null, phone: null },
    note: 'Order placed',
    updatedAt: order.createdAt,
  });

  // Clear cart after order
  if (data.userId) {
    await carts.updateOne(
      { userId: data.userId },
      { $set: { items: [], updatedAt: new Date().toISOString() } }
    );
  }

  console.log('[handleCreateOrder] Order created:', order.orderNumber, 'Total:', pricingBreakdown.total);

  return jsonResponse(order, 201);
}

async function handleUpdateOrderStatus(req, orderId) {
  const { status, paymentStatus } = await req.json();
  const orders = await getCollection('orders');

  const currentOrder = await orders.findOne({ id: orderId });
  if (!currentOrder) return jsonResponse({ error: 'Order not found' }, 404);

  const token = await extractToken(req);

  const updateData = { updatedAt: new Date().toISOString() };
  if (status) updateData.status = status;
  if (paymentStatus) updateData.paymentStatus = paymentStatus;

  await orders.updateOne({ id: orderId }, { $set: updateData });

  // Only write history if something actually changed
  const statusChanged = status && status !== currentOrder.status;
  const paymentChanged = paymentStatus && paymentStatus !== currentOrder.paymentStatus;
  if (statusChanged || paymentChanged) {
    const historyCol = await getCollection('order_status_history');
    await historyCol.insertOne({
      id: uuidv4(),
      orderId,
      fromStatus: currentOrder.status,
      toStatus: status || currentOrder.status,
      fromPaymentStatus: currentOrder.paymentStatus || null,
      toPaymentStatus: paymentStatus || currentOrder.paymentStatus || null,
      updatedBy: {
        userId: token?.userId || null,
        name: token?.name || null,
        phone: token?.phone || null,
      },
      updatedAt: new Date().toISOString(),
    });
  }

  const order = await orders.findOne({ id: orderId });
  return jsonResponse(order);
}

async function handleGetOrderHistory(orderId) {
  const historyCol = await getCollection('order_status_history');
  const records = await historyCol.find({ orderId }).toArray();
  records.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  return jsonResponse(records);
}

async function handleDeleteOrder(orderId) {
  const orders = await getCollection('orders');
  const order = await orders.findOne({ id: orderId });
  if (!order) return jsonResponse({ error: 'Order not found' }, 404);

  // Delete all status history records for this order first
  const historyCol = await getCollection('order_status_history');
  await historyCol.deleteMany({ orderId });

  // Delete the order
  await orders.deleteMany({ id: orderId });

  return jsonResponse({ success: true });
}

// ============ EXCEL EXPORT HANDLER (3-sheet workbook) ============
// Sheet 1 "Categories":    Code | Name | Description | Image | isActive
// Sheet 2 "Subcategories": Code | Name | CategoryCode | Description | Image | isActive
// Sheet 3 "Products":      CategoryCode | SubcategoryCode | ProductCode | ProductName | ProductDescription | ProductImage | [AttrCols...] | Price | SKU | VariantImage | VariantDescription | isActive
async function handleExport() {
  const catCol = await getCollection('categories');
  const subCol = await getCollection('subcategories');
  const prodCol = await getCollection('products');

  const allCats = await catCol.find({}).toArray();
  const allSubs = await subCol.find({}).toArray();
  const allProds = await prodCol.find({}).toArray();

  const catById = new Map(allCats.map(c => [c.id, c]));
  const subById = new Map(allSubs.map(s => [s.id, s]));

  // ── Sheet 1: Categories ───────────────────────────────────────────────────
  const catRows = allCats.map(c => ({
    Code: c.code || '',
    Name: c.name || '',
    Description: c.description || '',
    Image: c.image || '',
    isActive: c.isActive !== false,
  }));

  // ── Sheet 2: Subcategories ────────────────────────────────────────────────
  const subRows = allSubs.map(s => {
    const cat = catById.get(s.categoryId) || {};
    return {
      Code: s.code || '',
      Name: s.name || '',
      CategoryCode: cat.code || '',
      Description: s.description || '',
      Image: s.image || '',
      isActive: s.isActive !== false,
    };
  });

  // ── Sheet 3: Products ─────────────────────────────────────────────────────
  const allAttrNames = new Set();
  for (const p of allProds) {
    for (const attr of (p.attributes || [])) {
      if (attr.name) allAttrNames.add(attr.name);
    }
  }
  const attrCols = [...allAttrNames];

  const prodRows = [];
  for (const p of allProds) {
    const sub = subById.get(p.subcategoryId) || {};
    const cat = catById.get(sub.categoryId) || {};
    const variants = p.variants || [];
    const base = {
      CategoryCode: cat.code || '',
      SubcategoryCode: sub.code || '',
      ProductCode: p.code || '',
      ProductName: p.name || '',
      ProductDescription: p.description || '',
      ProductImage: p.image || '',
    };
    if (variants.length === 0) {
      const row = { ...base };
      for (const col of attrCols) row[col] = '';
      row.Price = ''; row.SKU = ''; row.Bundle = ''; row.VariantImage = ''; row.VariantDescription = ''; row.isActive = p.isActive !== false;
      prodRows.push(row);
    } else {
      for (const v of variants) {
        const row = { ...base };
        for (const col of attrCols) row[col] = v.combination?.[col] ?? '';
        row.Price = v.price ?? ''; row.SKU = v.sku || ''; row.Bundle = Array.isArray(v.bundle) && v.bundle.length > 0 ? v.bundle.join(',') : ''; row.VariantImage = v.image || ''; row.VariantDescription = v.description || ''; row.isActive = v.isActive !== false;
        prodRows.push(row);
      }
    }
  }

  const toSheet = (rows) => XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{}]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, toSheet(catRows), 'Categories');
  XLSX.utils.book_append_sheet(workbook, toSheet(subRows), 'Subcategories');
  XLSX.utils.book_append_sheet(workbook, toSheet(prodRows), 'Products');
  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="catalog_export.xlsx"',
    },
  });
}

// ============ EXCEL IMPORT HANDLER (3-sheet workbook) ============
// Expected sheets: "Categories", "Subcategories", "Products"
// All validation runs in PASS 1 — if ANY error exists the entire import is aborted.
// PASS 2 upserts in order: categories → subcategories → products.
//
// Categories sheet columns:   Code* | Name* | Description | Image | isActive
// Subcategories sheet columns: Code* | Name* | CategoryCode* | Description | Image | isActive
//   → CategoryCode must match a code in Categories sheet OR already exist in DB
//   → If not found → error (no auto-create for subcategories)
// Products sheet columns:     CategoryCode* | SubcategoryCode* | ProductCode* | ProductName* | ProductDescription | ProductImage | [AttrCols] | Price | SKU | VariantImage | VariantDescription | isActive
//   → SubcategoryCode must match a code in Subcategories sheet OR already exist in DB
//   → SubcategoryCode must belong to the CategoryCode
//   → Dynamic columns (anything not in fixed set) = attribute name
async function handleImport(req) {
  let formData;
  try { formData = await req.formData(); }
  catch { return jsonResponse({ error: 'Failed to parse form data' }, 400); }

  const file = formData.get('file');
  if (!file || typeof file.arrayBuffer !== 'function') {
    return jsonResponse({ error: 'No Excel file provided' }, 400);
  }

  let workbook;
  try {
    const buffer = await file.arrayBuffer();
    workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
    if (!workbook.SheetNames.length) return jsonResponse({ error: 'Excel file has no sheets' }, 400);
  } catch (e) {
    return jsonResponse({ error: `Failed to parse file: ${e.message}` }, 400);
  }

  // Helper: parse a named sheet into normalized rows (case-trim cols, strip trailing *)
  const parseSheet = (name) => {
    const found = workbook.SheetNames.find(n => n.trim().toLowerCase() === name.toLowerCase());
    if (!found) return null;
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[found], { defval: '' });
    return rows.map(row => {
      const n = {};
      for (const [k, v] of Object.entries(row)) n[k.replace(/\s*\*\s*$/, '').trim()] = v;
      return n;
    });
  };

  // Case-insensitive column getter
  const getCol = (row, name) => {
    const key = Object.keys(row).find(k => k.toLowerCase() === name.toLowerCase());
    return key !== undefined ? String(row[key] ?? '').trim() : '';
  };

  const parseIsActive = (val) => {
    const s = String(val ?? '').trim().toLowerCase();
    if (!s) return true;
    return !['false', 'no', '0'].includes(s);
  };

  const catRows = parseSheet('Categories');
  const subRows = parseSheet('Subcategories');
  const prodRows = parseSheet('Products');

  if (!catRows && !subRows && !prodRows) {
    return jsonResponse({ error: 'File must contain sheets named "Categories", "Subcategories", and "Products". Download the template first.' }, 400);
  }

  const errors = [];

  // ── PASS 1a: Validate Categories ─────────────────────────────────────────
  const catCodesInFile = new Map(); // code.toUpperCase() → row index (for dup check)
  for (let i = 0; i < (catRows || []).length; i++) {
    const row = catRows[i];
    const rowNum = i + 2;
    const code = getCol(row, 'code').toUpperCase();
    const name = getCol(row, 'name');
    if (!code) errors.push({ sheet: 'Categories', row: rowNum, column: 'Code', message: 'Code is required' });
    else if (catCodesInFile.has(code)) errors.push({ sheet: 'Categories', row: rowNum, column: 'Code', message: `Duplicate code "${code}" (first seen at row ${catCodesInFile.get(code) + 2})` });
    else catCodesInFile.set(code, i);
    if (!name) errors.push({ sheet: 'Categories', row: rowNum, column: 'Name', message: 'Name is required' });
  }

  // ── PASS 1b: Validate Subcategories ──────────────────────────────────────
  const subCodesInFile = new Map();
  for (let i = 0; i < (subRows || []).length; i++) {
    const row = subRows[i];
    const rowNum = i + 2;
    const code = getCol(row, 'code').toUpperCase();
    const name = getCol(row, 'name');
    const catCode = getCol(row, 'categorycode').toUpperCase();
    if (!code) errors.push({ sheet: 'Subcategories', row: rowNum, column: 'Code', message: 'Code is required' });
    else if (subCodesInFile.has(code)) errors.push({ sheet: 'Subcategories', row: rowNum, column: 'Code', message: `Duplicate code "${code}" (first seen at row ${subCodesInFile.get(code) + 2})` });
    else subCodesInFile.set(code, i);
    if (!name) errors.push({ sheet: 'Subcategories', row: rowNum, column: 'Name', message: 'Name is required' });
    if (!catCode) errors.push({ sheet: 'Subcategories', row: rowNum, column: 'CategoryCode', message: 'CategoryCode is required' });
    // CategoryCode validity checked in pass 2 (needs DB lookup too)
  }

  // ── PASS 1c: Validate Products ────────────────────────────────────────────
  const FIXED_PROD_COLS = new Set(['categorycode', 'subcategorycode', 'productcode', 'productname', 'productdescription', 'productimage', 'price', 'sku', 'bundle', 'variantimage', 'variantdescription', 'isactive']);
  const prodColNames = (prodRows || []).length > 0 ? Object.keys(prodRows[0]) : [];
  const attrColNames = prodColNames.filter(c => !FIXED_PROD_COLS.has(c.toLowerCase()));

  for (let i = 0; i < (prodRows || []).length; i++) {
    const row = prodRows[i];
    const rowNum = i + 2;
    const catCode = getCol(row, 'categorycode');
    const subCode = getCol(row, 'subcategorycode');
    const productCode = getCol(row, 'productcode');
    const productName = getCol(row, 'productname');
    const priceRaw = getCol(row, 'price');
    if (!catCode) errors.push({ sheet: 'Products', row: rowNum, column: 'CategoryCode', message: 'CategoryCode is required' });
    if (!subCode) errors.push({ sheet: 'Products', row: rowNum, column: 'SubcategoryCode', message: 'SubcategoryCode is required' });
    if (!productCode) errors.push({ sheet: 'Products', row: rowNum, column: 'ProductCode', message: 'ProductCode is required' });
    if (!productName) errors.push({ sheet: 'Products', row: rowNum, column: 'ProductName', message: 'ProductName is required' });
    if (priceRaw !== '') {
      const p = parseFloat(priceRaw);
      if (isNaN(p) || p < 0) errors.push({ sheet: 'Products', row: rowNum, column: 'Price', message: 'Price must be a valid non-negative number' });
    }
    const bundleRaw = getCol(row, 'bundle');
    if (bundleRaw !== '') {
      const parts = bundleRaw.split(',').map(s => s.trim()).filter(Boolean);
      const hasInvalid = parts.some(s => isNaN(parseInt(s, 10)) || parseInt(s, 10) <= 0);
      if (parts.length === 0 || hasInvalid) errors.push({ sheet: 'Products', row: rowNum, column: 'Bundle', message: 'Bundle must be comma-separated positive integers, e.g. 2,4,6' });
    }
  }

  // Abort immediately if any structural errors exist
  if (errors.length > 0) {
    const total = (catRows?.length || 0) + (subRows?.length || 0) + (prodRows?.length || 0);
    return jsonResponse({ success: false, created: 0, updated: 0, failed: errors.length, total, errors }, 422);
  }

  // ── PASS 2: Load DB state ─────────────────────────────────────────────────
  const now = new Date().toISOString();
  const catCol = await getCollection('categories');
  const subCol = await getCollection('subcategories');
  const prodCol = await getCollection('products');

  const allExistingCats = await catCol.find({}).toArray();
  const catByCode = new Map(allExistingCats.filter(c => c.code).map(c => [c.code.toUpperCase(), c]));

  const allExistingSubs = await subCol.find({}).toArray();
  const subByCode = new Map(allExistingSubs.filter(s => s.code).map(s => [s.code.toUpperCase(), s]));

  const allExistingProds = await prodCol.find({}).toArray();
  const prodByCode = new Map(allExistingProds.filter(p => p.code).map(p => [p.code.toUpperCase(), p]));

  // ── PASS 2a: Validate sub CategoryCodes & prod SubcategoryCodes against DB+file ──
  const pass2Errors = [];

  for (let i = 0; i < (subRows || []).length; i++) {
    const catCode = getCol(subRows[i], 'categorycode').toUpperCase();
    if (!catCode) continue;
    const inFile = catCodesInFile.has(catCode);
    const inDB = catByCode.has(catCode);
    if (!inFile && !inDB) {
      pass2Errors.push({ sheet: 'Subcategories', row: i + 2, column: 'CategoryCode', message: `Category with code "${catCode}" not found in the Categories sheet or database` });
    }
  }

  // Build a merged subByCode map (file codes + DB) for product validation
  const allSubCodes = new Map(subByCode); // will be augmented during upsert
  for (const row of (subRows || [])) {
    const code = getCol(row, 'code').toUpperCase();
    if (code && !allSubCodes.has(code)) allSubCodes.set(code, { _pending: true });
  }

  for (let i = 0; i < (prodRows || []).length; i++) {
    const row = prodRows[i];
    const catCode = getCol(row, 'categorycode').toUpperCase();
    const subCode = getCol(row, 'subcategorycode').toUpperCase();
    if (!subCode || !catCode) continue;

    // SubcategoryCode must resolve
    const subInFile = subCodesInFile.has(subCode);
    const subInDB = subByCode.has(subCode);
    if (!subInFile && !subInDB) {
      pass2Errors.push({ sheet: 'Products', row: i + 2, column: 'SubcategoryCode', message: `Subcategory with code "${subCode}" not found in the Subcategories sheet or database` });
      continue;
    }

    // If it's in DB, validate it belongs to the given CategoryCode
    if (subInDB && !subInFile) {
      const sub = subByCode.get(subCode);
      const cat = catByCode.get(catCode) || allExistingCats.find(c => c.code?.toUpperCase() === catCode);
      if (cat && sub.categoryId !== cat.id) {
        pass2Errors.push({ sheet: 'Products', row: i + 2, column: 'SubcategoryCode', message: `Subcategory "${subCode}" does not belong to category "${catCode}"` });
      }
    }
  }

  if (pass2Errors.length > 0) {
    const total = (catRows?.length || 0) + (subRows?.length || 0) + (prodRows?.length || 0);
    return jsonResponse({ success: false, created: 0, updated: 0, failed: pass2Errors.length, total, errors: pass2Errors }, 422);
  }

  // ── PASS 3: Upsert categories ─────────────────────────────────────────────
  let created = 0, updated = 0;

  for (const row of (catRows || [])) {
    const code = getCol(row, 'code').toUpperCase();
    const name = getCol(row, 'name');
    if (!code || !name) continue;
    const description = getCol(row, 'description');
    const image = getCol(row, 'image') || null;
    const isActive = parseIsActive(getCol(row, 'isactive'));
    const existing = catByCode.get(code);
    if (existing) {
      await catCol.updateOne({ id: existing.id }, { $set: { name, description, image, isActive, updatedAt: now } });
      catByCode.set(code, { ...existing, name, description, image, isActive });
      updated++;
    } else {
      const newCat = { id: uuidv4(), code, name, description, image, isActive, createdAt: now };
      await catCol.insertOne(newCat);
      catByCode.set(code, newCat);
      created++;
    }
  }

  // ── PASS 4: Upsert subcategories ──────────────────────────────────────────
  for (const row of (subRows || [])) {
    const code = getCol(row, 'code').toUpperCase();
    const name = getCol(row, 'name');
    const catCode = getCol(row, 'categorycode').toUpperCase();
    if (!code || !name || !catCode) continue;
    const description = getCol(row, 'description');
    const image = getCol(row, 'image') || null;
    const isActive = parseIsActive(getCol(row, 'isactive'));
    const cat = catByCode.get(catCode);
    if (!cat) continue; // already caught in validation
    const existing = subByCode.get(code);
    if (existing) {
      await subCol.updateOne({ id: existing.id }, { $set: { name, description, image, isActive, categoryId: cat.id, categoryName: cat.name, updatedAt: now } });
      subByCode.set(code, { ...existing, name, description, image, isActive, categoryId: cat.id, categoryName: cat.name });
      updated++;
    } else {
      const newSub = { id: uuidv4(), code, name, description, image, categoryId: cat.id, categoryName: cat.name, isActive, createdAt: now };
      await subCol.insertOne(newSub);
      subByCode.set(code, newSub);
      created++;
    }
  }

  // ── PASS 5: Upsert products ───────────────────────────────────────────────
  // Group product rows by ProductCode
  const productGroups = new Map();
  for (const row of (prodRows || [])) {
    const productCode = getCol(row, 'productcode').toUpperCase();
    const subCode = getCol(row, 'subcategorycode').toUpperCase();
    const productName = getCol(row, 'productname');
    const productDescription = getCol(row, 'productdescription') || '';
    const productImage = getCol(row, 'productimage') || null;
    const priceRaw = getCol(row, 'price');
    const price = priceRaw !== '' ? parseFloat(priceRaw) : null;
    const sku = getCol(row, 'sku') || null;
    const variantImage = getCol(row, 'variantimage') || null;
    const variantDescription = getCol(row, 'variantdescription') || '';
    const bundleRaw = getCol(row, 'bundle');
    const bundle = bundleRaw ? bundleRaw.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n) && n > 0) : null;
    const isActive = parseIsActive(getCol(row, 'isactive'));
    if (!productCode) continue;
    if (!productGroups.has(productCode)) {
      productGroups.set(productCode, { subCode, productName, productDescription, productImage, isActive, variants: [] });
    }
    const group = productGroups.get(productCode);
    if (productImage) group.productImage = productImage;
    if (productDescription) group.productDescription = productDescription;
    if (price !== null) {
      const combination = {};
      for (const attrCol of attrColNames) {
        const val = String(row[attrCol] ?? '').trim();
        if (val) combination[attrCol] = val;
      }
      group.variants.push({ combination, price, sku, bundle, image: variantImage, description: variantDescription, isActive });
    }
  }

  for (const [productCode, group] of productGroups.entries()) {
    const sub = subByCode.get(group.subCode);
    if (!sub) continue; // validated above

    const attrMap = new Map();
    for (const v of group.variants) {
      for (const [k, val] of Object.entries(v.combination)) {
        if (!attrMap.has(k)) attrMap.set(k, new Set());
        attrMap.get(k).add(val);
      }
    }
    const attributes = [...attrMap.entries()].map(([name, valSet]) => ({ name, values: [...valSet] }));

    const existingProd = prodByCode.get(productCode);
    if (existingProd) {
      const mergedVariants = group.variants.map(v => {
        const match = existingProd.variants?.find(ev => ev.combination && JSON.stringify(ev.combination) === JSON.stringify(v.combination));
        return { ...v, id: match?.id || uuidv4() };
      });
      await prodCol.updateOne(
        { id: existingProd.id },
        { $set: { name: group.productName, description: group.productDescription || '', image: group.productImage, attributes, variants: mergedVariants, subcategoryId: sub.id, subcategoryName: sub.name, isActive: group.isActive, updatedAt: now } }
      );
      updated++;
    } else {
      await prodCol.insertOne({
        id: uuidv4(), code: productCode, name: group.productName, description: group.productDescription || '',
        image: group.productImage, subcategoryId: sub.id, subcategoryName: sub.name, attributes,
        variants: group.variants.map(v => ({ ...v, id: uuidv4() })),
        isActive: group.isActive, createdAt: now,
      });
      created++;
    }
  }

  return jsonResponse({
    success: true, created, updated, failed: 0,
    total: (catRows?.length || 0) + (subRows?.length || 0) + productGroups.size,
    errors: [],
    details: { categories: catRows?.length || 0, subcategories: subRows?.length || 0, products: productGroups.size },
  });
}


// ============ SEED DATA HANDLER ============
async function handleSeedData(force = false) {
  const categories = await getCollection('categories');
  const subcategories = await getCollection('subcategories');
  const products = await getCollection('products');

  // Check if already seeded
  const existingCategories = await categories.countDocuments();
  if (existingCategories > 0 && !force) {
    return jsonResponse({ message: 'Database already seeded. Use ?force=true to re-seed.' });
  }

  // Clear existing data if force re-seed
  if (force && existingCategories > 0) {
    await categories.deleteMany({});
    await subcategories.deleteMany({});
    await products.deleteMany({});
  }

  // Reset seed counters so codes start from 001
  resetSeedCounters();

  // Insert categories
  await categories.insertMany(seedCategories);

  // Insert subcategories and products for each category
  for (const category of seedCategories) {
    const subcats = generateSubcategories(category.id, category.name);
    if (subcats.length > 0) {
      await subcategories.insertMany(subcats);

      for (const subcat of subcats) {
        const prods = generateProducts(subcat.id, subcat.name);
        if (prods.length > 0) {
          await products.insertMany(prods);
        }
      }
    }
  }

  return jsonResponse({ success: true, message: 'Database seeded successfully' });
}

// ============ CONFIGURATION HANDLERS ============
async function handleGetConfiguration(name) {
  const configurations = await getCollection('configurations');

  // Special handling for store-config - return default if not found
  if (name === 'store-config') {
    const doc = await configurations.findOne({ name });
    return jsonResponse(doc || DEFAULT_CONFIG);
  }

  const doc = await configurations.findOne({ name });
  return jsonResponse(doc || {});
}

async function handleUpdateConfiguration(name, req) {
  const data = await req.json();

  // Different validation for different config types
  if (name === 'store-config') {
    // Validate store configuration
    // (Add specific validations as needed)
    data.id = 'store-config';
    data.name = 'store-config';
    data.updatedAt = new Date().toISOString();
  } else {
    // Banner configuration validation
    if (data.imageUrl !== undefined && data.imageUrl !== '' && !data.imageUrl.startsWith('https://')) {
      return jsonResponse({ error: 'Image URL must be an HTTPS URL' }, 400);
    }
    if (data.heading !== undefined && data.heading.length > 100) {
      return jsonResponse({ error: 'Heading must be 100 characters or less' }, 400);
    }
    if (data.subMessage !== undefined && data.subMessage.length > 200) {
      return jsonResponse({ error: 'Sub-message must be 200 characters or less' }, 400);
    }
  }

  const configurations = await getCollection('configurations');
  await configurations.updateOne(
    { name },
    { $set: { ...data, name, id: name, updatedAt: new Date().toISOString() } },
    { upsert: true }
  );

  const updated = await configurations.findOne({ name });
  return jsonResponse(updated);
}

// ============ SEARCH HANDLER ============
async function handleSearch(q) {
  if (!q || q.trim().length < 2) {
    return jsonResponse({ categories: [], subcategories: [], products: [] });
  }
  const query = q.trim().toLowerCase();

  const catCol = await getCollection('categories');
  const subCol = await getCollection('subcategories');
  const prodCol = await getCollection('products');

  const [cats, subs, prods] = await Promise.all([
    catCol.find({ isActive: true }).toArray(),
    subCol.find({ isActive: true }).toArray(),
    prodCol.find({ isActive: true }).toArray(),
  ]);

  const matchCats = cats.filter(c =>
    c.name?.toLowerCase().includes(query) ||
    c.description?.toLowerCase().includes(query)
  );

  const matchSubs = subs.filter(s =>
    s.name?.toLowerCase().includes(query) ||
    s.description?.toLowerCase().includes(query)
  );

  const matchProds = prods.filter(p =>
    p.name?.toLowerCase().includes(query) ||
    p.description?.toLowerCase().includes(query) ||
    p.code?.toLowerCase().includes(query) ||
    (p.variants || []).some(v =>
      v.sku?.toLowerCase().includes(query) ||
      Object.values(v.combination || {}).some(val => String(val).toLowerCase().includes(query))
    )
  );

  return jsonResponse({
    categories: matchCats.slice(0, 8),
    subcategories: matchSubs.slice(0, 8),
    products: matchProds.slice(0, 20),
  });
}

// ============ ADMIN STATS ============
async function handleGetStats() {
  const categories = await getCollection('categories');
  const products = await getCollection('products');
  const orders = await getCollection('orders');
  const users = await getCollection('users');
  
  const totalCategories = await categories.countDocuments({ isActive: true });
  const totalProducts = await products.countDocuments({ isActive: true });
  const totalOrders = await orders.countDocuments();
  const totalUsers = await users.countDocuments();
  
  const recentOrders = await orders.find().sort({ createdAt: -1 }).limit(5).toArray();
  
  return jsonResponse({
    totalCategories,
    totalProducts,
    totalOrders,
    totalUsers,
    recentOrders
  });
}

// ============ MAIN ROUTER ============
export async function GET(request, { params }) {
  const path = params?.path || [];
  const { searchParams } = new URL(request.url);
  
  try {
    await connectToDatabase();
    
    if (path[0] === 'health') {
      return jsonResponse({ status: 'ok', timestamp: new Date().toISOString() });
    }
    
    if (path[0] === 'categories') {
      if (path[1]) {
        const categories = await getCollection('categories');
        const category = await categories.findOne({ id: path[1] });
        return jsonResponse(category);
      }
      return handleGetCategories(searchParams.get('all') === 'true');
    }

    if (path[0] === 'subcategories') {
      const categoryId = searchParams.get('categoryId');
      return handleGetSubcategories(categoryId, searchParams.get('all') === 'true');
    }

    if (path[0] === 'products') {
      if (path[1]) {
        return handleGetProduct(path[1]);
      }
      const subcategoryId = searchParams.get('subcategoryId');
      return handleGetProducts(subcategoryId, searchParams.get('all') === 'true');
    }
    
    if (path[0] === 'cart') {
      const userId = searchParams.get('userId');
      return handleGetCart(userId);
    }
    
    if (path[0] === 'orders') {
      if (path[1] && path[2] === 'history') {
        const authErr = await requireAdmin(request);
        if (authErr) return authErr;
        return handleGetOrderHistory(path[1]);
      }
      if (path[1]) {
        return handleGetOrder(path[1]);
      }
      const userId = searchParams.get('userId');
      const isAdminQuery = searchParams.get('admin') === 'true';
      // Fetching all orders requires admin
      if (isAdminQuery) {
        const authErr = await requireAdmin(request);
        if (authErr) return authErr;
      }
      return handleGetOrders(userId, isAdminQuery);
    }
    
    if (path[0] === 'admin' && path[1] === 'stats') {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleGetStats();
    }

    if (path[0] === 'users') {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      const users = await getCollection('users');
      const result = await users.find().toArray();
      return jsonResponse(result);
    }

    if (path[0] === 'export') {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleExport();
    }

    if (path[0] === 'configurations' && path[1]) {
      return handleGetConfiguration(path[1]);
    }

    if (path[0] === 'search') {
      return handleSearch(searchParams.get('q'));
    }

    return jsonResponse({ error: 'Not found' }, 404);
  } catch (error) {
    console.error('API Error:', error);
    return jsonResponse({ error: error.message }, 500);
  }
}

export async function POST(request, { params }) {
  const path = params?.path || [];
  
  try {
    await connectToDatabase();
    
    if (path[0] === 'auth') {
      if (path[1] === 'send-otp') return handleSendOTP(request);
      if (path[1] === 'verify-otp') return handleVerifyOTP(request);
      if (path[1] === 'update-profile') return handleUpdateProfile(request);
    }
    
    if (path[0] === 'categories') {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleCreateCategory(request);
    }

    if (path[0] === 'subcategories') {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleCreateSubcategory(request);
    }

    if (path[0] === 'products') {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleCreateProduct(request);
    }

    if (path[0] === 'cart') {
      return handleUpdateCart(request);
    }

    if (path[0] === 'orders') {
      return handleCreateOrder(request);
    }

    if (path[0] === 'users') {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleCreateAdmin(request);
    }

    if (path[0] === 'import') {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleImport(request);
    }

    if (path[0] === 'seed') {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      const { searchParams } = new URL(request.url);
      const force = searchParams.get('force') === 'true';
      return handleSeedData(force);
    }
    
    return jsonResponse({ error: 'Not found' }, 404);
  } catch (error) {
    console.error('API Error:', error);
    return jsonResponse({ error: error.message }, 500);
  }
}

export async function PUT(request, { params }) {
  const path = params?.path || [];
  
  try {
    await connectToDatabase();
    
    if (path[0] === 'categories' && path[1]) {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleUpdateCategory(request, path[1]);
    }

    if (path[0] === 'subcategories' && path[1]) {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleUpdateSubcategory(request, path[1]);
    }

    if (path[0] === 'products' && path[1]) {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleUpdateProduct(request, path[1]);
    }

    if (path[0] === 'orders' && path[1]) {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleUpdateOrderStatus(request, path[1]);
    }

    if (path[0] === 'users' && path[1]) {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleMakeAdmin(request, path[1]);
    }

    if (path[0] === 'configurations' && path[1]) {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleUpdateConfiguration(path[1], request);
    }

    return jsonResponse({ error: 'Not found' }, 404);
  } catch (error) {
    console.error('API Error:', error);
    return jsonResponse({ error: error.message }, 500);
  }
}

export async function DELETE(request, { params }) {
  const path = params?.path || [];
  const { searchParams } = new URL(request.url);
  
  try {
    await connectToDatabase();
    
    if (path[0] === 'categories' && path[1]) {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleDeleteCategory(path[1]);
    }

    if (path[0] === 'subcategories' && path[1]) {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleDeleteSubcategory(path[1]);
    }

    if (path[0] === 'products' && path[1]) {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleDeleteProduct(path[1]);
    }

    if (path[0] === 'orders' && path[1]) {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleDeleteOrder(path[1]);
    }

    if (path[0] === 'cart') {
      const userId = searchParams.get('userId');
      return handleClearCart(userId);
    }

    return jsonResponse({ error: 'Not found' }, 404);
  } catch (error) {
    console.error('API Error:', error);
    return jsonResponse({ error: error.message }, 500);
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: corsHeaders });
}
