import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Alat } from '@fp-pweb/shared';

const CART_STORAGE_KEY = 'fp_pweb_cart_v1';

export interface CartItem {
  alatId: string;
  nama: string;
  kategoriNama?: string | null;
  stokTersedia: number;
  voltage: number | null;
  jumlah: number;
}

export type CartAlatInput = Pick<Alat, 'id' | 'nama' | 'stokTersedia' | 'voltage'> & {
  kategori?: { nama: string } | null;
};

interface CartContextValue {
  items: CartItem[];
  totalJenis: number;
  totalUnit: number;
  addItem: (alat: CartAlatInput, jumlah?: number) => void;
  updateQuantity: (alatId: string, jumlah: number) => void;
  removeItem: (alatId: string) => void;
  clearCart: () => void;
  hasItem: (alatId: string) => boolean;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartItem =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.alatId === 'string' &&
        typeof item.nama === 'string' &&
        typeof item.jumlah === 'number' &&
        item.jumlah >= 1,
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadInitialCart);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Abaikan jika storage tidak tersedia (misal private mode)
    }
  }, [items]);

  const addItem = useCallback((alat: CartAlatInput, jumlah = 1) => {
    const tambahan = Math.max(1, Math.floor(jumlah));
    setItems((prev) => {
      const existing = prev.find((item) => item.alatId === alat.id);
      if (existing) {
        const maks = Math.max(1, alat.stokTersedia);
        return prev.map((item) =>
          item.alatId === alat.id
            ? {
                ...item,
                nama: alat.nama,
                stokTersedia: alat.stokTersedia,
                voltage: alat.voltage,
                kategoriNama: alat.kategori?.nama ?? item.kategoriNama ?? null,
                jumlah: Math.min(maks, item.jumlah + tambahan),
              }
            : item,
        );
      }

      const maks = Math.max(1, alat.stokTersedia);
      return [
        ...prev,
        {
          alatId: alat.id,
          nama: alat.nama,
          kategoriNama: alat.kategori?.nama ?? null,
          stokTersedia: alat.stokTersedia,
          voltage: alat.voltage,
          jumlah: Math.min(maks, tambahan),
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((alatId: string, jumlah: number) => {
    const nilai = Math.max(1, Math.floor(jumlah));
    setItems((prev) =>
      prev.map((item) => (item.alatId === alatId ? { ...item, jumlah: nilai } : item)),
    );
  }, []);

  const removeItem = useCallback((alatId: string) => {
    setItems((prev) => prev.filter((item) => item.alatId !== alatId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const hasItem = useCallback(
    (alatId: string) => items.some((item) => item.alatId === alatId),
    [items],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalJenis: items.length,
      totalUnit: items.reduce((sum, item) => sum + item.jumlah, 0),
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      hasItem,
    }),
    [items, addItem, updateQuantity, removeItem, clearCart, hasItem],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart harus digunakan di dalam CartProvider');
  }
  return ctx;
}
