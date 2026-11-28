import { useSQLiteContext } from 'expo-sqlite';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { addToCart, getCartItems, removeCartItem, setCartItemQuantity } from '../db/cart';
import { subscribeToDataChanges } from '../lib/events';
import type { CartLine } from '../types';
import { useSession } from './SessionContext';

interface CartValue {
  lines: CartLine[];
  /** total number of pizzas (sum of quantities) - shown on the cart badge */
  itemCount: number;
  subtotal: number;
  hasUnavailable: boolean;
  loading: boolean;
  refresh: () => Promise<void>;
  addItem: (pizzaSizeId: number, quantity: number) => Promise<void>;
  setQuantity: (cartItemId: number, quantity: number) => Promise<void>;
  removeItem: (cartItemId: number) => Promise<void>;
}

const CartContext = createContext<CartValue | null>(null);

/** The logged-in customer's cart. Stored in SQLite so it survives app restarts. */
export function CartProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const { session } = useSession();
  const customerId = session?.role === 'customer' ? session.customer.id : null;
  const [lines, setLines] = useState<CartLine[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (customerId == null) {
      setLines([]);
      return;
    }
    setLoading(true);
    try {
      setLines(await getCartItems(db, customerId));
    } finally {
      setLoading(false);
    }
  }, [db, customerId]);

  useEffect(() => {
    refresh().catch(() => setLines([]));
  }, [refresh]);

  // Reload when the cart or the menu (prices, availability) changes anywhere in the app.
  useEffect(
    () =>
      subscribeToDataChanges((topic) => {
        if (topic === 'cart' || topic === 'menu') refresh().catch(() => {});
      }),
    [refresh],
  );

  const addItem = useCallback(
    async (pizzaSizeId: number, quantity: number) => {
      if (customerId == null) return;
      await addToCart(db, customerId, pizzaSizeId, quantity);
    },
    [db, customerId],
  );

  const setQuantity = useCallback(
    async (cartItemId: number, quantity: number) => {
      if (customerId == null) return;
      await setCartItemQuantity(db, customerId, cartItemId, quantity);
    },
    [db, customerId],
  );

  const removeItem = useCallback(
    async (cartItemId: number) => {
      if (customerId == null) return;
      await removeCartItem(db, customerId, cartItemId);
    },
    [db, customerId],
  );

  const value = useMemo<CartValue>(() => {
    const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);
    const subtotal = lines.filter((l) => l.isAvailable).reduce((sum, l) => sum + l.lineTotal, 0);
    return {
      lines,
      itemCount,
      subtotal,
      hasUnavailable: lines.some((l) => !l.isAvailable),
      loading,
      refresh,
      addItem,
      setQuantity,
      removeItem,
    };
  }, [lines, loading, refresh, addItem, setQuantity, removeItem]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
