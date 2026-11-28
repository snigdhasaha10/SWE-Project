/** Shared TypeScript types used by the database layer and the screens. */

export type UserRole = 'customer' | 'employee';

export interface Customer {
  id: number;
  fullName: string;
  phone: string;
  createdAt: number;
}

export interface Employee {
  id: number;
  fullName: string;
  phone: string;
  role: string;
  createdAt: number;
}

export type SizeCode = 'S' | 'M' | 'L' | 'XL';

export interface PizzaSize {
  id: number;
  pizzaId: number;
  sizeCode: SizeCode;
  label: string;
  diameterInches: number;
  price: number;
  isAvailable: boolean;
}

export type PizzaCategory = 'Classic' | 'Chicken' | 'Veggie' | 'Specialty';

export interface Pizza {
  id: number;
  name: string;
  description: string;
  category: PizzaCategory;
  imageKey: string;
  imageUrl: string | null;
  isAvailable: boolean;
  isFeatured: boolean;
  isVeg: boolean;
  isSpicy: boolean;
  sortOrder: number;
  sizes: PizzaSize[];
  averageRating: number | null;
  reviewCount: number;
  orderedCount: number;
}

export interface CartLine {
  id: number;
  customerId: number;
  pizzaId: number;
  pizzaSizeId: number;
  pizzaName: string;
  imageKey: string;
  imageUrl: string | null;
  sizeCode: SizeCode;
  sizeLabel: string;
  diameterInches: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  /** false when the pizza or this size was switched off by staff after it was added */
  isAvailable: boolean;
}

export const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready for Pickup',
  'Completed',
  'Cancelled',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderItem {
  id: number;
  orderId: number;
  pizzaId: number | null;
  pizzaName: string;
  sizeLabel: string;
  diameterInches: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderStatusChange {
  id: number;
  orderId: number;
  status: OrderStatus;
  changedAt: number;
  changedByLabel: string;
}

export interface OrderSummary {
  id: number;
  orderCode: string;
  customerId: number;
  customerName: string;
  customerPhone: string;
  status: OrderStatus;
  paymentMethod: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  note: string | null;
  orderDate: string; // YYYY-MM-DD (device local date)
  orderTime: string; // HH:mm:ss (device local time)
  createdAt: number; // epoch milliseconds
  updatedAt: number;
  handledByName: string | null;
  items: OrderItem[];
}

export interface OrderDetail extends OrderSummary {
  history: OrderStatusChange[];
}

export interface OrderStats {
  total: number;
  pending: number;
  confirmed: number;
  preparing: number;
  ready: number;
  completed: number;
  cancelled: number;
  todayCount: number;
  todayRevenue: number;
}

export interface Review {
  id: number;
  customerId: number;
  customerName: string;
  pizzaId: number;
  pizzaName: string;
  rating: number;
  comment: string;
  createdAt: number;
}

export interface RatingSummary {
  pizzaId: number;
  pizzaName: string;
  averageRating: number | null;
  reviewCount: number;
}

export interface ReviewEligibility {
  hasPurchased: boolean;
  alreadyReviewed: boolean;
}

export interface PizzaInput {
  name: string;
  description: string;
  category: PizzaCategory;
  imageKey: string;
  imageUrl: string | null;
  isAvailable: boolean;
  isFeatured: boolean;
  isVeg: boolean;
  isSpicy: boolean;
  sizes: { sizeCode: SizeCode; price: number; isAvailable: boolean }[];
}
