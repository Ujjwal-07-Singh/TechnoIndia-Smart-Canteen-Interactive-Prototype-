import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, ApiError, setAuthToken } from '../lib/api';
import {
  AuthStatus,
  AuthUser,
  CanteenNotification,
  CanteenOrder,
  CanteenStateResponse,
  DayKey,
  DietType,
  FoodCategory,
  MenuItem,
  OrderHistoryEntry,
  PickupSlot,
  QueueBoardEntry,
  StudentRosterRecord,
  TabId,
} from '../types/canteen';

export interface CartItemDetail extends MenuItem {
  qty: number;
  lineTotal: number;
}

interface CanteenContextValue {
  // Auth & Session
  authStatus: AuthStatus | null;
  authReady: boolean;
  user: AuthUser | null;
  mustChangePassword: boolean;
  refreshAuthStatus: () => Promise<void>;
  loginStudent: (collegeId: string, password: string) => Promise<{ mustChangePassword: boolean }>;
  loginAdmin: (username: string, password: string) => Promise<void>;
  setupAdmin: (payload: {
    username: string;
    displayName: string;
    adminPassword: string;
    defaultStudentPassword: string;
  }) => Promise<void>;
  setStudentPassword: (newPassword: string, currentPassword?: string) => Promise<void>;
  logout: () => Promise<void>;

  // Navigation
  tab: TabId;
  setTab: (tab: TabId) => void;

  // Shared Canteen Data
  loadingState: boolean;
  menu: MenuItem[];
  slots: PickupSlot[];
  orders: CanteenOrder[];
  queueBoard: QueueBoardEntry[];
  history: OrderHistoryEntry[];
  students: StudentRosterRecord[];
  defaultPasswordConfigured: boolean;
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
  setKitchenOpen: (open: boolean) => Promise<void>;
  campusBlock: string;
  setCampusBlock: (block: string) => Promise<void>;
  notifications: CanteenNotification[];
  unreadNotifCount: number;
  markAllNotificationsRead: () => Promise<void>;
  toast: string;
  clearToast: () => void;
  showToast: (msg: string) => void;

  // Student Actions
  updateCart: (menuId: number, delta: number) => void;
  setCartQty: (menuId: number, qty: number) => void;
  clearCart: () => void;
  reserveSlot: (slotId: string) => Promise<boolean>;
  releaseSlot: () => Promise<void>;
  placeOrder: (paymentMethod: 'UPI' | 'Counter') => Promise<boolean>;

  // Admin Actions
  refreshState: () => Promise<void>;
  advanceOrderStatus: (orderId: string) => Promise<void>;
  addMenuItem: (payload: {
    name: string;
    price: number;
    category: FoodCategory;
    diet: DietType;
    prepMins: number;
  }) => Promise<boolean>;
  updateMenuItemPrice: (id: number, delta: number) => Promise<void>;
  toggleMenuItemAvailability: (id: number) => Promise<void>;
  updateMenuItemStock: (id: number, delta: number) => Promise<void>;
  deleteMenuItem: (id: number) => Promise<void>;
  clearUnavailableItems: () => Promise<void>;
  updateSlotMax: (slotId: string, delta: number) => Promise<void>;
  toggleSlotOpen: (slotId: string) => Promise<void>;
  addCustomSlot: (time: string, label: string, max: number) => Promise<boolean>;
  addStudent: (payload: {
    collegeId: string;
    name: string;
    department: string;
    batch: string;
  }) => Promise<boolean>;
  resetStudentPassword: (canonicalId: string, name: string) => Promise<void>;
  removeStudent: (canonicalId: string, name: string) => Promise<void>;
  updateDefaultStudentPassword: (password: string) => Promise<boolean>;
}

const CanteenContext = createContext<CanteenContextValue | null>(null);

export function CanteenProvider({ children }: { children: React.ReactNode }) {
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [mustChangePassword, setMustChangePassword] = useState(false);

  const [tab, setTab] = useState<TabId>('home');
  const [loadingState, setLoadingState] = useState(false);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [slots, setSlots] = useState<PickupSlot[]>([]);
  const [orders, setOrders] = useState<CanteenOrder[]>([]);
  const [queueBoard, setQueueBoard] = useState<QueueBoardEntry[]>([]);
  const [history, setHistory] = useState<OrderHistoryEntry[]>([]);
  const [students, setStudents] = useState<StudentRosterRecord[]>([]);
  const [defaultPasswordConfigured, setDefaultPasswordConfigured] = useState(false);

  const [cart, setCart] = useState<Record<number, number>>({});
  const [reservedSlotId, setReservedSlotId] = useState<string | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string>('slot-5');
  const [selectedDay, setSelectedDay] = useState<DayKey>('today');
  const [slotNotice, setSlotNotice] = useState<string>('');
  const [taxEnabled, setTaxEnabled] = useState<boolean>(false);
  const [myToken, setMyToken] = useState<string>('');
  const [dailySales, setDailySales] = useState<number>(0);
  const [ordersServed, setOrdersServed] = useState<number>(0);
  const [kitchenOpen, setKitchenOpenState] = useState<boolean>(true);
  const [campusBlock, setCampusBlockState] = useState<string>('Main Campus Canteen');
  const [notifications, setNotifications] = useState<CanteenNotification[]>([]);
  const [toast, setToast] = useState<string>('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const clearSessionState = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setMustChangePassword(false);
    setMenu([]);
    setSlots([]);
    setOrders([]);
    setQueueBoard([]);
    setHistory([]);
    setStudents([]);
    setCart({});
    setReservedSlotId(null);
    setSlotNotice('');
    setMyToken('');
    setNotifications([]);
    setTab('home');
  }, []);

  const applyServerState = useCallback((data: CanteenStateResponse) => {
    setMenu(data.menu);
    setSlots(data.slots);
    setOrders(data.orders);
    setQueueBoard(data.queueBoard);
    setHistory(data.history);
    setKitchenOpenState(data.kitchenOpen);
    setCampusBlockState(data.campusBlock);
    setNotifications(data.notifications);
    setReservedSlotId(data.reservedSlotId);

    if (typeof data.dailySales === 'number') {
      setDailySales(data.dailySales);
    }
    if (typeof data.ordersServed === 'number') {
      setOrdersServed(data.ordersServed);
    }
    if (Array.isArray(data.students)) {
      setStudents(data.students);
    }
    if (typeof data.defaultPasswordConfigured === 'boolean') {
      setDefaultPasswordConfigured(data.defaultPasswordConfigured);
    }

    setSelectedSlotId((prev) => {
      if (data.slots.some((s) => s.id === prev)) return prev;
      const openToday = data.slots.find((s) => s.day === 'today' && s.isOpen && s.booked < s.max);
      return openToday?.id || data.slots[0]?.id || 'slot-5';
    });

    if (data.role === 'student' && data.orders.length > 0) {
      setMyToken((prev) => {
        if (prev && data.orders.some((o) => o.id === prev)) return prev;
        return data.orders[data.orders.length - 1].id;
      });
    }
  }, []);

  const refreshAuthStatus = useCallback(async () => {
    try {
      const status = await api.getAuthStatus();
      setAuthStatus(status);
      setDefaultPasswordConfigured(status.defaultPasswordConfigured);
    } catch {
      setAuthStatus({
        adminInitialized: false,
        defaultPasswordConfigured: false,
        envAdminActive: false,
      });
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    refreshAuthStatus();
  }, [refreshAuthStatus]);

  const handleApiError = useCallback(
    (err: unknown, fallback: string) => {
      if (err instanceof ApiError && err.status === 401) {
        clearSessionState();
        showToast('Your session expired. Please sign in again.');
        return;
      }
      const msg = err instanceof Error ? err.message : fallback;
      showToast(msg);
    },
    [clearSessionState, showToast]
  );

  const refreshState = useCallback(async () => {
    if (!user || mustChangePassword) return;
    try {
      const state = await api.getState();
      applyServerState(state);
    } catch (err) {
      handleApiError(err, 'Unable to refresh canteen data.');
    }
  }, [user, mustChangePassword, applyServerState, handleApiError]);

  // Initial state load & lightweight live polling when authenticated with full scope
  useEffect(() => {
    if (!user || mustChangePassword) return;
    let active = true;
    setLoadingState(true);
    api
      .getState()
      .then((state) => {
        if (active) applyServerState(state);
      })
      .catch((err) => {
        if (active) handleApiError(err, 'Unable to load canteen data.');
      })
      .finally(() => {
        if (active) setLoadingState(false);
      });

    const interval = setInterval(() => {
      api
        .getState()
        .then((state) => {
          if (active) applyServerState(state);
        })
        .catch(() => {
          // Ignore transient polling failures
        });
    }, 10000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [user, mustChangePassword, applyServerState, handleApiError]);

  // --- Auth Flows ---
  const loginStudent = useCallback(async (collegeId: string, password: string) => {
    const res = await api.loginStudent({ collegeId, password });
    setAuthToken(res.token);
    setUser(res.user);
    setMustChangePassword(res.mustChangePassword);
    setCart({});
    setTab('home');
    if (res.mustChangePassword) {
      showToast('Verified! Please set your personal password to continue.');
    } else {
      showToast(`Welcome back, ${res.user.role === 'student' ? res.user.name : 'student'}.`);
    }
    return { mustChangePassword: res.mustChangePassword };
  }, [showToast]);

  const loginAdmin = useCallback(async (username: string, password: string) => {
    const res = await api.loginAdmin({ username, password });
    setAuthToken(res.token);
    setUser(res.user);
    setMustChangePassword(false);
    setCart({});
    setTab('admin');
    showToast('Signed in to Canteen Operator Admin.');
  }, [showToast]);

  const setupAdmin = useCallback(
    async (payload: {
      username: string;
      displayName: string;
      adminPassword: string;
      defaultStudentPassword: string;
    }) => {
      const res = await api.setupAdmin(payload);
      setAuthToken(res.token);
      setUser(res.user);
      setMustChangePassword(false);
      setCart({});
      setTab('admin');
      await refreshAuthStatus();
      showToast('Canteen Admin & default student password configured securely.');
    },
    [refreshAuthStatus, showToast]
  );

  const setStudentPassword = useCallback(
    async (newPassword: string, currentPassword?: string) => {
      const res = await api.setStudentPassword({ newPassword, currentPassword });
      setAuthToken(res.token);
      setUser(res.user);
      setMustChangePassword(false);
      showToast('Personal password saved! Your TIU account is now protected.');
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // Clear local session regardless
    }
    clearSessionState();
    await refreshAuthStatus();
    showToast('Signed out safely.');
  }, [clearSessionState, refreshAuthStatus, showToast]);

  // --- Derived Values ---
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

  const myOrder = useMemo(() => {
    if (orders.length === 0) return null;
    return orders.find((o) => o.id === myToken) || orders[orders.length - 1] || null;
  }, [orders, myToken]);

  const myBoardEntry = useMemo(
    () => (myOrder ? queueBoard.find((q) => q.id === myOrder.id) || null : null),
    [queueBoard, myOrder]
  );

  const myOrderPosition = myBoardEntry ? myBoardEntry.position : 0;
  const estWaitMins = myOrder
    ? myOrder.status === 'Ready'
      ? 0
      : Math.max(2, myOrderPosition * 3 + Math.round(myOrder.prepMins / 2))
    : Math.max(4, queueBoard.length * 3);

  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  // --- Notifications & Campus Counter ---
  const markAllNotificationsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await api.markNotificationsRead();
    } catch {
      // Non-critical
    }
  }, []);

  const setCampusBlock = useCallback(
    async (block: string) => {
      setCampusBlockState(block);
      if (user?.role === 'admin') {
        try {
          await api.updateCampusBlock(block);
        } catch (err) {
          handleApiError(err, 'Unable to update campus counter.');
        }
      }
    },
    [user, handleApiError]
  );

  // --- Student Cart Actions ---
  const updateCart = useCallback(
    (menuId: number, delta: number) => {
      const item = menu.find((m) => m.id === menuId);
      if (!item) return;
      if (delta > 0 && !item.available) {
        showToast(`${item.name} is currently out of stock.`);
        return;
      }
      setCart((prev) => {
        const nextQty = (prev[menuId] || 0) + delta;
        if (delta > 0 && nextQty > item.stock) {
          showToast(`Only ${item.stock} portion(s) of ${item.name} left.`);
          return prev;
        }
        const copy = { ...prev };
        if (nextQty <= 0) delete copy[menuId];
        else copy[menuId] = nextQty;
        return copy;
      });
    },
    [menu, showToast]
  );

  const setCartQty = useCallback(
    (menuId: number, qty: number) => {
      const item = menu.find((m) => m.id === menuId);
      if (!item) return;
      setCart((prev) => {
        const copy = { ...prev };
        if (qty <= 0) delete copy[menuId];
        else copy[menuId] = Math.min(qty, item.stock);
        return copy;
      });
    },
    [menu]
  );

  const clearCart = useCallback(() => {
    setCart({});
    showToast('Cleared all items from your bill.');
  }, [showToast]);

  // --- Student Slot & Order Actions ---
  const reserveSlot = useCallback(
    async (slotId: string) => {
      try {
        const state = await api.reserveSlot(slotId);
        applyServerState(state);
        setSelectedSlotId(slotId);
        const slot = state.slots.find((s) => s.id === slotId);
        setSlotNotice(`Reserved ${slot?.time || ''} · Remaining capacity updated.`);
        showToast(`Pickup slot ${slot?.time || ''} reserved!`);
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to reserve slot.';
        setSlotNotice(msg);
        handleApiError(err, msg);
        return false;
      }
    },
    [applyServerState, handleApiError, showToast]
  );

  const releaseSlot = useCallback(async () => {
    try {
      const state = await api.releaseSlot();
      applyServerState(state);
      setSlotNotice('Slot reservation released. You can now pick another break slot.');
      showToast('Pickup slot released.');
    } catch (err) {
      handleApiError(err, 'Unable to release slot.');
    }
  }, [applyServerState, handleApiError, showToast]);

  const placeOrder = useCallback(
    async (paymentMethod: 'UPI' | 'Counter') => {
      if (cartItems.length === 0) {
        showToast('Add at least one item before placing an order.');
        return false;
      }
      try {
        const res = await api.placeOrder({
          items: cartItems.map((i) => ({ menuId: i.id, qty: i.qty })),
          slotId: reservedSlotId || selectedSlotId,
          paymentMethod,
          taxEnabled,
        });
        applyServerState(res.state);
        setMyToken(res.order.id);
        setCart({});
        showToast(`Order #${res.order.id} placed! Track your live queue token.`);
        setTab('queue');
        return true;
      } catch (err) {
        handleApiError(err, 'Unable to place order.');
        return false;
      }
    },
    [cartItems, reservedSlotId, selectedSlotId, taxEnabled, applyServerState, handleApiError, showToast]
  );

  // --- Admin Actions ---
  const setKitchenOpen = useCallback(
    async (open: boolean) => {
      try {
        const res = await api.setKitchenOpen(open);
        applyServerState(res.state);
        showToast(open ? 'Kitchen is now accepting student orders.' : 'Kitchen paused.');
      } catch (err) {
        handleApiError(err, 'Unable to toggle kitchen status.');
      }
    },
    [applyServerState, handleApiError, showToast]
  );

  const advanceOrderStatus = useCallback(
    async (orderId: string) => {
      try {
        const res = await api.advanceOrder(orderId);
        applyServerState(res.state);
        showToast(res.message);
      } catch (err) {
        handleApiError(err, 'Unable to update order status.');
      }
    },
    [applyServerState, handleApiError, showToast]
  );

  const addMenuItem = useCallback(
    async (payload: {
      name: string;
      price: number;
      category: FoodCategory;
      diet: DietType;
      prepMins: number;
    }) => {
      try {
        const res = await api.addMenuItem(payload);
        applyServerState(res.state);
        showToast(`Added "${payload.name.trim()}" (₹${payload.price}) to live menu.`);
        return true;
      } catch (err) {
        handleApiError(err, 'Unable to add menu item.');
        return false;
      }
    },
    [applyServerState, handleApiError, showToast]
  );

  const updateMenuItemPrice = useCallback(
    async (id: number, delta: number) => {
      try {
        const res = await api.patchMenuItem(id, { priceDelta: delta });
        applyServerState(res.state);
      } catch (err) {
        handleApiError(err, 'Unable to update price.');
      }
    },
    [applyServerState, handleApiError]
  );

  const toggleMenuItemAvailability = useCallback(
    async (id: number) => {
      try {
        const res = await api.patchMenuItem(id, { toggleAvailable: true });
        applyServerState(res.state);
      } catch (err) {
        handleApiError(err, 'Unable to update availability.');
      }
    },
    [applyServerState, handleApiError]
  );

  const updateMenuItemStock = useCallback(
    async (id: number, delta: number) => {
      try {
        const res = await api.patchMenuItem(id, { stockDelta: delta });
        applyServerState(res.state);
      } catch (err) {
        handleApiError(err, 'Unable to update stock.');
      }
    },
    [applyServerState, handleApiError]
  );

  const deleteMenuItem = useCallback(
    async (id: number) => {
      try {
        const res = await api.deleteMenuItem(id);
        applyServerState(res.state);
        showToast('Removed food item from menu.');
      } catch (err) {
        handleApiError(err, 'Unable to delete item.');
      }
    },
    [applyServerState, handleApiError, showToast]
  );

  const clearUnavailableItems = useCallback(async () => {
    try {
      const res = await api.clearUnavailableItems();
      applyServerState(res.state);
      showToast('Removed all out-of-stock items from menu.');
    } catch (err) {
      handleApiError(err, 'Unable to clear unavailable items.');
    }
  }, [applyServerState, handleApiError, showToast]);

  const updateSlotMax = useCallback(
    async (slotId: string, delta: number) => {
      try {
        const res = await api.patchSlot(slotId, { maxDelta: delta });
        applyServerState(res.state);
      } catch (err) {
        handleApiError(err, 'Unable to update slot capacity.');
      }
    },
    [applyServerState, handleApiError]
  );

  const toggleSlotOpen = useCallback(
    async (slotId: string) => {
      try {
        const res = await api.patchSlot(slotId, { toggleOpen: true });
        applyServerState(res.state);
      } catch (err) {
        handleApiError(err, 'Unable to toggle slot.');
      }
    },
    [applyServerState, handleApiError]
  );

  const addCustomSlot = useCallback(
    async (time: string, label: string, max: number) => {
      try {
        const res = await api.addCustomSlot({ time, label, max });
        applyServerState(res.state);
        showToast(`Added break slot ${time}.`);
        return true;
      } catch (err) {
        handleApiError(err, 'Unable to add slot.');
        return false;
      }
    },
    [applyServerState, handleApiError, showToast]
  );

  const addStudent = useCallback(
    async (payload: { collegeId: string; name: string; department: string; batch: string }) => {
      try {
        const res = await api.addStudent(payload);
        applyServerState(res.state);
        showToast(`Registered ${res.student.collegeId} · Ready for first login with default password.`);
        return true;
      } catch (err) {
        handleApiError(err, 'Unable to register student ID.');
        return false;
      }
    },
    [applyServerState, handleApiError, showToast]
  );

  const resetStudentPassword = useCallback(
    async (canonicalId: string, name: string) => {
      try {
        const res = await api.resetStudentPassword(canonicalId);
        applyServerState(res.state);
        showToast(`Reset ${name}'s password to the campus default password.`);
      } catch (err) {
        handleApiError(err, 'Unable to reset student password.');
      }
    },
    [applyServerState, handleApiError, showToast]
  );

  const removeStudent = useCallback(
    async (canonicalId: string, name: string) => {
      try {
        const res = await api.removeStudent(canonicalId);
        applyServerState(res.state);
        showToast(`Removed ${name} from the authorized TIU roster.`);
      } catch (err) {
        handleApiError(err, 'Unable to remove student.');
      }
    },
    [applyServerState, handleApiError, showToast]
  );

  const updateDefaultStudentPassword = useCallback(
    async (password: string) => {
      try {
        await api.updateDefaultStudentPassword(password);
        setDefaultPasswordConfigured(true);
        showToast('Campus default student password updated.');
        return true;
      } catch (err) {
        handleApiError(err, 'Unable to update default password.');
        return false;
      }
    },
    [handleApiError, showToast]
  );

  return (
    <CanteenContext.Provider
      value={{
        authStatus,
        authReady,
        user,
        mustChangePassword,
        refreshAuthStatus,
        loginStudent,
        loginAdmin,
        setupAdmin,
        setStudentPassword,
        logout,
        tab,
        setTab,
        loadingState,
        menu,
        slots,
        orders,
        queueBoard,
        history,
        students,
        defaultPasswordConfigured,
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
        updateCart,
        setCartQty,
        clearCart,
        reserveSlot,
        releaseSlot,
        placeOrder,
        refreshState,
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
        addStudent,
        resetStudentPassword,
        removeStudent,
        updateDefaultStudentPassword,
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
