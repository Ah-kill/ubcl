'use client';

import { useState, useEffect, createContext, useContext } from 'react';
import { toast } from 'sonner';

const AppContext = createContext();

export function getAuthHeaders() {
  const token = typeof window !== 'undefined' ? localStorage.getItem('b2b_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
}

export const api = {
  get: async (endpoint) => {
    const res = await fetch(`/api${endpoint}`, { headers: getAuthHeaders() });
    return res.json();
  },
  post: async (endpoint, data) => {
    const res = await fetch(`/api${endpoint}`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },
  put: async (endpoint, data) => {
    const res = await fetch(`/api${endpoint}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },
  delete: async (endpoint) => {
    const res = await fetch(`/api${endpoint}`, { method: 'DELETE', headers: getAuthHeaders() });
    return res.json();
  },
  upload: async (endpoint, formData) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('b2b_token') : null;
    const res = await fetch(`/api${endpoint}`, {
      method: 'POST',
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      body: formData,
    });
    return res.json();
  }
};

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('b2b_user');
    const savedCart = localStorage.getItem('b2b_cart');
    if (savedUser) {
      try { setUser(JSON.parse(savedUser)); } catch {}
    }
    if (savedCart) {
      try { setCart(JSON.parse(savedCart)); } catch {}
    }
    setIsLoading(false);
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
  };

  const logout = () => {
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
