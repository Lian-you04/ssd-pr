import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import {
  fetchCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
} from '../services/shopService';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user, setPreviewMode } = useAuth();
  const [items, setItems] = useState([]);
  const [cartLoading, setCartLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!user) {
      setItems([]);
      return;
    }
    setCartLoading(true);
    try {
      const result = await fetchCart();
      setItems(result.items || []);
      if (result.preview) {
        setPreviewMode(true);
      }
    } catch {
      setItems([]);
    } finally {
      setCartLoading(false);
    }
  }, [user, setPreviewMode]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addItem = async (productId, quantity = 1) => {
    const result = await addToCart(productId, quantity);
    if (result.preview) {
      setPreviewMode(true);
      setItems(result.items || []);
    } else {
      await refreshCart();
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    const result = await updateCartItem(itemId, quantity);
    if (result.preview) {
      setPreviewMode(true);
      setItems(result.items || []);
    } else {
      await refreshCart();
    }
  };

  const removeItem = async (itemId) => {
    const result = await removeCartItem(itemId);
    if (result.preview) {
      setPreviewMode(true);
      setItems(result.items || []);
    } else {
      await refreshCart();
    }
  };

  const emptyCart = async () => {
    const result = await clearCart();
    if (result.preview) {
      setPreviewMode(true);
    }
    setItems([]);
  };

  const itemCount = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const totalPrice = items.reduce((sum, item) => {
    const unitPrice = Number(item.product?.price ?? item.unitPrice ?? 0);
    return sum + unitPrice * Number(item.quantity || 0);
  }, 0);

  const value = {
    items,
    cartLoading,
    itemCount,
    totalPrice,
    refreshCart,
    addItem,
    updateQuantity,
    removeItem,
    emptyCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}

export default CartContext;
