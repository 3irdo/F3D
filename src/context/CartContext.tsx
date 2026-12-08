import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image_url: string;
  client_id?: string;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: Omit<CartItem, 'quantity'>) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading: authLoading } = useAuth();
  const storageKey = user?.id ? `cart:${user.id}` : 'cart:guest';

  const [items, setItems] = useState<CartItem[]>([]);
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);
  const legacyChecked = useRef(false);

  // Carga el carrito del usuario actual. Al cambiar de usuario (o al cerrar
  // sesión) se recarga la clave correspondiente para no heredar ítems.
  useEffect(() => {
    if (authLoading) return;

    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(storageKey);
    } catch (err) {
      console.error('No se pudo leer el carrito:', err);
    }

    // Migración única del carrito legado (clave 'cart') al primer montaje.
    if (!legacyChecked.current) {
      legacyChecked.current = true;
      try {
        const legacy = window.localStorage.getItem('cart');
        if (!stored && legacy) {
          stored = legacy;
          window.localStorage.setItem(storageKey, legacy);
        }
        window.localStorage.removeItem('cart');
      } catch (err) {
        console.error('No se pudo migrar el carrito anterior:', err);
      }
    }

    try {
      setItems(stored ? JSON.parse(stored) : []);
    } catch (err) {
      console.error('Carrito guardado inválido:', err);
      setItems([]);
    }
    setHydratedKey(storageKey);
  }, [storageKey, authLoading]);

  // Persiste solo cuando los ítems corresponden a la clave ya hidratada.
  useEffect(() => {
    if (authLoading || hydratedKey !== storageKey) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(items));
    } catch (err) {
      console.error('No se pudo guardar el carrito:', err);
    }
  }, [items, storageKey, hydratedKey, authLoading]);

  const addItem = (item: Omit<CartItem, 'quantity'>) => {
    setItems((prevItems) => {
      const existingItem = prevItems.find((i) => i.id === item.id);
      if (existingItem) {
        return prevItems.map((i) =>
          i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prevItems, { ...item, quantity: 1 }];
    });
  };

  const removeItem = (id: string) => {
    setItems((prevItems) => prevItems.filter((item) => item.id !== id));
  };

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(id);
      return;
    }
    setItems((prevItems) =>
      prevItems.map((item) => (item.id === id ? { ...item, quantity } : item))
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        totalItems,
        totalPrice
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
