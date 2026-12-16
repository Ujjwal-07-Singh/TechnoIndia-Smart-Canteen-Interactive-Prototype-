export type TabId = 'home' | 'menu' | 'slots' | 'queue' | 'bill' | 'admin';

export type FoodCategory = 'Breakfast' | 'Snacks' | 'Fast Food' | 'Meals' | 'Beverages';

export type DietType = 'veg' | 'non-veg';

export type OrderStatus = 'Placed' | 'Preparing' | 'Ready' | 'Delivered';

export type DayKey = 'today' | 'tomorrow' | 'thursday' | 'friday';

export interface MenuItem {
  id: number;
  name: string;
  category: FoodCategory;
  price: number;
  diet: DietType;
  available: boolean;
  stock: number;
  prepMins: number;
  bestSeller: boolean;
  tag?: string;
  counter: string;
  img: string;
}

export interface PickupSlot {
  id: string;
  day: DayKey;
  time: string;
  label: string;
  max: number;
  booked: number;
  isOpen: boolean;
}

export interface OrderItemLine {
  menuId: number;
  name: string;
  qty: number;
  price: number;
}

export interface CanteenOrder {
  id: string;
  student: string;
  itemsSummary: string;
  items: OrderItemLine[];
  total: number;
  slotId: string;
  slotTime: string;
  counter: string;
  status: OrderStatus;
  prepMins: number;
  paymentMethod: 'UPI' | 'Counter';
  createdAt: string;
}

export interface OrderHistoryEntry {
  id: string;
  date: string;
  itemsSummary: string;
  total: number;
  slotTime: string;
}

export interface CanteenNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  tone: 'info' | 'success' | 'warning';
}
