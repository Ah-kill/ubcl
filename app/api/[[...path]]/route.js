import { NextResponse } from 'next/server';
import { connectToDatabase, getCollection } from '@/lib/firestore-db';
import { v4 as uuidv4 } from 'uuid';
import { seedCategories, generateSubcategories, generateProducts } from '@/lib/seed';
import * as XLSX from 'xlsx';

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function jsonResponse(data, status = 200) {
  return NextResponse.json(data, { status, headers: corsHeaders });
}

// Extract and decode the Bearer token from request headers
function extractToken(request) {
  const auth = request.headers.get('Authorization');
  if (!auth || !auth.startsWith('Bearer ')) return null;
  try {
    return JSON.parse(Buffer.from(auth.slice(7), 'base64').toString('utf8'));
  } catch {
    return null;
  }
}

// Returns error response if not admin, null if OK
function requireAdmin(request) {
  const token = extractToken(request);
  if (!token || token.isAdmin !== true) {
    return jsonResponse({ error: 'Admin access required' }, 403);
  }
  return null;
}

// ============ AUTH HANDLERS ============
async function handleSendOTP(req) {
  const { phone } = await req.json();
  if (!phone || phone.length < 10) {
    return jsonResponse({ error: 'Valid phone number required' }, 400);
  }
  // Mock OTP - in production use Firebase/Twilio
  const otp = '123456';
  return jsonResponse({ success: true, message: 'OTP sent successfully (demo: 123456)' });
}

async function handleVerifyOTP(req) {
  const { phone, otp } = await req.json();
  if (!phone || !otp) {
    return jsonResponse({ error: 'Phone and OTP required' }, 400);
  }

  // Mock verification - accept 123456
  if (otp !== '123456') {
    return jsonResponse({ error: 'Invalid OTP' }, 401);
  }

  const users = await getCollection('users');
  let user = await users.findOne({ phone });

  if (!user) {
    // Create new user
    user = {
      id: uuidv4(),
      phone,
      isAdmin: false,
      createdAt: new Date().toISOString()
    };
    await users.insertOne(user);
  }

  const isAdmin = user.isAdmin === true;
  const token = Buffer.from(JSON.stringify({ userId: user.id, phone, isAdmin })).toString('base64');

  return jsonResponse({
    success: true,
    user: { id: user.id, phone: user.phone, isAdmin, name: user.name, storeName: user.storeName, address: user.address },
    token,
    isNewUser: !user.name
  });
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
async function handleGetCategories() {
  const categories = await getCollection('categories');
  const result = await categories.find({ isActive: true }).toArray();
  return jsonResponse(result);
}

async function handleCreateCategory(req) {
  const data = await req.json();
  const categories = await getCollection('categories');
  
  const category = {
    id: uuidv4(),
    ...data,
    isActive: true,
    createdAt: new Date().toISOString()
  };
  
  await categories.insertOne(category);
  return jsonResponse(category, 201);
}

async function handleUpdateCategory(req, categoryId) {
  const data = await req.json();
  const categories = await getCollection('categories');
  
  await categories.updateOne(
    { id: categoryId },
    { $set: { ...data, updatedAt: new Date().toISOString() } }
  );
  
  const category = await categories.findOne({ id: categoryId });
  return jsonResponse(category);
}

async function handleDeleteCategory(categoryId) {
  const categories = await getCollection('categories');
  const subcategories = await getCollection('subcategories');
  const products = await getCollection('products');

  // Cascade: deactivate all subcategories under this category
  const subs = await subcategories.find({ categoryId, isActive: true }).toArray();
  const now = new Date().toISOString();
  for (const sub of subs) {
    // Cascade: deactivate all products under each subcategory
    const prods = await products.find({ subcategoryId: sub.id, isActive: true }).toArray();
    for (const prod of prods) {
      await products.updateOne({ id: prod.id }, { $set: { isActive: false, updatedAt: now } });
    }
    await subcategories.updateOne({ id: sub.id }, { $set: { isActive: false, updatedAt: now } });
  }

  await categories.updateOne({ id: categoryId }, { $set: { isActive: false, updatedAt: now } });
  return jsonResponse({ success: true });
}

// ============ SUBCATEGORY HANDLERS ============
async function handleGetSubcategories(categoryId) {
  const subcategories = await getCollection('subcategories');
  const query = categoryId ? { categoryId, isActive: true } : { isActive: true };
  const result = await subcategories.find(query).toArray();
  return jsonResponse(result);
}

async function handleCreateSubcategory(req) {
  const data = await req.json();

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
  const subcategory = {
    id: uuidv4(),
    ...data,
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
  
  await subcategories.updateOne(
    { id: subcategoryId },
    { $set: { ...data, updatedAt: new Date().toISOString() } }
  );
  
  const subcategory = await subcategories.findOne({ id: subcategoryId });
  return jsonResponse(subcategory);
}

async function handleDeleteSubcategory(subcategoryId) {
  const subcategories = await getCollection('subcategories');
  const products = await getCollection('products');

  // Cascade: deactivate all products under this subcategory
  const now = new Date().toISOString();
  const prods = await products.find({ subcategoryId: subcategoryId, isActive: true }).toArray();
  for (const prod of prods) {
    await products.updateOne({ id: prod.id }, { $set: { isActive: false, updatedAt: now } });
  }

  await subcategories.updateOne({ id: subcategoryId }, { $set: { isActive: false, updatedAt: now } });
  return jsonResponse({ success: true });
}

// ============ PRODUCT HANDLERS ============
async function handleGetProducts(subcategoryId) {
  const products = await getCollection('products');
  const query = subcategoryId ? { subcategoryId, isActive: true } : { isActive: true };
  const result = await products.find(query).toArray();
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
  const product = {
    id: uuidv4(),
    ...data,
    subcategoryName: subcategory.name,
    variants: (data.variants || []).map(v => ({ ...v, id: v.id || uuidv4() })),
    isActive: true,
    createdAt: new Date().toISOString()
  };
  
  await products.insertOne(product);
  return jsonResponse(product, 201);
}

async function handleUpdateProduct(req, productId) {
  const data = await req.json();
  const products = await getCollection('products');
  
  await products.updateOne(
    { id: productId },
    { $set: { ...data, updatedAt: new Date().toISOString() } }
  );
  
  const product = await products.findOne({ id: productId });
  return jsonResponse(product);
}

async function handleDeleteProduct(productId) {
  const products = await getCollection('products');
  await products.updateOne({ id: productId }, { $set: { isActive: false } });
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
  const query = isAdmin ? {} : { userId };
  const result = await orders.find(query).sort({ createdAt: -1 }).toArray();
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
  const orders = await getCollection('orders');
  const carts = await getCollection('carts');
  
  const order = {
    id: uuidv4(),
    ...data,
    orderNumber: `ORD-${Date.now()}`,
    status: 'pending',
    paymentStatus: 'pending',
    createdAt: new Date().toISOString()
  };
  
  await orders.insertOne(order);
  
  // Clear cart after order
  if (data.userId) {
    await carts.updateOne(
      { userId: data.userId },
      { $set: { items: [], updatedAt: new Date().toISOString() } }
    );
  }
  
  return jsonResponse(order, 201);
}

async function handleUpdateOrderStatus(req, orderId) {
  const { status, paymentStatus } = await req.json();
  const orders = await getCollection('orders');
  
  const updateData = { updatedAt: new Date().toISOString() };
  if (status) updateData.status = status;
  if (paymentStatus) updateData.paymentStatus = paymentStatus;
  
  await orders.updateOne({ id: orderId }, { $set: updateData });
  
  const order = await orders.findOne({ id: orderId });
  return jsonResponse(order);
}

// ============ EXCEL IMPORT HANDLER ============
// Schemas:
//   categories:   name* | icon | image | isActive
//   subcategories: name* | categoryName* | image | isActive
//   products:     name* | subcategoryName* | image | isActive | v1_name* | v1_price* | v1_unit | v2_name | v2_price | v2_unit | … (up to v5)
// isActive: true/false/yes/no/1/0 — defaults to true if blank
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
    const catMap = new Map(allCats.map(c => [c.name.toLowerCase(), c]));

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      const name = String(row.name || '').trim();

      if (!name) {
        errors.push({ row: rowNum, column: 'name', message: 'Name is required' });
        continue;
      }

      validatedRows.push({
        rowNum,
        existing: catMap.get(name.toLowerCase()) || null,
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
    const catMap = new Map(allCats.map(c => [c.name.toLowerCase(), c]));
    const allSubs = await subCol.find({}).toArray();
    const subMap = new Map(allSubs.map(s => [`${s.name.toLowerCase()}|${s.categoryId}`, s]));

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      const name = String(row.name || '').trim();
      const categoryName = String(row.categoryName || '').trim();

      if (!name) errors.push({ row: rowNum, column: 'name', message: 'Name is required' });
      if (!categoryName) errors.push({ row: rowNum, column: 'categoryName', message: 'categoryName is required' });
      if (!name || !categoryName) continue;

      const category = catMap.get(categoryName.toLowerCase());
      if (!category) {
        errors.push({ row: rowNum, column: 'categoryName', message: `Category "${categoryName}" not found. Create it first.` });
        continue;
      }

      validatedRows.push({
        rowNum,
        existing: subMap.get(`${name.toLowerCase()}|${category.id}`) || null,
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
    // Group by lowercase name to detect ambiguous names across categories
    const subsByName = new Map();
    for (const s of allSubs) {
      const key = s.name.toLowerCase();
      if (!subsByName.has(key)) subsByName.set(key, []);
      subsByName.get(key).push(s);
    }
    const allProds = await prodCol.find({}).toArray();
    const prodMap = new Map(allProds.map(p => [`${p.name.toLowerCase()}|${p.subcategoryId}`, p]));

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      const name = String(row.name || '').trim();
      const subcategoryName = String(row.subcategoryName || '').trim();

      if (!name) errors.push({ row: rowNum, column: 'name', message: 'Product name is required' });
      if (!subcategoryName) errors.push({ row: rowNum, column: 'subcategoryName', message: 'subcategoryName is required' });
      if (!name || !subcategoryName) continue;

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

      // Validate variants
      let hasVariantError = false;
      const variants = [];
      for (let v = 1; v <= 5; v++) {
        const vName = String(row[`v${v}_name`] ?? '').trim();
        if (!vName) break;

        const vPriceRaw = String(row[`v${v}_price`] ?? '').trim();
        const vPrice = parseFloat(vPriceRaw);
        if (vPriceRaw === '' || isNaN(vPrice) || vPrice < 0) {
          errors.push({ row: rowNum, column: `v${v}_price`, message: `Variant ${v} "${vName}": price must be a valid non-negative number` });
          hasVariantError = true;
          continue;
        }

        variants.push({
          id: uuidv4(),
          name: vName,
          price: vPrice,
          unit: String(row[`v${v}_unit`] ?? '').trim() || 'unit',
        });
      }

      if (hasVariantError) continue;

      if (!variants.length) {
        errors.push({ row: rowNum, column: 'v1_name', message: 'At least one variant required (v1_name + v1_price)' });
        continue;
      }

      const existing = prodMap.get(`${name.toLowerCase()}|${subcategory.id}`) || null;
      validatedRows.push({
        rowNum,
        existing,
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
        await col.insertOne({ id: uuidv4(), ...vr.data, createdAt: now });
        created++;
      }
    } else if (type === 'subcategories') {
      const col = await getCollection('subcategories');
      if (vr.existing) {
        await col.updateOne({ id: vr.existing.id }, { $set: { ...vr.data, updatedAt: now } });
        updated++;
      } else {
        await col.insertOne({ id: uuidv4(), ...vr.data, createdAt: now });
        created++;
      }
    } else if (type === 'products') {
      const col = await getCollection('products');
      if (vr.existing) {
        const mergedVariants = vr.variants.map(v => {
          const match = vr.existing.variants?.find(ev => ev.name.toLowerCase() === v.name.toLowerCase());
          return match ? { ...v, id: match.id } : v;
        });
        await col.updateOne({ id: vr.existing.id }, { $set: { ...vr.data, variants: mergedVariants, updatedAt: now } });
        updated++;
      } else {
        await col.insertOne({ id: uuidv4(), ...vr.data, variants: vr.variants, createdAt: now });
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
      return handleGetCategories();
    }
    
    if (path[0] === 'subcategories') {
      const categoryId = searchParams.get('categoryId');
      return handleGetSubcategories(categoryId);
    }
    
    if (path[0] === 'products') {
      if (path[1]) {
        return handleGetProduct(path[1]);
      }
      const subcategoryId = searchParams.get('subcategoryId');
      return handleGetProducts(subcategoryId);
    }
    
    if (path[0] === 'cart') {
      const userId = searchParams.get('userId');
      return handleGetCart(userId);
    }
    
    if (path[0] === 'orders') {
      if (path[1]) {
        return handleGetOrder(path[1]);
      }
      const userId = searchParams.get('userId');
      const isAdminQuery = searchParams.get('admin') === 'true';
      // Fetching all orders requires admin
      if (isAdminQuery) {
        const authErr = requireAdmin(request);
        if (authErr) return authErr;
      }
      return handleGetOrders(userId, isAdminQuery);
    }
    
    if (path[0] === 'admin' && path[1] === 'stats') {
      const authErr = requireAdmin(request);
      if (authErr) return authErr;
      return handleGetStats();
    }

    if (path[0] === 'users') {
      const authErr = requireAdmin(request);
      if (authErr) return authErr;
      const users = await getCollection('users');
      const result = await users.find().toArray();
      return jsonResponse(result);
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
      const authErr = requireAdmin(request);
      if (authErr) return authErr;
      return handleCreateCategory(request);
    }

    if (path[0] === 'subcategories') {
      const authErr = requireAdmin(request);
      if (authErr) return authErr;
      return handleCreateSubcategory(request);
    }

    if (path[0] === 'products') {
      const authErr = requireAdmin(request);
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
      const authErr = requireAdmin(request);
      if (authErr) return authErr;
      return handleCreateAdmin(request);
    }

    if (path[0] === 'import') {
      const authErr = requireAdmin(request);
      if (authErr) return authErr;
      return handleImport(request);
    }

    if (path[0] === 'seed') {
      const authErr = requireAdmin(request);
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
      const authErr = requireAdmin(request);
      if (authErr) return authErr;
      return handleUpdateCategory(request, path[1]);
    }

    if (path[0] === 'subcategories' && path[1]) {
      const authErr = requireAdmin(request);
      if (authErr) return authErr;
      return handleUpdateSubcategory(request, path[1]);
    }

    if (path[0] === 'products' && path[1]) {
      const authErr = requireAdmin(request);
      if (authErr) return authErr;
      return handleUpdateProduct(request, path[1]);
    }

    if (path[0] === 'orders' && path[1]) {
      const authErr = requireAdmin(request);
      if (authErr) return authErr;
      return handleUpdateOrderStatus(request, path[1]);
    }

    if (path[0] === 'users' && path[1]) {
      const authErr = requireAdmin(request);
      if (authErr) return authErr;
      return handleMakeAdmin(request, path[1]);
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
      const authErr = requireAdmin(request);
      if (authErr) return authErr;
      return handleDeleteCategory(path[1]);
    }

    if (path[0] === 'subcategories' && path[1]) {
      const authErr = requireAdmin(request);
      if (authErr) return authErr;
      return handleDeleteSubcategory(path[1]);
    }

    if (path[0] === 'products' && path[1]) {
      const authErr = requireAdmin(request);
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
