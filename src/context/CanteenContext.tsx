import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_CART,
  INITIAL_HISTORY,
  INITIAL_MENU,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_SLOTS,
} from '../data/initialData';
import {
  CanteenNotification,
  CanteenOrder,
  DayKey,
  DietType,
  FoodCategory,
  MenuItem,
  OrderHistoryEntry,
  OrderItemLine,
  PickupSlot,
  TabId,
} from '../types/canteen';

const STORAGE_KEY = 'tiu_smart_canteen_state_v1';

interface PersistedState {
  menu: MenuItem[];
  slots: PickupSlot[];
  orders: CanteenOrder[];
  history: OrderHistoryEntry[];
  cart: Record<number, number>;
  reservedSlotId: string | null;
  selectedSlotId: string;
  selectedDay: DayKey;
  taxEnabled: boolean;
  myToken: string;
  dailySales: number;
  ordersServed: number;
  kitchenOpen: boolean;
  campusBlock: string;
  notifications: CanteenNotification[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.menu) && Array.isArray(parsed.slots) && Array.isArray(parsed.orders)) {
        return {
          menu: parsed.menu,
          slots: parsed.slots,
          orders: parsed.orders,
          history: parsed.history || INITIAL_HISTORY,
          cart: parsed.cart || INITIAL_CART,
          reservedSlotId: parsed.reservedSlotId ?? null,
          selectedSlotId: parsed.selectedSlotId || 'slot-5',
          selectedDay: parsed.selectedDay || 'today',
          taxEnabled: Boolean(parsed.taxEnabled),
          myToken: parsed.myToken || 'TIU-104',
          dailySales: typeof parsed.dailySales === 'number' ? parsed.dailySales : 12480,
          ordersServed: typeof parsed.ordersServed === 'number' ? parsed.ordersServed : 142,
          kitchenOpen: parsed.kitchenOpen !== undefined ? parsed.kitchenOpen : true,
          campusBlock: parsed.campusBlock || 'Main Campus Canteen',
          notifications: parsed.notifications || INITIAL_NOTIFICATIONS,
        };
      }
    }
  } catch {
    // Ignore storage read errors
  }

  return {
    menu: INITIAL_MENU,
    slots: INITIAL_SLOTS,
    orders: INITIAL_ORDERS,
    history: INITIAL_HISTORY,
    cart: INITIAL_CART,
    reservedSlotId: null,
    selectedSlotId: 'slot-5',
    selectedDay: 'today',
    taxEnabled: false,
    myToken: 'TIU-104',
    dailySales: 12480,
    ordersServed: 142,
    kitchenOpen: true,
    campusBlock: 'Main Campus Canteen',
    notifications: INITIAL_NOTIFICATIONS,
  };
}

export interface CartItemDetail extends MenuItem {
  qty: number;
  lineTotal: number;
}

interface CanteenContextValue {
  tab: TabId;
  setTab: (tab: TabId) => void;
  menu: MenuItem[];
  slots: PickupSlot[];
  orders: CanteenOrder[];
  history: OrderHistoryEntry[];
  cart: Record<number, number>;
  cartItems: CartItemDetail[];
  cartCount: number;
  subtotal: number;
  taxEnabled: boolean;
  setTaxEnabled: (v: boolean) => void;
  taxAmount: number;
  grandTotal: number;
  estOrderPrepMins: number;
  reservedSlotId: string | null;
  reservedSlot: PickupSlot | null;
  selectedSlotId: string;
  setSelectedSlotId: (id: string) => void;
  selectedSlot: PickupSlot | null;
  selectedDay: DayKey;
  setSelectedDay: (day: DayKey) => void;
  slotNotice: string;
  myToken: string;
  setMyToken: (token: string) => void;
  myOrder: CanteenOrder | null;
  myOrderPosition: number;
  estWaitMins: number;
  dailySales: number;
  ordersServed: number;
  kitchenOpen: boolean;
  setKitchenOpen: (open: boolean) => void;
  campusBlock: string;
  setCampusBlock: (block: string) => void;
  notifications: CanteenNotification[];
  unreadNotifCount: number;
  markAllNotificationsRead: () => void;
  toast: string;
  clearToast: () => void;
  showToast: (msg: string) => void;
  adminAuthed: boolean;
  loginAdmin: (pin: string) => boolean;
  quickDemoAdminLogin: () => void;
  logoutAdmin: () => void;
  updateCart: (menuId: number, delta: number) => void;
  setCartQty: (menuId: number, qty: number) => void;
  clearCart: () => void;
  reserveSlot: (slotId: string) => boolean;
  releaseSlot: () => void;
  placeOrder: (studentName: string, paymentMethod: 'UPI' | 'Counter') => boolean;
  advanceOrderStatus: (orderId: string) => void;
  addMenuItem: (payload: {
    name: string;
    price: number;
    category: FoodCategory;
    diet: DietType;
    prepMins: number;
  }) => void;
  updateMenuItemPrice: (id: number, delta: number) => void;
  toggleMenuItemAvailability: (id: number) => void;
  updateMenuItemStock: (id: number, delta: number) => void;
  deleteMenuItem: (id: number) => void;
  clearUnavailableItems: () => void;
  updateSlotMax: (slotId: string, delta: number) => void;
  toggleSlotOpen: (slotId: string) => void;
  addCustomSlot: (time: string, label: string, max: number) => void;
  resetDemo: () => void;
}

const CanteenContext = createContext<CanteenContextValue | null>(null);

export function CanteenProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => loadInitialState(), []);

  const [tab, setTab] = useState<TabId>('home');
  const [menu, setMenu] = useState<MenuItem[]>(initial.menu);
  const [slots, setSlots] = useState<PickupSlot[]>(initial.slots);
  const [orders, setOrders] = useState<CanteenOrder[]>(initial.orders);
  const [history, setHistory] = useState<OrderHistoryEntry[]>(initial.history);
  const [cart, setCart] = useState<Record<number, number>>(initial.cart);
  const [reservedSlotId, setReservedSlotId] = useState<string | null>(initial.reservedSlotId);
  const [selectedSlotId, setSelectedSlotId] = useState<string>(initial.selectedSlotId);
  const [selectedDay, setSelectedDay] = useState<DayKey>(initial.selectedDay);
  const [slotNotice, setSlotNotice] = useState<string>('');
  const [taxEnabled, setTaxEnabled] = useState<boolean>(initial.taxEnabled);
  const [myToken, setMyToken] = useState<string>(initial.myToken);
  const [dailySales, setDailySales] = useState<number>(initial.dailySales);
  const [ordersServed, setOrdersServed] = useState<number>(initial.ordersServed);
  const [kitchenOpen, setKitchenOpen] = useState<boolean>(initial.kitchenOpen);
  const [campusBlock, setCampusBlock] = useState<string>(initial.campusBlock);
  const [notifications, setNotifications] = useState<CanteenNotification[]>(initial.notifications);
  const [adminAuthed, setAdminAuthed] = useState<boolean>(false);
  const [toast, setToast] = useState<string>('');

  useEffect(() => {
    try {
      const payload: PersistedState = {
        menu,
        slots,
        orders,
        history,
        cart,
        reservedSlotId,
        selectedSlotId,
        selectedDay,
        taxEnabled,
        myToken,
        dailySales,
        ordersServed,
        kitchenOpen,
        campusBlock,
        notifications,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage write errors
    }
  }, [
    menu,
    slots,
    orders,
    history,
    cart,
    reservedSlotId,
    selectedSlotId,
    selectedDay,
    taxEnabled,
    myToken,
    dailySales,
    ordersServed,
    kitchenOpen,
    campusBlock,
    notifications,
  ]);

  function showToast(msg: string) {
    setToast(msg);
  }

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const cartItems = useMemo<CartItemDetail[]>(() => {
    return Object.entries(cart)
      .map(([idStr, qty]) => {
        const item = menu.find((m) => m.id === Number(idStr));
        if (!item || qty <= 0) return null;
        return { ...item, qty, lineTotal: item.price * qty };
      })
      .filter((x): x is CartItemDetail => x !== null);
  }, [cart, menu]);

  const cartCount = useMemo(() => cartItems.reduce((sum, i) => sum + i.qty, 0), [cartItems]);
  const subtotal = useMemo(() => cartItems.reduce((sum, i) => sum + i.lineTotal, 0), [cartItems]);
  const taxAmount = taxEnabled ? Math.round(subtotal * 0.05) : 0;
  const grandTotal = subtotal + taxAmount;
  const estOrderPrepMins = useMemo(() => {
    if (cartItems.length === 0) return 0;
    return Math.max(...cartItems.map((i) => i.prepMins));
  }, [cartItems]);

  const reservedSlot = useMemo(
    () => slots.find((s) => s.id === reservedSlotId) || null,
    [slots, reservedSlotId]
  );

  const selectedSlot = useMemo(
    () => slots.find((s) => s.id === selectedSlotId) || slots[0] || null,
    [slots, selectedSlotId]
  );

  const myOrderIndex = useMemo(() => orders.findIndex((o) => o.id === myToken), [orders, myToken]);
  const myOrder = myOrderIndex >= 0 ? orders[myOrderIndex] : orders[0] || null;
  const myOrderPosition = myOrderIndex >= 0 ? myOrderIndex + 1 : orders.length > 0 ? 1 : 0;
  const estWaitMins = myOrder
    ? myOrder.status === 'Ready'
      ? 0
      : Math.max(2, myOrderPosition * 3 + Math.round(myOrder.prepMins / 2))
    : 5;

  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  function addNotification(n: Omit<CanteenNotification, 'id' | 'time' | 'read'>) {
    const now = new Date().toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    });
    setNotifications((prev) => [
      {
        ...n,
        id: 'notif-' + Date.now(),
        time: now,
        read: false,
      },
      ...prev,
    ]);
  }

  function markAllNotificationsRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  function updateCart(menuId: number, delta: number) {
    const item = menu.find((m) => m.id === menuId);
    if (!item) return;
    if (delta > 0 && !item.available) {
      showToast(`${item.name} is currently out of stock.`);
      return;
    }
    setCart((prev) => {
      const nextQty = (prev[menuId] || 0) + delta;
      const copy = { ...prev };
      if (nextQty <= 0) {
        delete copy[menuId];
      } else {
        copy[menuId] = nextQty;
      }
      return copy;
    });
  }

  function setCartQty(menuId: number, qty: number) {
    const item = menu.find((m) => m.id === menuId);
    if (!item) return;
    setCart((prev) => {
      const copy = { ...prev };
      if (qty <= 0) delete copy[menuId];
      else copy[menuId] = qty;
      return copy;
    });
  }

  function clearCart() {
    setCart({});
    showToast('Cleared all items from your bill.');
  }

  function reserveSlot(slotId: string): boolean {
    if (reservedSlotId && reservedSlotId !== slotId) {
      const current = slots.find((s) => s.id === reservedSlotId);
      setSlotNotice(
        `Double booking prevented: Release your current slot (${current ? current.time : ''}) before choosing another.`
      );
      showToast('Release your current slot before picking a new one.');
      return false;
    }
    if (reservedSlotId === slotId) {
      setSlotNotice('This pickup slot is already reserved for your order.');
      return true;
    }
    const target = slots.find((s) => s.id === slotId);
    if (!target || !target.isOpen || target.booked >= target.max) {
      setSlotNotice('This slot is full or closed. Overbooking is blocked.');
      showToast('Selected slot is full. Please choose another break window.');
      return false;
    }
    setSlots((prev) =>
      prev.map((s) => (s.id === slotId ? { ...s, booked: s.booked + 1 } : s))
    );
    setReservedSlotId(slotId);
    setSelectedSlotId(slotId);
    setSlotNotice(`Reserved ${target.time} · Remaining capacity updated.`);
    showToast(`Pickup slot ${target.time} reserved!`);
    return true;
  }

  function releaseSlot() {
    if (!reservedSlotId) return;
    setSlots((prev) =>
      prev.map((s) =>
        s.id === reservedSlotId ? { ...s, booked: Math.max(0, s.booked - 1) } : s
      )
    );
    setReservedSlotId(null);
    setSlotNotice('Slot reservation released. You can now pick another break slot.');
    showToast('Pickup slot released.');
  }

  function placeOrder(studentName: string, paymentMethod: 'UPI' | 'Counter'): boolean {
    if (!kitchenOpen) {
      showToast('Canteen kitchen is currently closed for orders.');
      return false;
    }
    if (cartItems.length === 0) {
      showToast('Add at least one item before placing an order.');
      return false;
    }
    const cleanName = studentName.trim();
    if (!cleanName) {
      showToast('Please enter your name or TIU roll number.');
      return false;
    }

    // Determine pickup slot
    let slotToUse = reservedSlot || selectedSlot;
    if (!slotToUse || slotToUse.booked >= slotToUse.max || !slotToUse.isOpen) {
      const firstAvail = slots.find((s) => s.day === 'today' && s.isOpen && s.booked < s.max);
      if (!firstAvail) {
        showToast('All pickup slots are currently full.');
        return false;
      }
      slotToUse = firstAvail;
    }

    if (!reservedSlotId && slotToUse) {
      const targetId = slotToUse.id;
      setSlots((prev) =>
        prev.map((s) =>
          s.id === targetId && s.booked < s.max ? { ...s, booked: s.booked + 1 } : s
        )
      );
      setReservedSlotId(targetId);
    }

    const existingNums = [
      ...orders.map((o) => parseInt(o.id.replace(/\D/g, ''), 10) || 100),
      ...history.map((h) => parseInt(h.id.replace(/\D/g, ''), 10) || 100),
    ];
    const nextNum = Math.max(107, ...existingNums) + 1;
    const token = `TIU-${nextNum}`;
    const itemsSummary = cartItems.map((i) => `${i.name} ×${i.qty}`).join(', ');
    const lineItems: OrderItemLine[] = cartItems.map((i) => ({
      menuId: i.id,
      name: i.name,
      qty: i.qty,
      price: i.price,
    }));

    const hasHotFood = cartItems.some(
      (i) => i.category === 'Fast Food' || i.category === 'Meals' || i.category === 'Breakfast'
    );
    const counter = hasHotFood ? 'Counter 2' : 'Counter 1';
    const prepMins = Math.max(3, estOrderPrepMins);

    const newOrder: CanteenOrder = {
      id: token,
      student: cleanName,
      itemsSummary,
      items: lineItems,
      total: grandTotal,
      slotId: slotToUse.id,
      slotTime: slotToUse.time,
      counter,
      status: 'Placed',
      prepMins,
      paymentMethod,
      createdAt: new Date().toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
      }),
    };

    // Deduct menu stock safely
    setMenu((prev) =>
      prev.map((m) => {
        const ordered = cart[m.id] || 0;
        if (ordered <= 0) return m;
        const nextStock = Math.max(0, m.stock - ordered);
        return {
          ...m,
          stock: nextStock,
          available: nextStock > 0 ? m.available : false,
        };
      })
    );

    setOrders((prev) => [...prev, newOrder]);
    setMyToken(token);
    setCart({});
    addNotification({
      title: `Order #${token} Confirmed`,
      message: `${itemsSummary} queued for ${slotToUse.time} at ${counter}.`,
      tone: 'info',
    });
    showToast(`Order #${token} placed! Track your live queue token.`);
    setTab('queue');
    return true;
  }

  function advanceOrderStatus(orderId: string) {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;

    if (target.status === 'Placed') {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'Preparing' } : o))
      );
      showToast(`Order #${orderId} is now preparing.`);
    } else if (target.status === 'Preparing') {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'Ready', prepMins: 0 } : o))
      );
      addNotification({
        title: `Order #${orderId} Ready for Pickup!`,
        message: `Collect ${target.itemsSummary} at ${target.counter}.`,
        tone: 'success',
      });
      showToast(`Order #${orderId} marked Ready for collection!`);
    } else if (target.status === 'Ready') {
      setDailySales((s) => s + target.total);
      setOrdersServed((c) => c + 1);
      const todayLabel = new Date().toLocaleDateString('en-IN', {
        month: 'short',
        day: 'numeric',
      });
      setHistory((prev) => [
        {
          id: target.id,
          date: todayLabel,
          itemsSummary: target.itemsSummary,
          total: target.total,
          slotTime: target.slotTime,
        },
        ...prev,
      ]);
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      showToast(`Order #${orderId} completed · ₹${target.total} added to Daily Sales.`);
    }
  }

  function addMenuItem(payload: {
    name: string;
    price: number;
    category: FoodCategory;
    diet: DietType;
    prepMins: number;
  }) {
    const nextId = Math.max(0, ...menu.map((m) => m.id)) + 1;
    const defaultImgMap: Record<FoodCategory, string> = {
      Breakfast: '/src/assets/images/canteen_paneer_roll_1797452913365.jpg',
      Snacks: '/src/assets/images/canteen_samosa_chai_1797452912758.jpg',
      'Fast Food': '/src/assets/images/canteen_veg_burger_1797452913047.jpg',
      Meals: '/src/assets/images/canteen_veg_thali_1797452914576.jpg',
      Beverages: '/src/assets/images/canteen_cold_coffee_1797452914515.jpg',
    };
    const counter =
      payload.category === 'Beverages' || payload.category === 'Snacks'
        ? 'Counter 1 · Beverages & Snacks'
        : 'Counter 2 · Hot Food';

    const created: MenuItem = {
      id: nextId,
      name: payload.name.trim(),
      category: payload.category,
      price: payload.price,
      diet: payload.diet,
      available: true,
      stock: 12,
      prepMins: payload.prepMins,
      bestSeller: false,
      counter,
      img: defaultImgMap[payload.category],
    };
    setMenu((prev) => [created, ...prev]);
    showToast(`Added "${created.name}" (₹${created.price}) to live menu.`);
  }

  function updateMenuItemPrice(id: number, delta: number) {
    setMenu((prev) =>
      prev.map((m) => (m.id === id ? { ...m, price: Math.max(5, m.price + delta) } : m))
    );
  }

  function toggleMenuItemAvailability(id: number) {
    setMenu((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const nextAvail = !m.available;
        return {
          ...m,
          available: nextAvail,
          stock: nextAvail && m.stock === 0 ? 10 : m.stock,
        };
      })
    );
  }

  function updateMenuItemStock(id: number, delta: number) {
    setMenu((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const nextStock = Math.max(0, m.stock + delta);
        return {
          ...m,
          stock: nextStock,
          available: nextStock > 0,
        };
      })
    );
  }

  function deleteMenuItem(id: number) {
    setMenu((prev) => prev.filter((m) => m.id !== id));
    setCart((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    showToast('Removed food item from menu.');
  }

  function clearUnavailableItems() {
    setMenu((prev) => prev.filter((m) => m.available));
    showToast('Removed all out-of-stock items from menu.');
  }

  function updateSlotMax(slotId: string, delta: number) {
    setSlots((prev) =>
      prev.map((s) => {
        if (s.id !== slotId) return s;
        const nextMax = Math.max(s.booked, Math.max(5, s.max + delta));
        return { ...s, max: nextMax };
      })
    );
  }

  function toggleSlotOpen(slotId: string) {
    setSlots((prev) =>
      prev.map((s) => (s.id === slotId ? { ...s, isOpen: !s.isOpen } : s))
    );
  }

  function addCustomSlot(time: string, label: string, max: number) {
    const newSlot: PickupSlot = {
      id: 'slot-' + Date.now(),
      day: 'today',
      time: time.trim(),
      label: label.trim() || 'Break Pickup Window',
      max: Math.max(5, max),
      booked: 0,
      isOpen: true,
    };
    setSlots((prev) => [...prev, newSlot]);
    showToast(`Added break slot ${newSlot.time}.`);
  }

  function loginAdmin(pin: string): boolean {
    if (pin.trim() === '1234') {
      setAdminAuthed(true);
      showToast('Signed in to Canteen Operator Admin.');
      return true;
    }
    return false;
  }

  function quickDemoAdminLogin() {
    setAdminAuthed(true);
    showToast('Signed in with Operator Demo Access.');
  }

  function logoutAdmin() {
    setAdminAuthed(false);
    showToast('Signed out from Operator Admin.');
  }

  function resetDemo() {
    localStorage.removeItem(STORAGE_KEY);
    setMenu(INITIAL_MENU);
    setSlots(INITIAL_SLOTS);
    setOrders(INITIAL_ORDERS);
    setHistory(INITIAL_HISTORY);
    setCart(INITIAL_CART);
    setReservedSlotId(null);
    setSelectedSlotId('slot-5');
    setSelectedDay('today');
    setSlotNotice('');
    setTaxEnabled(false);
    setMyToken('TIU-104');
    setDailySales(12480);
    setOrdersServed(142);
    setKitchenOpen(true);
    setCampusBlock('Main Campus Canteen');
    setNotifications(INITIAL_NOTIFICATIONS);
    showToast('Demo data reset to defaults.');
  }

  return (
    <CanteenContext.Provider
      value={{
        tab,
        setTab,
        menu,
        slots,
        orders,
        history,
        cart,
        cartItems,
        cartCount,
        subtotal,
        taxEnabled,
        setTaxEnabled,
        taxAmount,
        grandTotal,
        estOrderPrepMins,
        reservedSlotId,
        reservedSlot,
        selectedSlotId,
        setSelectedSlotId,
        selectedSlot,
        selectedDay,
        setSelectedDay,
        slotNotice,
        myToken,
        setMyToken,
        myOrder,
        myOrderPosition,
        estWaitMins,
        dailySales,
        ordersServed,
        kitchenOpen,
        setKitchenOpen,
        campusBlock,
        setCampusBlock,
        notifications,
        unreadNotifCount,
        markAllNotificationsRead,
        toast,
        clearToast: () => setToast(''),
        showToast,
        adminAuthed,
        loginAdmin,
        quickDemoAdminLogin,
        logoutAdmin,
        updateCart,
        setCartQty,
        clearCart,
        reserveSlot,
        releaseSlot,
        placeOrder,
        advanceOrderStatus,
        addMenuItem,
        updateMenuItemPrice,
        toggleMenuItemAvailability,
        updateMenuItemStock,
        deleteMenuItem,
        clearUnavailableItems,
        updateSlotMax,
        toggleSlotOpen,
        addCustomSlot,
        resetDemo,
      }}
    >
      {children}
    </CanteenContext.Provider>
  );
}

export function useCanteen(): CanteenContextValue {
  const ctx = useContext(CanteenContext);
  if (!ctx) {
    throw new Error('useCanteen must be used inside CanteenProvider');
  }
  return ctx;
}
