export type TabId = 'home' | 'menu' | 'slots' | 'queue' | 'bill' | 'account' | 'admin';

export type AdminSectionId = 'overview' | 'orders' | 'students' | 'menu' | 'slots';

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
  studentCollegeId?: string;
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

export interface QueueBoardEntry {
  id: string;
  position: number;
  slotTime: string;
  counter: string;
  status: OrderStatus;
  prepMins: number;
  isMine: boolean;
}

export interface OrderHistoryEntry {
  id: string;
  date: string;
  itemsSummary: string;
  total: number;
  slotTime: string;
  studentCollegeId?: string;
}

export interface CanteenNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  tone: 'info' | 'success' | 'warning';
  recipientCollegeId?: string | 'ALL' | 'ADMIN';
}

export interface StudentUser {
  role: 'student';
  collegeId: string;
  canonicalId: string;
  name: string;
  department: string;
  batch: string;
  mustChangePassword: boolean;
  reservedSlotId: string | null;
}

export interface AdminUser {
  role: 'admin';
  username: string;
  displayName: string;
}

export type AuthUser = StudentUser | AdminUser;

export interface AuthStatus {
  adminInitialized: boolean;
  defaultPasswordConfigured: boolean;
  envAdminActive: boolean;
}

export interface StudentRosterRecord {
  collegeId: string;
  canonicalId: string;
  name: string;
  department: string;
  batch: string;
  mustChangePassword: boolean;
  passwordUpdatedAt: string | null;
  createdAt: string;
}

export interface CanteenStateResponse {
  role: 'student' | 'admin';
  menu: MenuItem[];
  slots: PickupSlot[];
  kitchenOpen: boolean;
  campusBlock: string;
  notifications: CanteenNotification[];
  orders: CanteenOrder[];
  queueBoard: QueueBoardEntry[];
  history: OrderHistoryEntry[];
  reservedSlotId: string | null;
  dailySales?: number;
  ordersServed?: number;
  students?: StudentRosterRecord[];
  defaultPasswordConfigured?: boolean;
}
