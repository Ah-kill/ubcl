'use client';

import { useState, useEffect, useRef, useCallback, createContext, useContext } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { toast } from 'sonner';

const AppContext = createContext();

export function getAuthHeaders() {
  const token = typeof window !== 'undefined' ? localStorage.getItem('b2b_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
}

function getTokenExpiry() {
  if (typeof window === 'undefined') return null;
  const token = localStorage.getItem('b2b_token');
  if (!token) return null;
  try {
    const decoded = JSON.parse(atob(token));
    return decoded.exp || null;
  } catch {
    return null;
  }
}

function isTokenExpired() {
  if (typeof window === 'undefined') return false;
  const token = localStorage.getItem('b2b_token');
  if (!token) return false;
  const exp = getTokenExpiry();
  // Tokens without exp field are legacy — treat as expired
  if (!exp) return true;
  return Date.now() > exp;
}

function forceLogout() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('b2b_user');
  localStorage.removeItem('b2b_token');
  localStorage.removeItem('b2b_cart');
  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
}

// Central fetch interceptor — checks expiry before request, handles 401 after response
async function apiFetch(url, options = {}) {
  if (isTokenExpired()) { forceLogout(); return {}; }
  const res = await fetch(url, options);
  if (res.status === 401) { forceLogout(); return {}; }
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
  const logoutTimerRef = useRef(null);

  // Schedule auto-logout when token expires
  const scheduleAutoLogout = useCallback(() => {
    if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current);
    const exp = getTokenExpiry();
    if (!exp) return;
    const msLeft = exp - Date.now();
    if (msLeft <= 0) {
      forceLogout();
      return;
    }
    // setTimeout max is ~24.8 days (2^31-1 ms), cap to avoid overflow
    const delay = Math.min(msLeft, 2147483647);
    logoutTimerRef.current = setTimeout(() => {
      toast.info('Session expired. Please login again.');
      forceLogout();
    }, delay);
  }, []);

  useEffect(() => {
    // Check token expiry on load
    if (isTokenExpired()) {
      localStorage.removeItem('b2b_user');
      localStorage.removeItem('b2b_token');
      localStorage.removeItem('b2b_cart');
      setIsLoading(false);
      return;
    }

    const savedUser = localStorage.getItem('b2b_user');
    const savedCart = localStorage.getItem('b2b_cart');
    if (savedUser) {
      try { setUser(JSON.parse(savedUser)); } catch {}
    }
    if (savedCart) {
      try { setCart(JSON.parse(savedCart)); } catch {}
    }
    setIsLoading(false);

    // Start auto-logout timer for existing session
    scheduleAutoLogout();
    return () => { if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current); };
  }, [scheduleAutoLogout]);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('b2b_cart', JSON.stringify(cart));
    }
  }, [cart, isLoading]);

  const login = (userData, token) => {
    setUser(userData);
    localStorage.setItem('b2b_user', JSON.stringify(userData));
    localStorage.setItem('b2b_token', token);
    scheduleAutoLogout();
  };

  const logout = () => {
    if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current);
    setUser(null);
    setCart([]);
    localStorage.removeItem('b2b_user');
    localStorage.removeItem('b2b_token');
    localStorage.removeItem('b2b_cart');
    signOut(auth).catch(() => {});
  };

  const addToCart = (product, variant, quantity) => {
    setCart(prev => {
      const existingIndex = prev.findIndex(
        item => item.productId === product.id && item.variantId === variant.id
      );
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex].quantity += quantity;
        return updated;
      }
      return [...prev, {
        productId: product.id,
        productName: product.name,
        variantId: variant.id,
        variantName: variant.name,
        price: variant.price,
        quantity,
        image: product.image
      }];
    });
    toast.success('Added to cart!');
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
      cart, addToCart, updateCartQuantity, removeFromCart, clearCart,
      cartTotal, cartCount
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
