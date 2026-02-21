'use client';

import { useState, useEffect, useRef, useCallback, createContext, useContext } from 'react';
import { toast } from 'sonner';

const AppContext = createContext();

export function getAuthHeaders() {
  const token = typeof window !== 'undefined' ? localStorage.getItem('b2b_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
}

/**
 * Decode Firebase JWT token to get expiry
 * Firebase ID tokens are JWTs: header.payload.signature (all base64)
 * We only need to decode the payload to get the 'exp' claim
 */
function getTokenExpiry() {
  if (typeof window === 'undefined') return null;
  const token = localStorage.getItem('b2b_token');
  if (!token) return null;

  try {
    // JWT format: header.payload.signature
    const parts = token.split('.');
    if (parts.length !== 3) {
      // Not a valid JWT, might be old base64 token
      return null;
    }

    // Decode the payload (second part)
    const payload = parts[1];
    const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));

    // Firebase tokens have 'exp' claim (Unix timestamp in seconds)
    if (decoded.exp) {
      return decoded.exp * 1000; // Convert to milliseconds
    }

    return null;
  } catch (error) {
    console.error('Token decode error:', error);
    return null;
  }
}

function isTokenExpired() {
  if (typeof window === 'undefined') return false;
  const token = localStorage.getItem('b2b_token');
  if (!token) return false;

  const exp = getTokenExpiry();
  if (!exp) {
    // No expiry found - treat as expired for safety
    return true;
  }

  // Check if expired (with 30 second buffer for clock skew)
  return Date.now() > (exp - 30000);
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
  // Check token expiry before making request
  if (isTokenExpired()) {
    toast.error('Session expired. Please login again.');
    forceLogout();
    return {};
  }

  const res = await fetch(url, options);

  // Handle 401 responses (token invalid/expired on backend)
  if (res.status === 401) {
    toast.error('Session expired. Please login again.');
    forceLogout();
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
  const logoutTimerRef = useRef(null);

  // Schedule auto-logout when token expires
  const scheduleAutoLogout = useCallback(() => {
    // Clear any existing timeout
    if (logoutTimerRef.current) {
      clearTimeout(logoutTimerRef.current);
      logoutTimerRef.current = null;
    }

    const exp = getTokenExpiry();
    if (!exp) return;

    const msLeft = exp - Date.now();

    // If already expired, logout immediately
    if (msLeft <= 0) {
      toast.info('Session expired. Please login again.');
      forceLogout();
      return;
    }

    // setTimeout max is ~24.8 days (2^31-1 ms), cap to avoid overflow
    const delay = Math.min(msLeft, 2147483647);

    console.log(`[Auth] Token expires in ${Math.floor(delay / 1000 / 60)} minutes`);

    logoutTimerRef.current = setTimeout(() => {
      toast.info('Session expired. Please login again.');
      forceLogout();
    }, delay);
  }, []);

  useEffect(() => {
    // Check token expiry on load
    if (isTokenExpired()) {
      console.log('[Auth] Token expired on load, clearing session');
      localStorage.removeItem('b2b_user');
      localStorage.removeItem('b2b_token');
      localStorage.removeItem('b2b_cart');
      setIsLoading(false);
      return;
    }

    // Load user and cart from localStorage
    const savedUser = localStorage.getItem('b2b_user');
    const savedCart = localStorage.getItem('b2b_cart');
    if (savedUser) {
      try { setUser(JSON.parse(savedUser)); } catch {}
    }
    if (savedCart) {
      try { setCart(JSON.parse(savedCart)); } catch {}
    }
    setIsLoading(false);

    // Schedule auto-logout for existing session
    scheduleAutoLogout();

    // Cleanup on unmount
    return () => {
      if (logoutTimerRef.current) {
        clearTimeout(logoutTimerRef.current);
      }
    };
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

    // Schedule auto-logout for new session
    scheduleAutoLogout();
  };

  const logout = () => {
    // Clear auto-logout timer
    if (logoutTimerRef.current) {
      clearTimeout(logoutTimerRef.current);
      logoutTimerRef.current = null;
    }

    setUser(null);
    setCart([]);
    localStorage.removeItem('b2b_user');
    localStorage.removeItem('b2b_token');
    localStorage.removeItem('b2b_cart');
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
