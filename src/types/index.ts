export type CategoryType = 'SIGNATURE_COFFEE' | 'NON_COFFEE' | 'MAIN_COURSE' | 'PASTRY';
export type OrderType = 'DINE_IN' | 'TAKEAWAY';
export type OrderSource = 'QR_SELF_ORDER' | 'POS_CASHIER';
export type OrderStatus = 'NEW' | 'PREPARING' | 'READY' | 'SERVED' | 'CANCELLED';
export type PaymentMethod = 'QRIS' | 'CASHIER_CASH' | 'CASHIER_CARD';
export type PaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED';

export interface MenuItem {
  id: number;
  name: string;
  description: string | null;
  price: number;
  category: CategoryType;
  imageUrl: string | null;
  stock: number;
  isAvailable: boolean;
  isBestseller: boolean;
  hasModifiers: boolean;
  hasHotOption: boolean;
}

export interface CartItem {
  cartItemId: string; // ID unik kombinasi menuId + sugarLevel + iceLevel + itemNote
  menuId: number;
  name: string;
  price: number;
  imageUrl: string | null;
  quantity: number;
  sugarLevel?: string;
  iceLevel?: string;
  itemNote?: string;
}

export interface OrderDetail {
  id: number;
  orderCode: string;
  customerName: string;
  orderType: OrderType;
  orderSource: OrderSource;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  notes: string | null;
  createdAt: string;
  table?: {
    id: number;
    number: string;
    label: string;
  } | null;
  items: {
    id: number;
    quantity: number;
    unitPrice: number;
    subtotal: number;
    sugarLevel: string | null;
    iceLevel: string | null;
    itemNote: string | null;
    menu: {
      name: string;
      imageUrl: string | null;
    };
  }[];
}