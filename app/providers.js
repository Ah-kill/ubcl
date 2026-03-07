'use client';

import { useState, useEffect, createContext, useContext } from 'react';
import { toast } from 'sonner';
import { auth } from '@/lib/firebase';
import { onIdTokenChanged, signOut } from 'firebase/auth';

const AppContext = createContext();

export function getAuthHeaders() {
  const token = typeof window !== 'undefined' ? localStorage.getItem('b2b_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
}

// Central fetch interceptor — handles 401 responses
async function apiFetch(url, options = {}) {
  const res = await fetch(url, options);

  if (res.status === 401) {
    toast.error('Session expired. Please login again.');
    localStorage.removeItem('b2b_user');
    localStorage.removeItem('b2b_token');
    localStorage.removeItem('b2b_cart');
    signOut(auth).catch(() => {});
    if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
    return {};
  }

  return res.json();
}

export const api = {
  get: (endpoint) =>
    apiFetch(`/api${endpoint}`, { headers: getAuthHeaders() }),
  post: (endpoint, data) =>
    apiFetch(`/api${endpoint}`, { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify(data) }),
  put: (endpoint, data) =>
    apiFetch(`/api${endpoint}`, { method: 'PUT', headers: getAuthHeaders(), body: JSON.stringify(data) }),
  delete: (endpoint) =>
    apiFetch(`/api${endpoint}`, { method: 'DELETE', headers: getAuthHeaders() }),
  upload: (endpoint, formData) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('b2b_token') : null;
    return apiFetch(`/api${endpoint}`, {
      method: 'POST',
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      body: formData,
    });
  }
};

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isIOS, setIsIOS] = useState(false);

  // Capture the browser's "add to home screen" prompt so we can trigger it manually
  useEffect(() => {
    setIsIOS(/iPad|iPhone|iPod/.test(navigator.userAgent) && !('MSStream' in window));

    const handler = (e) => {
      e.preventDefault(); // suppress the tiny auto bar
      setInstallPrompt(e);
    };
    const installedHandler = () => setInstallPrompt(null);

    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', installedHandler);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', installedHandler);
    };
  }, []);

  const triggerInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') setInstallPrompt(null);
  };

  useEffect(() => {
    // Restore cart from localStorage
    const savedCart = localStorage.getItem('b2b_cart');
    if (savedCart) {
      try { setCart(JSON.parse(savedCart)); } catch {}
    }

    // onIdTokenChanged fires on:
    //   1. Page load — restores existing Firebase session (IndexedDB) without re-login
    //   2. Sign-in / sign-out
    //   3. Firebase auto-refreshes the ID token every ~55 min → updates localStorage
    //      so API calls always carry a valid token
    const unsubscribe = onIdTokenChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          // Get fresh token and keep localStorage up-to-date
          const freshToken = await firebaseUser.getIdToken();
          localStorage.setItem('b2b_token', freshToken);

          // Restore user data saved during login
          const savedUser = localStorage.getItem('b2b_user');
          if (savedUser) {
            try { setUser(JSON.parse(savedUser)); } catch {}
          }
          // If no savedUser, login() will set it after OTP verification completes
        } catch (err) {
          console.error('[Auth] Token refresh error:', err);
        }
      } else {
        // Firebase session ended (explicit sign-out or refresh token expired ~30 days)
        const hadSession = !!localStorage.getItem('b2b_user');
        localStorage.removeItem('b2b_user');
        localStorage.removeItem('b2b_token');
        setUser(null);

        if (hadSession && typeof window !== 'undefined' && window.location.pathname !== '/login') {
          toast.info('Session expired. Please login again.');
          window.location.href = '/login';
        }
      }

      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('b2b_cart', JSON.stringify(cart));
    }
  }, [cart, isLoading]);

  const login = (userData, token) => {
    setUser(userData);
    localStorage.setItem('b2b_user', JSON.stringify(userData));
    localStorage.setItem('b2b_token', token);
    // onIdTokenChanged will keep the token fresh going forward
  };

  const logout = () => {
    setUser(null);
    setCart([]);
    localStorage.removeItem('b2b_user');
    localStorage.removeItem('b2b_token');
    localStorage.removeItem('b2b_cart');
    signOut(auth).catch(() => {}); // End Firebase session so onIdTokenChanged fires with null
  };

  const addToCart = (product, variant, quantity) => {
    // Handle simple products (no variant) — product may be a pre-built cart item
    if (!variant) {
      const isPrebuilt = !!product.productId;
      const item = {
        productId: isPrebuilt ? product.productId : product.id,
        productName: isPrebuilt ? product.productName : product.name,
        variantId: isPrebuilt ? (product.variantId || product.productId) : product.id,
        combination: {},
        combinationLabel: '',
        sku: product.sku || '',
        variantName: '',
        price: product.price,
        quantity: isPrebuilt ? product.quantity : (quantity || 1),
        image: product.image || null,
      };
      setCart(prev => {
        const existingIndex = prev.findIndex(
          i => i.productId === item.productId && i.variantId === item.variantId
        );
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex].quantity += item.quantity;
          return updated;
        }
        return [...prev, item];
      });
      return;
    }
    setCart(prev => {
      const existingIndex = prev.findIndex(
        item => item.productId === product.id && item.variantId === variant.id
      );
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex].quantity += quantity;
        return updated;
      }
      // Compute combinationLabel from combination object, fallback to variant.name
      const combinationLabel = variant.combination && Object.keys(variant.combination).length > 0
        ? Object.values(variant.combination).join(' / ')
        : (variant.name || '');
      return [...prev, {
        productId: product.id,
        productName: product.name,
        variantId: variant.id,
        combination: variant.combination || {},
        combinationLabel,
        sku: variant.sku || '',
        // Legacy field for backward compat with old order display code
        variantName: combinationLabel,
        price: variant.price,
        quantity,
        image: variant.image || product.image
      }];
    });
    toast.success('Added to cart!');
  };

  // Batch add multiple variants of one product at once
  // variantQuantities: { [variantId]: quantity }
  const addMultipleToCart = (product, variantQuantities) => {
    const entries = Object.entries(variantQuantities).filter(([, qty]) => qty > 0);
    if (!entries.length) return;
    setCart(prev => {
      let updated = [...prev];
      for (const [variantId, quantity] of entries) {
        const variant = (product.variants || []).find(v => v.id === variantId);
        if (!variant) continue;
        const existingIndex = updated.findIndex(
          item => item.productId === product.id && item.variantId === variantId
        );
        if (existingIndex >= 0) {
          updated[existingIndex] = { ...updated[existingIndex], quantity: updated[existingIndex].quantity + quantity };
        } else {
          const combinationLabel = variant.combination && Object.keys(variant.combination).length > 0
            ? Object.values(variant.combination).join(' / ')
            : (variant.name || variant.sku || 'Default');
          updated.push({
            productId: product.id,
            productName: product.name,
            variantId: variant.id,
            combination: variant.combination || {},
            combinationLabel,
            sku: variant.sku || '',
            variantName: combinationLabel,
            price: variant.price,
            quantity,
            image: variant.image || product.image
          });
        }
      }
      return updated;
    });
    const totalItems = entries.reduce((sum, [, qty]) => sum + qty, 0);
    toast.success(`${totalItems} item${totalItems !== 1 ? 's' : ''} added to cart!`);
  };

  // Add multiple pre-built cart items in one shot (one toast)
  const addBulkCartItems = (items) => {
    if (!items.length) return;
    setCart(prev => {
      let updated = [...prev];
      for (const item of items) {
        const idx = updated.findIndex(i => i.productId === item.productId && i.variantId === item.variantId);
        if (idx >= 0) {
          updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + item.quantity };
        } else {
          updated.push(item);
        }
      }
      return updated;
    });
    const total = items.reduce((s, i) => s + i.quantity, 0);
    toast.success(`${total} item${total !== 1 ? 's' : ''} added to cart!`);
  };

  const updateCartQuantity = (productId, variantId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId, variantId);
      return;
    }
    setCart(prev => prev.map(item =>
      item.productId === productId && item.variantId === variantId
        ? { ...item, quantity }
        : item
    ));
  };

  const removeFromCart = (productId, variantId) => {
    setCart(prev => prev.filter(
      item => !(item.productId === productId && item.variantId === variantId)
    ));
    toast.info('Removed from cart');
  };

  const clearCart = () => {
    setCart([]);
    localStorage.removeItem('b2b_cart');
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <AppContext.Provider value={{
      user, login, logout, isLoading,
      cart, addToCart, addMultipleToCart, addBulkCartItems, updateCartQuantity, removeFromCart, clearCart,
      cartTotal, cartCount,
      installPrompt, triggerInstall, isIOS
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
