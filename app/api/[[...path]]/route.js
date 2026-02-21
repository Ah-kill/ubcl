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
        address: user.address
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
  const { userId, name, storeName, address } = await req.json();
  if (!name || !name.trim()) {
    return jsonResponse({ error: 'Name is required' }, 400);
  }
  const users = await getCollection('users');

  await users.updateOne(
    { id: userId },
    { $set: { name: name.trim(), storeName, address, updatedAt: new Date().toISOString() } }
  );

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

  // Validate variant codes are provided
  const variants = data.variants || [];
  for (let i = 0; i < variants.length; i++) {
    if (!variants[i].code || !variants[i].code.trim()) {
      return jsonResponse({ error: `Variant ${i + 1} code is required` }, 400);
    }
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

  const product = {
    id: uuidv4(),
    ...data,
    code: data.code.trim().toUpperCase(),
    subcategoryName: subcategory.name,
    variants: variants.map(v => ({ ...v, code: v.code.trim().toUpperCase(), id: v.id || uuidv4() })),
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

  // Validate variant codes if variants are being updated
  if (data.variants) {
    for (let i = 0; i < data.variants.length; i++) {
      if (!data.variants[i].code || !data.variants[i].code.trim()) {
        return jsonResponse({ error: `Variant ${i + 1} code is required` }, 400);
      }
      data.variants[i].code = data.variants[i].code.trim().toUpperCase();
    }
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

// ============ EXCEL EXPORT HANDLER ============
async function handleExport(type) {
  if (!['categories', 'subcategories', 'products'].includes(type)) {
    return jsonResponse({ error: 'Invalid type. Must be one of: categories, subcategories, products' }, 400);
  }

  const col = await getCollection(type);
  const allDocs = await col.find({}).toArray();

  let sheetData;

  if (type === 'categories') {
    sheetData = allDocs.map(c => ({
      code: c.code || '',
      name: c.name,
      icon: c.icon || '',
      image: c.image || '',
      isActive: c.isActive !== false,
    }));
  } else if (type === 'subcategories') {
    sheetData = allDocs.map(s => ({
      code: s.code || '',
      name: s.name,
      categoryName: s.categoryName || '',
      image: s.image || '',
      isActive: s.isActive !== false,
    }));
  } else if (type === 'products') {
    sheetData = allDocs.map(p => {
      const row = {
        code: p.code || '',
        name: p.name,
        subcategoryName: p.subcategoryName || '',
        image: p.image || '',
        isActive: p.isActive !== false,
      };
      const variants = p.variants || [];
      for (let i = 0; i < 5; i++) {
        const v = variants[i];
        row[`v${i + 1}_code`] = v?.code || '';
        row[`v${i + 1}_name`] = v?.name || '';
        row[`v${i + 1}_price`] = v?.price ?? '';
        row[`v${i + 1}_unit`] = v?.unit || '';
      }
      return row;
    });
  }

  const worksheet = XLSX.utils.json_to_sheet(sheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, type);
  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${type}_export.xlsx"`,
    },
  });
}

// ============ EXCEL IMPORT HANDLER ============
// Schemas:
//   categories:   code* | name* | icon | image | isActive
//   subcategories: code* | name* | categoryName* | image | isActive
//   products:     code* | name* | subcategoryName* | image | isActive | v1_code* | v1_name* | v1_price* | v1_unit | … (up to v5)
// isActive: true/false/yes/no/1/0 — defaults to true if blank
// code: required for ALL rows. If code exists → update, if code is new → create.
async function handleImport(req) {
  let formData;
  try {
    formData = await req.formData();
  } catch {
    return jsonResponse({ error: 'Failed to parse form data' }, 400);
  }

  const type = formData.get('type');
  const file = formData.get('file');

  if (!type || !['categories', 'subcategories', 'products'].includes(type)) {
    return jsonResponse({ error: 'Invalid type. Must be one of: categories, subcategories, products' }, 400);
  }
  if (!file || typeof file.arrayBuffer !== 'function') {
    return jsonResponse({ error: 'No Excel file provided' }, 400);
  }

  let rows;
  try {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
    if (!workbook.SheetNames.length) {
      return jsonResponse({ error: 'Excel file has no sheets' }, 400);
    }
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  } catch (e) {
    return jsonResponse({ error: `Failed to parse file: ${e.message}` }, 400);
  }

  if (!rows.length) {
    return jsonResponse({ error: 'File has no data rows (is it empty or missing a header row?)' }, 400);
  }

  // Normalize column names: strip trailing " *" so templates with "name *" work as "name"
  rows = rows.map(row => {
    const normalized = {};
    for (const [key, val] of Object.entries(row)) {
      normalized[key.replace(/\s*\*\s*$/, '').trim()] = val;
    }
    return normalized;
  });

  // ── Two-pass approach: validate ALL rows first, write only if zero errors ──────

  // Helper: parse isActive column — blank defaults to true
  const parseIsActive = (val) => {
    const s = String(val ?? '').trim().toLowerCase();
    if (!s) return true;
    return !['false', 'no', '0'].includes(s);
  };

  // ── PASS 1: Validate ─────────────────────────────────────────────────────────
  const errors = [];
  const validatedRows = []; // rows enriched with resolved ids, ready to write

  if (type === 'categories') {
    const col = await getCollection('categories');
    const allCats = await col.find({}).toArray();
    const catByCode = new Map(allCats.filter(c => c.code).map(c => [c.code.toUpperCase(), c]));
    // Track codes seen in this upload to detect duplicates within the file
    const seenCodes = new Set();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      const code = String(row.code || '').trim().toUpperCase();
      const name = String(row.name || '').trim();

      if (!code) { errors.push({ row: rowNum, column: 'code', message: 'Code is required' }); }
      if (!name) { errors.push({ row: rowNum, column: 'name', message: 'Name is required' }); }
      if (!code || !name) continue;

      if (seenCodes.has(code)) {
        errors.push({ row: rowNum, column: 'code', message: `Duplicate code "${code}" in file` });
        continue;
      }
      seenCodes.add(code);

      const existing = catByCode.get(code) || null;

      validatedRows.push({
        rowNum,
        existing,
        code,
        data: {
          name,
          icon: String(row.icon || '').trim() || null,
          image: String(row.image || '').trim() || null,
          isActive: parseIsActive(row.isActive),
        },
      });
    }
  }

  else if (type === 'subcategories') {
    const catCol = await getCollection('categories');
    const subCol = await getCollection('subcategories');

    const allCats = await catCol.find({ isActive: true }).toArray();
    const catByName = new Map(allCats.map(c => [c.name.toLowerCase(), c]));
    const allSubs = await subCol.find({}).toArray();
    const subByCode = new Map(allSubs.filter(s => s.code).map(s => [s.code.toUpperCase(), s]));
    const seenCodes = new Set();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      const code = String(row.code || '').trim().toUpperCase();
      const name = String(row.name || '').trim();
      const categoryName = String(row.categoryName || '').trim();

      if (!code) errors.push({ row: rowNum, column: 'code', message: 'Code is required' });
      if (!name) errors.push({ row: rowNum, column: 'name', message: 'Name is required' });
      if (!categoryName) errors.push({ row: rowNum, column: 'categoryName', message: 'categoryName is required' });
      if (!code || !name || !categoryName) continue;

      if (seenCodes.has(code)) {
        errors.push({ row: rowNum, column: 'code', message: `Duplicate code "${code}" in file` });
        continue;
      }
      seenCodes.add(code);

      const category = catByName.get(categoryName.toLowerCase());
      if (!category) {
        errors.push({ row: rowNum, column: 'categoryName', message: `Category "${categoryName}" not found. Create it first.` });
        continue;
      }

      const existing = subByCode.get(code) || null;

      validatedRows.push({
        rowNum,
        existing,
        code,
        data: {
          name,
          categoryId: category.id,
          categoryName: category.name,
          image: String(row.image || '').trim() || null,
          isActive: parseIsActive(row.isActive),
        },
      });
    }
  }

  else if (type === 'products') {
    const subCol = await getCollection('subcategories');
    const prodCol = await getCollection('products');

    const allSubs = await subCol.find({ isActive: true }).toArray();
    const subsByName = new Map();
    for (const s of allSubs) {
      const key = s.name.toLowerCase();
      if (!subsByName.has(key)) subsByName.set(key, []);
      subsByName.get(key).push(s);
    }
    const allProds = await prodCol.find({}).toArray();
    const prodByCode = new Map(allProds.filter(p => p.code).map(p => [p.code.toUpperCase(), p]));
    const seenCodes = new Set();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      const code = String(row.code || '').trim().toUpperCase();
      const name = String(row.name || '').trim();
      const subcategoryName = String(row.subcategoryName || '').trim();

      if (!code) errors.push({ row: rowNum, column: 'code', message: 'Code is required' });
      if (!name) errors.push({ row: rowNum, column: 'name', message: 'Product name is required' });
      if (!subcategoryName) errors.push({ row: rowNum, column: 'subcategoryName', message: 'subcategoryName is required' });
      if (!code || !name || !subcategoryName) continue;

      if (seenCodes.has(code)) {
        errors.push({ row: rowNum, column: 'code', message: `Duplicate code "${code}" in file` });
        continue;
      }
      seenCodes.add(code);

      const matches = subsByName.get(subcategoryName.toLowerCase()) || [];
      if (!matches.length) {
        errors.push({ row: rowNum, column: 'subcategoryName', message: `Subcategory "${subcategoryName}" not found. Create it first.` });
        continue;
      }
      if (matches.length > 1) {
        const catNames = matches.map(m => m.categoryName || m.categoryId).join(', ');
        errors.push({ row: rowNum, column: 'subcategoryName', message: `Subcategory "${subcategoryName}" exists in multiple categories (${catNames}). Rename to make unique.` });
        continue;
      }
      const subcategory = matches[0];

      const existing = prodByCode.get(code) || null;

      // Validate variants
      let hasVariantError = false;
      const variants = [];
      for (let v = 1; v <= 5; v++) {
        const vName = String(row[`v${v}_name`] ?? '').trim();
        if (!vName) break;

        const vCode = String(row[`v${v}_code`] ?? '').trim().toUpperCase();
        if (!vCode) {
          errors.push({ row: rowNum, column: `v${v}_code`, message: `Variant ${v} "${vName}": code is required` });
          hasVariantError = true;
          continue;
        }

        const vPriceRaw = String(row[`v${v}_price`] ?? '').trim();
        const vPrice = parseFloat(vPriceRaw);
        if (vPriceRaw === '' || isNaN(vPrice) || vPrice < 0) {
          errors.push({ row: rowNum, column: `v${v}_price`, message: `Variant ${v} "${vName}": price must be a valid non-negative number` });
          hasVariantError = true;
          continue;
        }

        variants.push({
          id: uuidv4(),
          code: vCode,
          name: vName,
          price: vPrice,
          unit: String(row[`v${v}_unit`] ?? '').trim() || 'unit',
        });
      }

      if (hasVariantError) continue;

      if (!variants.length) {
        errors.push({ row: rowNum, column: 'v1_name', message: 'At least one variant required (v1_code + v1_name + v1_price)' });
        continue;
      }

      validatedRows.push({
        rowNum,
        existing,
        code,
        variants,
        data: {
          name,
          subcategoryId: subcategory.id,
          subcategoryName: subcategory.name,
          image: String(row.image || '').trim() || null,
          isActive: parseIsActive(row.isActive),
        },
      });
    }
  }

  // ── If any validation errors, abort — write nothing ───────────────────────────
  if (errors.length > 0) {
    return jsonResponse({
      success: false,
      created: 0,
      updated: 0,
      failed: rows.length,
      total: rows.length,
      errors,
    }, 422);
  }

  // ── PASS 2: Write all validated rows ─────────────────────────────────────────
  let created = 0, updated = 0;
  const now = new Date().toISOString();

  for (const vr of validatedRows) {
    if (type === 'categories') {
      const col = await getCollection('categories');
      if (vr.existing) {
        await col.updateOne({ id: vr.existing.id }, { $set: { ...vr.data, updatedAt: now } });
        updated++;
      } else {
        await col.insertOne({ id: uuidv4(), code: vr.code, ...vr.data, createdAt: now });
        created++;
      }
    } else if (type === 'subcategories') {
      const col = await getCollection('subcategories');
      if (vr.existing) {
        await col.updateOne({ id: vr.existing.id }, { $set: { ...vr.data, updatedAt: now } });
        updated++;
      } else {
        await col.insertOne({ id: uuidv4(), code: vr.code, ...vr.data, createdAt: now });
        created++;
      }
    } else if (type === 'products') {
      const col = await getCollection('products');
      if (vr.existing) {
        const mergedVariants = vr.variants.map(v => {
          const match = vr.existing.variants?.find(ev => ev.code && ev.code.toUpperCase() === v.code.toUpperCase());
          return match ? { ...v, id: match.id } : v;
        });
        await col.updateOne({ id: vr.existing.id }, { $set: { ...vr.data, variants: mergedVariants, updatedAt: now } });
        updated++;
      } else {
        await col.insertOne({ id: uuidv4(), code: vr.code, ...vr.data, variants: vr.variants, createdAt: now });
        created++;
      }
    }
  }

  return jsonResponse({
    success: true,
    created,
    updated,
    failed: 0,
    total: rows.length,
    errors: [],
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
      const type = searchParams.get('type');
      return handleExport(type);
    }

    if (path[0] === 'configurations' && path[1]) {
      return handleGetConfiguration(path[1]);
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
