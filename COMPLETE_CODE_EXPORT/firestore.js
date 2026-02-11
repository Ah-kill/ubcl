// ============================================================
// lib/firestore.js - Firestore Database Helper Functions
// ============================================================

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

export async function getCategory(id) {
  const docSnap = await getDoc(doc(db, 'categories', id));
  return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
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
  return { ...categoryData, createdAt: new Date().toISOString() };
}

export async function updateCategory(id, data) {
  await updateDoc(doc(db, 'categories', id), {
    ...data,
    updatedAt: serverTimestamp()
  });
  return getCategory(id);
}

export async function deleteCategory(id) {
  await updateDoc(doc(db, 'categories', id), {
    isActive: false,
    updatedAt: serverTimestamp()
  });
  return { success: true };
}

// ============ SUBCATEGORIES ============
export async function getSubcategories(categoryId = null) {
  let q;
  
  if (categoryId) {
    q = query(
      collection(db, 'subcategories'),
      where('isActive', '==', true),
      where('categoryId', '==', categoryId)
    );
  } else {
    q = query(
      collection(db, 'subcategories'),
      where('isActive', '==', true)
    );
  }
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function getSubcategory(id) {
  const docSnap = await getDoc(doc(db, 'subcategories', id));
  return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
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
  return { ...subcategoryData, createdAt: new Date().toISOString() };
}

export async function updateSubcategory(id, data) {
  await updateDoc(doc(db, 'subcategories', id), {
    ...data,
    updatedAt: serverTimestamp()
  });
  return getSubcategory(id);
}

export async function deleteSubcategory(id) {
  await updateDoc(doc(db, 'subcategories', id), {
    isActive: false,
    updatedAt: serverTimestamp()
  });
  return { success: true };
}

// ============ PRODUCTS ============
export async function getProducts(subcategoryId = null) {
  let q;
  
  if (subcategoryId) {
    q = query(
      collection(db, 'products'),
      where('isActive', '==', true),
      where('subcategoryId', '==', subcategoryId)
    );
  } else {
    q = query(
      collection(db, 'products'),
      where('isActive', '==', true)
    );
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
    variants: (data.variants || []).map(v => ({ ...v, id: v.id || uuidv4() })),
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  await setDoc(doc(db, 'products', id), productData);
  return { ...productData, createdAt: new Date().toISOString() };
}

export async function updateProduct(id, data) {
  const updateData = { ...data, updatedAt: serverTimestamp() };
  if (data.variants) {
    updateData.variants = data.variants.map(v => ({ ...v, id: v.id || uuidv4() }));
  }
  await updateDoc(doc(db, 'products', id), updateData);
  return getProduct(id);
}

export async function deleteProduct(id) {
  await updateDoc(doc(db, 'products', id), {
    isActive: false,
    updatedAt: serverTimestamp()
  });
  return { success: true };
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
  }, { merge: true });
  return { userId, items };
}

export async function clearCart(userId) {
  await setDoc(doc(db, 'carts', userId), {
    userId,
    items: [],
    updatedAt: serverTimestamp()
  });
  return { success: true };
}

// ============ ORDERS ============
export async function getOrders(userId = null, isAdmin = false) {
  let q;
  
  if (isAdmin) {
    q = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc')
    );
  } else if (userId) {
    q = query(
      collection(db, 'orders'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
  } else {
    return [];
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
  
  // Clear user's cart after order
  if (data.userId) {
    await clearCart(data.userId);
  }
  
  return { ...orderData, createdAt: new Date().toISOString() };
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
  return getOrder(id);
}

// ============ USERS ============
export async function getUser(userId) {
  const docSnap = await getDoc(doc(db, 'users', userId));
  return docSnap.exists() ? docSnap.data() : null;
}

export async function createUser(userData) {
  await setDoc(doc(db, 'users', userData.id), {
    ...userData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return userData;
}

export async function updateUser(userId, data) {
  await updateDoc(doc(db, 'users', userId), {
    ...data,
    updatedAt: serverTimestamp()
  });
  return getUser(userId);
}

export async function getAllUsers() {
  const snapshot = await getDocs(collection(db, 'users'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

// ============ ADMIN STATS ============
export async function getAdminStats() {
  const [categoriesSnap, productsSnap, ordersSnap, usersSnap] = await Promise.all([
    getDocs(query(collection(db, 'categories'), where('isActive', '==', true))),
    getDocs(query(collection(db, 'products'), where('isActive', '==', true))),
    getDocs(collection(db, 'orders')),
    getDocs(collection(db, 'users'))
  ]);
  
  const recentOrdersSnap = await getDocs(
    query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(5))
  );
  
  return {
    totalCategories: categoriesSnap.size,
    totalProducts: productsSnap.size,
    totalOrders: ordersSnap.size,
    totalUsers: usersSnap.size,
    recentOrders: recentOrdersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
  };
}

// ============ SEED DATA ============
export async function seedDatabase() {
  const categoriesSnap = await getDocs(collection(db, 'categories'));
  if (categoriesSnap.size > 0) {
    return { message: 'Database already seeded' };
  }
  
  // Seed categories
  const categories = [
    { name: 'Electrical', description: 'Electrical supplies and equipment', image: 'https://images.unsplash.com/photo-1621905251918-48416bd8575a?w=400' },
    { name: 'Furniture', description: 'Office and home furniture', image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400' },
    { name: 'Inverter', description: 'Power inverters and UPS systems', image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400' },
    { name: 'Cooler', description: 'Air coolers and cooling solutions', image: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=400' }
  ];
  
  const subcategoriesMap = {
    'Electrical': ['FLS', 'LMS', 'Pole Set', 'LED Bulb', 'Flood Light', 'Wire'],
    'Furniture': ['Office Chair', 'Office Desk', 'Cabinet', 'Sofa', 'Table', 'Rack'],
    'Inverter': ['Home UPS', 'Solar Inverter', 'Industrial UPS', 'Battery', 'Charger', 'Controller'],
    'Cooler': ['Desert Cooler', 'Personal Cooler', 'Tower Cooler', 'Window Cooler', 'Commercial Cooler', 'Cooler Parts']
  };
  
  const variantData = [
    { name: 'LSD', description: 'Light Standard Duty - Ideal for light usage', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400' },
    { name: 'LOD', description: 'Light Occasional Duty - Perfect for occasional use', image: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=400' },
    { name: 'MSD', description: 'Medium Standard Duty - Balanced performance', image: 'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=400' },
    { name: 'HSD', description: 'Heavy Standard Duty - Built for demanding use', image: 'https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?w=400' },
    { name: 'HDD', description: 'Heavy Duty Deluxe - Premium industrial quality', image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400' }
  ];
  
  for (const cat of categories) {
    const category = await createCategory(cat);
    const subcats = subcategoriesMap[cat.name] || [];
    
    for (const subName of subcats) {
      const subcat = await createSubcategory({
        categoryId: category.id,
        name: subName,
        description: `${subName} products`
      });
      
      // Create 3 products per subcategory
      for (let i = 1; i <= 3; i++) {
        const basePrice = Math.floor(Math.random() * 5000) + 500;
        await createProduct({
          subcategoryId: subcat.id,
          name: `${subName} Product ${i}`,
          description: `High quality ${subName.toLowerCase()} product with excellent durability`,
          image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400',
          variants: variantData.map((v, idx) => ({
            ...v,
            price: basePrice + (idx * 200),
            stock: Math.floor(Math.random() * 100) + 10
          }))
        });
      }
    }
  }
  
  return { success: true, message: 'Database seeded successfully' };
}
