import { create } from 'zustand';
import { CartItem, MenuItem } from '@/types';
import { calculateTax } from '@/lib/formatters';

interface AddItemOptions {
  quantity?: number;
  sugarLevel?: string;
  iceLevel?: string;
  itemNote?: string;
}

interface CartState {
  tableNumber: string;
  customerName: string;
  items: CartItem[];

  setTableNumber: (table: string) => void;
  setCustomerName: (name: string) => void;
  addItem: (menu: MenuItem, options?: AddItemOptions) => void;
  updateQuantity: (cartItemId: string, delta: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;

  getTotalItems: () => number;
  getSubtotal: () => number;
  getTaxAmount: () => number;
  getTotalAmount: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  tableNumber: '04',
  customerName: '',
  items: [],

  setTableNumber: (table) => set({ tableNumber: table.padStart(2, '0') }),
  setCustomerName: (name) => set({ customerName: name }),

  addItem: (menu, options = {}) => {
    const qty = options.quantity ?? 1;
    const sugar = options.sugarLevel ?? (menu.hasModifiers ? 'Normal Sugar' : undefined);
    const ice = options.iceLevel ?? (menu.hasModifiers ? 'Normal Ice' : undefined);
    const note = options.itemNote?.trim() || undefined;

    const cartItemId = `${menu.id}-${sugar || 'none'}-${ice || 'none'}-${note || 'none'}`;

    set((state) => {
      const existingIndex = state.items.findIndex((i) => i.cartItemId === cartItemId);
      if (existingIndex > -1) {
        const updated = [...state.items];
        updated[existingIndex].quantity += qty;
        return { items: updated };
      }

      return {
        items: [
          ...state.items,
          {
            cartItemId,
            menuId: menu.id,
            name: menu.name,
            price: menu.price,
            imageUrl: menu.imageUrl,
            quantity: qty,
            sugarLevel: sugar,
            iceLevel: ice,
            itemNote: note,
          },
        ],
      };
    });
  },

  updateQuantity: (cartItemId, delta) => {
    set((state) => ({
      items: state.items
        .map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0),
    }));
  },

  removeItem: (cartItemId) => {
    set((state) => ({
      items: state.items.filter((item) => item.cartItemId !== cartItemId),
    }));
  },

  clearCart: () => set({ items: [] }),

  getTotalItems: () => get().items.reduce((sum, item) => sum + item.quantity, 0),
  getSubtotal: () =>
    get().items.reduce((sum, item) => sum + item.price * item.quantity, 0),
  getTaxAmount: () => calculateTax(get().getSubtotal(), 0.1),
  getTotalAmount: () => get().getSubtotal() + get().getTaxAmount(),
}));