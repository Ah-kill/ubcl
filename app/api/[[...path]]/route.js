import { NextResponse } from 'next/server';
import { connectToDatabase, getCollection } from '@/lib/firestore-db';
import { v4 as uuidv4 } from 'uuid';
import { seedCategories, generateProducts, resetSeedCounters } from '@/lib/seed';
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

    const email = decodedToken.email || '';
    const uid = decodedToken.uid;

    const users = await getCollection('users');
    let user = email ? await users.findOne({ email }) : null;
    if (!user) user = await users.findOne({ firebaseUid: uid });

    const isAdmin = user?.isAdmin === true;
    const isApproved = isAdmin || user?.status === 'approved';

    return {
      userId: user?.id || uid,
      email,
      isAdmin,
      isApproved,
      status: user?.status || 'pending',
      uid,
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
  if (!token) return jsonResponse({ error: 'Authentication required' }, 401);
  if (token.isAdmin !== true) return jsonResponse({ error: 'Admin access required' }, 403);
  return null;
}

// Returns error response if not an approved user (or admin), null if OK
async function requireApprovedUser(request) {
  const token = await extractToken(request);
  if (!token) return jsonResponse({ error: 'Authentication required' }, 401);
  if (!token.isApproved) {
    if (token.status === 'rejected') {
      return jsonResponse({ error: 'Your access has been rejected. Please contact UBCL Office.' }, 403);
    }
    return jsonResponse({ error: 'Your account is pending admin approval.' }, 403);
  }
  return null;
}

// ============ AUTH HANDLERS (Firebase Google Auth) ============
async function handleVerifyGoogle(req) {
  const { idToken } = await req.json();

  if (!idToken) {
    return jsonResponse({ error: 'Firebase ID token required' }, 400);
  }

  try {
    const decodedToken = await verifyIdToken(idToken);
    const email = decodedToken.email;
    const uid = decodedToken.uid;
    const displayName = decodedToken.name || '';
    const photoURL = decodedToken.picture || '';

    if (!email) {
      return jsonResponse({ error: 'Email not found in Google token' }, 400);
    }

    const users = await getCollection('users');
    // Also check by firebaseUid to handle any race-condition duplicates
    let user = await users.findOne({ email });
    if (!user) user = await users.findOne({ firebaseUid: uid });
    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      user = {
        id: uuidv4(),
        email,
        firebaseUid: uid,
        name: displayName,
        photoURL,
        isAdmin: false,
        status: 'pending',
        createdAt: new Date().toISOString()
      };
      await users.insertOne(user);
    } else {
      const updates = { updatedAt: new Date().toISOString() };
      if (!user.firebaseUid) updates.firebaseUid = uid;
      if (!user.email && email) updates.email = email;
      if (photoURL) updates.photoURL = photoURL; // always keep fresh from Google
      await users.updateOne({ id: user.id }, { $set: updates });
      user = { ...user, ...updates };
    }

    return jsonResponse({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        isAdmin: user.isAdmin || false,
        name: user.name || '',
        storeName: user.storeName || '',
        address: user.address || '',
        phone: user.phone || '',
        photoURL: user.photoURL || '',
        status: user.status || 'pending',
      },
      token: idToken,
      isNewUser: !!(isNewUser || !user.name),
    });
  } catch (error) {
    console.error('[handleVerifyGoogle] ERROR:', error);
    return jsonResponse({
      error: 'Invalid or expired token',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    }, 401);
  }
}

async function handleUpdateProfile(req) {
  const { userId, name, storeName, address, phone } = await req.json();
  if (!name || !name.trim()) {
    return jsonResponse({ error: 'Name is required' }, 400);
  }
  const users = await getCollection('users');

  const updateFields = { name: name.trim(), storeName: storeName || '', address: address || '', updatedAt: new Date().toISOString() };
  if (phone !== undefined) updateFields.phone = phone.trim();

  await users.updateOne({ id: userId }, { $set: updateFields });

  const user = await users.findOne({ id: userId });
  return jsonResponse({ success: true, user });
}

async function handleCreateAdmin(req) {
  const { email, name, storeName, address } = await req.json();
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return jsonResponse({ error: 'Valid email address required' }, 400);
  }
  if (!name || !name.trim()) {
    return jsonResponse({ error: 'Name is required' }, 400);
  }

  const users = await getCollection('users');
  let user = await users.findOne({ email: cleanEmail });

  if (user) {
    if (user.isAdmin === true) {
      return jsonResponse({ error: 'User is already an admin' }, 409);
    }
    const updates = { isAdmin: true, status: 'approved', updatedAt: new Date().toISOString() };
    if (name) updates.name = name.trim();
    if (storeName) updates.storeName = storeName;
    if (address) updates.address = address;
    await users.updateOne({ id: user.id }, { $set: updates });
  } else {
    user = {
      id: uuidv4(),
      email: cleanEmail,
      name: name.trim(),
      storeName: storeName || null,
      address: address || null,
      isAdmin: true,
      status: 'approved',
      createdAt: new Date().toISOString()
    };
    await users.insertOne(user);
  }

  const updated = await users.findOne({ email: cleanEmail });
  return jsonResponse({ success: true, user: updated }, 201);
}

async function handleMakeAdmin(req, userId) {
  const { isAdmin, status } = await req.json();
  const users = await getCollection('users');

  const user = await users.findOne({ id: userId });
  if (!user) return jsonResponse({ error: 'User not found' }, 404);

  if (isAdmin !== undefined && isAdmin && user.isAdmin === true) {
    return jsonResponse({ error: 'User is already an admin' }, 409);
  }

  const update = { updatedAt: new Date().toISOString() };
  if (isAdmin !== undefined) update.isAdmin = isAdmin === true;
  if (status !== undefined && ['pending', 'approved', 'rejected'].includes(status)) {
    update.status = status;
  }

  await users.updateOne({ id: userId }, { $set: update });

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

  // Cascade isActive changes directly to products
  if (data.isActive !== undefined) {
    const products = await getCollection('products');
    const now = new Date().toISOString();
    const prods = await products.find({ categoryId }).toArray();
    for (const prod of prods) {
      await products.updateOne({ id: prod.id }, { $set: { isActive: data.isActive, updatedAt: now } });
    }
  }

  const category = await categories.findOne({ id: categoryId });
  return jsonResponse(category);
}

async function handleDeleteCategory(categoryId) {
  const categories = await getCollection('categories');
  const products = await getCollection('products');

  // Cascade: delete all products under this category, then delete category
  await products.deleteMany({ categoryId });
  await categories.deleteMany({ id: categoryId });
  return jsonResponse({ success: true });
}

// ============ PRODUCT HANDLERS ============
async function handleGetProducts(categoryId, all = false) {
  const products = await getCollection('products');
  const filter = categoryId
    ? (all ? { categoryId } : { categoryId, isActive: true })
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
  if (!data.categoryId) {
    return jsonResponse({ error: 'categoryId is required' }, 400);
  }

  // Validate parent category exists
  const categories = await getCollection('categories');
  const category = await categories.findOne({ id: data.categoryId, isActive: true });
  if (!category) {
    return jsonResponse({ error: 'Category not found or inactive' }, 400);
  }

  const products = await getCollection('products');
  const existing = await products.findOne({ code: data.code.trim().toUpperCase() });
  if (existing) {
    return jsonResponse({ error: `Code "${data.code}" is already in use` }, 409);
  }

  const VALID_GST_SLABS = [0, 5, 12, 18];
  const gstSlab = data.gstSlab !== undefined ? Number(data.gstSlab) : 5;
  if (!VALID_GST_SLABS.includes(gstSlab)) {
    return jsonResponse({ error: 'GST slab must be one of: 0, 5, 12, 18' }, 400);
  }

  const product = {
    id: uuidv4(),
    code: data.code.trim().toUpperCase(),
    name: data.name || '',
    description: data.description || '',
    categoryId: data.categoryId,
    categoryName: category.name,
    price: data.price || 0,
    gstSlab,
    sku: data.sku || null,
    image: data.image || null,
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
    result = await orders.find({}).sort({ createdAt: -1 }).toArray();
  } else {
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

  const configurations = await getCollection('configurations');
  const storeConfig = await configurations.findOne({ name: 'store-config' }) || DEFAULT_CONFIG;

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
    const rawTotal = (data.items || []).reduce((s, i) => s + ((i.price || 0) * (i.quantity || 1)), 0);
    pricingBreakdown = { items: (data.items || []).length, subtotal: rawTotal, discountedSubtotal: rawTotal, discount: { applied: false, amount: 0, label: 'Discount', type: null, value: 0 }, shipping: { fee: 0, zone: data.shippingZone || 'Standard', freeShippingApplied: false, discount: { applied: false, amount: 0, label: 'Shipping Discount', type: null, value: 0 }, finalFee: 0 }, tax: { applied: false, type: null, rate: 0, amount: 0, label: 'Tax' }, total: rawTotal, savings: { productDiscount: 0, shippingDiscount: 0, total: 0 }, itemDetails: [] };
  }

  const orders = await getCollection('orders');
  const carts = await getCollection('carts');

  const order = {
    id: uuidv4(),
    userId: data.userId,
    orderNumber: `ORD-${Date.now()}`,

    customerName: data.customerName || data.name || '',
    customerPhone: data.customerPhone || data.phone || '',
    storeName: data.storeName || '',
    deliveryAddress: data.deliveryAddress || data.address || '',

    transportMode: data.transportMode || 'standard',
    shippingZone: data.shippingZone || storeConfig.shipping?.defaultZone || 'Regional',

    items: data.items,
    pricing: pricingBreakdown,
    totalAmount: pricingBreakdown.total,

    status: 'pending',
    paymentStatus: 'pending',

    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),

    notes: data.notes || '',
    couponCode: data.couponCode || null,
  };

  await orders.insertOne(order);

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

  const historyCol = await getCollection('order_status_history');
  await historyCol.deleteMany({ orderId });
  await orders.deleteMany({ id: orderId });

  return jsonResponse({ success: true });
}

// ============ EXCEL EXPORT HANDLER (2-sheet workbook) ============
// Sheet 1 "Categories":  Code | Name | Description | Image | isActive
// Sheet 2 "Products":    CategoryCode | ProductCode | ProductName | ProductDescription | ProductImage | Price | SKU | isActive
async function handleExport() {
  const catCol = await getCollection('categories');
  const prodCol = await getCollection('products');

  const allCats = await catCol.find({}).toArray();
  const allProds = await prodCol.find({}).toArray();

  const catById = new Map(allCats.map(c => [c.id, c]));

  // ── Sheet 1: Categories ───────────────────────────────────────────────────
  const catRows = allCats.map(c => ({
    Code: c.code || '',
    Name: c.name || '',
    Description: c.description || '',
    Image: c.image || '',
    isActive: c.isActive !== false,
  }));

  // ── Sheet 2: Products ─────────────────────────────────────────────────────
  const prodRows = allProds.map(p => {
    const cat = catById.get(p.categoryId) || {};
    return {
      CategoryCode: cat.code || '',
      ProductCode: p.code || '',
      ProductName: p.name || '',
      ProductDescription: p.description || '',
      ProductImage: p.image || '',
      Price: p.price ?? '',
      GST: p.gstSlab ?? 5,
      SKU: p.sku || '',
      isActive: p.isActive !== false,
    };
  });

  const toSheet = (rows) => XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{}]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, toSheet(catRows), 'Categories');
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

// ============ EXCEL IMPORT HANDLER (2-sheet workbook) ============
// Categories sheet:  Code* | Name* | Description | Image | isActive
// Products sheet:    CategoryCode* | ProductCode* | ProductName* | ProductDescription | ProductImage | Price | SKU | isActive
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
  const prodRows = parseSheet('Products');

  if (!catRows && !prodRows) {
    return jsonResponse({ error: 'File must contain sheets named "Categories" and "Products". Download the template first.' }, 400);
  }

  const errors = [];

  // ── PASS 1a: Validate Categories ─────────────────────────────────────────
  const catCodesInFile = new Map();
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

  // ── PASS 1b: Validate Products ────────────────────────────────────────────
  for (let i = 0; i < (prodRows || []).length; i++) {
    const row = prodRows[i];
    const rowNum = i + 2;
    const catCode = getCol(row, 'categorycode');
    const productCode = getCol(row, 'productcode');
    const productName = getCol(row, 'productname');
    const priceRaw = getCol(row, 'price');
    if (!catCode) errors.push({ sheet: 'Products', row: rowNum, column: 'CategoryCode', message: 'CategoryCode is required' });
    if (!productCode) errors.push({ sheet: 'Products', row: rowNum, column: 'ProductCode', message: 'ProductCode is required' });
    if (!productName) errors.push({ sheet: 'Products', row: rowNum, column: 'ProductName', message: 'ProductName is required' });
    if (priceRaw !== '') {
      const p = parseFloat(priceRaw);
      if (isNaN(p) || p < 0) errors.push({ sheet: 'Products', row: rowNum, column: 'Price', message: 'Price must be a valid non-negative number' });
    }
    const gstRaw = getCol(row, 'gst');
    if (gstRaw !== '') {
      const g = Number(gstRaw);
      if (![0, 5, 12, 18].includes(g)) errors.push({ sheet: 'Products', row: rowNum, column: 'GST', message: 'GST must be one of: 0, 5, 12, 18' });
    }
  }

  if (errors.length > 0) {
    const total = (catRows?.length || 0) + (prodRows?.length || 0);
    return jsonResponse({ success: false, created: 0, updated: 0, failed: errors.length, total, errors }, 422);
  }

  // ── PASS 2: Load DB state ─────────────────────────────────────────────────
  const now = new Date().toISOString();
  const catCol = await getCollection('categories');
  const prodCol = await getCollection('products');

  const allExistingCats = await catCol.find({}).toArray();
  const catByCode = new Map(allExistingCats.filter(c => c.code).map(c => [c.code.toUpperCase(), c]));

  const allExistingProds = await prodCol.find({}).toArray();
  const prodByCode = new Map(allExistingProds.filter(p => p.code).map(p => [p.code.toUpperCase(), p]));

  // ── PASS 2a: Validate product CategoryCodes against DB+file ──────────────
  const pass2Errors = [];

  for (let i = 0; i < (prodRows || []).length; i++) {
    const catCode = getCol(prodRows[i], 'categorycode').toUpperCase();
    if (!catCode) continue;
    const inFile = catCodesInFile.has(catCode);
    const inDB = catByCode.has(catCode);
    if (!inFile && !inDB) {
      pass2Errors.push({ sheet: 'Products', row: i + 2, column: 'CategoryCode', message: `Category with code "${catCode}" not found in the Categories sheet or database` });
    }
  }

  if (pass2Errors.length > 0) {
    const total = (catRows?.length || 0) + (prodRows?.length || 0);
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

  // ── PASS 4: Upsert products ───────────────────────────────────────────────
  for (const row of (prodRows || [])) {
    const catCode = getCol(row, 'categorycode').toUpperCase();
    const productCode = getCol(row, 'productcode').toUpperCase();
    const productName = getCol(row, 'productname');
    if (!catCode || !productCode || !productName) continue;

    const description = getCol(row, 'productdescription') || '';
    const image = getCol(row, 'productimage') || null;
    const priceRaw = getCol(row, 'price');
    const price = priceRaw !== '' ? parseFloat(priceRaw) : 0;
    const gstRaw = getCol(row, 'gst');
    const gstSlab = gstRaw !== '' && [0, 5, 12, 18].includes(Number(gstRaw)) ? Number(gstRaw) : 5;
    const sku = getCol(row, 'sku') || null;
    const isActive = parseIsActive(getCol(row, 'isactive'));
    const cat = catByCode.get(catCode);
    if (!cat) continue;

    const existingProd = prodByCode.get(productCode);
    if (existingProd) {
      await prodCol.updateOne(
        { id: existingProd.id },
        { $set: { name: productName, description, image, price, gstSlab, sku, categoryId: cat.id, categoryName: cat.name, isActive, updatedAt: now } }
      );
      updated++;
    } else {
      await prodCol.insertOne({
        id: uuidv4(), code: productCode, name: productName, description,
        image, categoryId: cat.id, categoryName: cat.name,
        price, gstSlab, sku, isActive, createdAt: now,
      });
      created++;
    }
  }

  return jsonResponse({
    success: true, created, updated, failed: 0,
    total: (catRows?.length || 0) + (prodRows?.length || 0),
    errors: [],
    details: { categories: catRows?.length || 0, products: prodRows?.length || 0 },
  });
}


// ============ ORDER EXPORT HANDLER ============
async function handleExportOrders(searchParams) {
  const orders = await getCollection('orders');
  let all = await orders.find({}).sort({ createdAt: -1 }).toArray();

  // Apply optional filters passed as query params
  const from = searchParams.get('from');
  const to = searchParams.get('to');
  const status = searchParams.get('status');

  if (from) {
    const fromDate = new Date(from);
    fromDate.setHours(0, 0, 0, 0);
    all = all.filter(o => new Date(o.createdAt) >= fromDate);
  }
  if (to) {
    const toDate = new Date(to);
    toDate.setHours(23, 59, 59, 999);
    all = all.filter(o => new Date(o.createdAt) <= toDate);
  }
  if (status && status !== 'all') {
    all = all.filter(o => o.status === status);
  }

  const rows = all.map(o => {
    const products = (o.items || []).map(i => `${i.productName} x${i.quantity}`).join('; ');
    return {
      'Order ID': o.orderNumber || o.id,
      'Customer Name': o.customerName || '',
      'Phone': o.customerPhone || '',
      'Store Name': o.storeName || '',
      'Products': products,
      'Total Amount (₹)': o.totalAmount || o.pricing?.total || 0,
      'Status': o.status || '',
      'Payment Status': o.paymentStatus || '',
      'Delivery Address': o.deliveryAddress || '',
      'Date': o.createdAt ? new Date(o.createdAt).toLocaleString('en-IN') : '',
    };
  });

  const sheet = XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{}]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Orders');
  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

  const dateStr = new Date().toISOString().slice(0, 10);
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="orders_${dateStr}.xlsx"`,
    },
  });
}

// ============ PRODUCTION SHEET EXPORT ============
async function handleExportProduction(searchParams) {
  const ordersCol = await getCollection('orders');
  let all = await ordersCol.find({}).sort({ createdAt: -1 }).toArray();

  const from = searchParams.get('from');
  const to = searchParams.get('to');
  const status = searchParams.get('status');

  if (from) { const d = new Date(from); d.setHours(0,0,0,0); all = all.filter(o => new Date(o.createdAt) >= d); }
  if (to) { const d = new Date(to); d.setHours(23,59,59,999); all = all.filter(o => new Date(o.createdAt) <= d); }
  if (status && status !== 'all') all = all.filter(o => o.status === status);

  const productsCol = await getCollection('products');
  const categoriesCol = await getCollection('categories');
  const allProducts = await productsCol.find({}).toArray();
  const allCategories = await categoriesCol.find({}).toArray();

  const productMap = new Map(allProducts.map(p => [p.id, p]));
  const categoryMap = new Map(allCategories.map(c => [c.id, c]));

  // Consolidate by category
  const byCategory = new Map();
  all.forEach(order => {
    (order.items || []).forEach(item => {
      const product = productMap.get(item.productId);
      const catId = product?.categoryId;
      const catName = (catId && categoryMap.get(catId)?.name) || item.categoryName || 'Uncategorized';
      if (!byCategory.has(catName)) byCategory.set(catName, new Map());
      const catItems = byCategory.get(catName);
      const key = item.productId || item.productName;
      if (!catItems.has(key)) catItems.set(key, { name: item.productName, sku: item.sku || '', qty: 0 });
      catItems.get(key).qty += (item.quantity || 1);
    });
  });

  // Sort categories by original order
  const categoryOrder = allCategories.map(c => c.name);
  const sortedCats = [...byCategory.keys()].sort((a, b) => {
    const ai = categoryOrder.indexOf(a), bi = categoryOrder.indexOf(b);
    if (ai === -1 && bi === -1) return a.localeCompare(b);
    if (ai === -1) return 1; if (bi === -1) return -1;
    return ai - bi;
  });

  const rows = [];
  for (const catName of sortedCats) {
    const catItems = [...byCategory.get(catName).values()].sort((a, b) => b.qty - a.qty);
    rows.push({ Category: catName, Product: '', SKU: '', Quantity: '' });
    for (const item of catItems) rows.push({ Category: '', Product: item.name, SKU: item.sku, Quantity: item.qty });
    rows.push({ Category: '', Product: '', SKU: '', Quantity: '' });
  }

  const sheet = XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{ Category: 'No data', Product: '', SKU: '', Quantity: 0 }]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Production Sheet');
  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  const dateStr = new Date().toISOString().slice(0, 10);

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="production_${dateStr}.xlsx"`,
    },
  });
}

// ============ SEED DATA HANDLER ============
async function handleSeedData(force = false) {
  const categories = await getCollection('categories');
  const products = await getCollection('products');

  const existingCategories = await categories.countDocuments();
  if (existingCategories > 0 && !force) {
    return jsonResponse({ message: 'Database already seeded. Use ?force=true to re-seed.' });
  }

  if (force && existingCategories > 0) {
    await categories.deleteMany({});
    await products.deleteMany({});
  }

  resetSeedCounters();

  await categories.insertMany(seedCategories);

  for (const category of seedCategories) {
    const prods = generateProducts(category.id, category.name);
    if (prods.length > 0) {
      await products.insertMany(prods);
    }
  }

  return jsonResponse({ success: true, message: 'Database seeded successfully' });
}

// ============ CONFIGURATION HANDLERS ============
async function handleGetConfiguration(name) {
  const configurations = await getCollection('configurations');

  if (name === 'store-config') {
    const doc = await configurations.findOne({ name });
    return jsonResponse(doc || DEFAULT_CONFIG);
  }

  const doc = await configurations.findOne({ name });
  return jsonResponse(doc || {});
}

async function handleUpdateConfiguration(name, req) {
  const data = await req.json();

  if (name === 'store-config') {
    data.id = 'store-config';
    data.name = 'store-config';
    data.updatedAt = new Date().toISOString();
  } else {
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
    return jsonResponse({ categories: [], products: [] });
  }
  const query = q.trim().toLowerCase();

  const catCol = await getCollection('categories');
  const prodCol = await getCollection('products');

  const [cats, prods] = await Promise.all([
    catCol.find({ isActive: true }).toArray(),
    prodCol.find({ isActive: true }).toArray(),
  ]);

  const matchCats = cats.filter(c =>
    c.name?.toLowerCase().includes(query) ||
    c.description?.toLowerCase().includes(query)
  );

  const matchProds = prods.filter(p =>
    p.name?.toLowerCase().includes(query) ||
    p.description?.toLowerCase().includes(query) ||
    p.code?.toLowerCase().includes(query) ||
    p.sku?.toLowerCase().includes(query)
  );

  return jsonResponse({
    categories: matchCats.slice(0, 8),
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

    if (path[0] === 'products') {
      if (path[1]) {
        return handleGetProduct(path[1]);
      }
      const categoryId = searchParams.get('categoryId');
      return handleGetProducts(categoryId, searchParams.get('all') === 'true');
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

    if (path[0] === 'export-orders') {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleExportOrders(searchParams);
    }

    if (path[0] === 'export-production') {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleExportProduction(searchParams);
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
      if (path[1] === 'verify-google') return handleVerifyGoogle(request);
      if (path[1] === 'update-profile') return handleUpdateProfile(request);
    }

    if (path[0] === 'categories') {
      const authErr = await requireAdmin(request);
      if (authErr) return authErr;
      return handleCreateCategory(request);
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
      const authErr = await requireApprovedUser(request);
      if (authErr) return authErr;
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
