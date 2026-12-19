import {
  AuthStatus,
  AuthUser,
  CanteenOrder,
  CanteenStateResponse,
  DietType,
  FoodCategory,
  StudentRosterRecord,
} from '../types/canteen';

// Bearer token lives strictly in JS memory (never written to localStorage/sessionStorage).
let memoryToken: string | null = null;

export function getAuthToken(): string | null {
  return memoryToken;
}

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const errMsg =
      data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed (${res.status})`;
    throw new ApiError(errMsg, res.status);
  }

  return data as T;
}

export const api = {
  getAuthStatus(): Promise<AuthStatus> {
    return apiRequest<AuthStatus>('/api/auth/status');
  },

  setupAdmin(payload: {
    username: string;
    displayName: string;
    adminPassword: string;
    defaultStudentPassword: string;
  }): Promise<{ token: string; user: AuthUser }> {
    return apiRequest('/api/auth/admin/setup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  loginAdmin(payload: { username: string; password: string }): Promise<{ token: string; user: AuthUser }> {
    return apiRequest('/api/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  loginStudent(payload: {
    collegeId: string;
    password: string;
  }): Promise<{ token: string; user: AuthUser; mustChangePassword: boolean }> {
    return apiRequest('/api/auth/student/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  setStudentPassword(payload: {
    currentPassword?: string;
    newPassword: string;
  }): Promise<{ token: string; user: AuthUser; mustChangePassword: boolean }> {
    return apiRequest('/api/auth/student/set-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMe(): Promise<{ user: AuthUser; mustChangePassword: boolean }> {
    return apiRequest('/api/auth/me');
  },

  logout(): Promise<{ ok: boolean }> {
    return apiRequest('/api/auth/logout', { method: 'POST' });
  },

  getState(): Promise<CanteenStateResponse> {
    return apiRequest<CanteenStateResponse>('/api/canteen/state');
  },

  markNotificationsRead(): Promise<{ ok: boolean }> {
    return apiRequest('/api/canteen/notifications/read', { method: 'POST' });
  },

  updateCampusBlock(campusBlock: string): Promise<{ campusBlock: string }> {
    return apiRequest('/api/canteen/campus-block', {
      method: 'PATCH',
      body: JSON.stringify({ campusBlock }),
    });
  },

  reserveSlot(slotId: string): Promise<CanteenStateResponse> {
    return apiRequest(`/api/canteen/slots/${encodeURIComponent(slotId)}/reserve`, {
      method: 'POST',
    });
  },

  releaseSlot(): Promise<CanteenStateResponse> {
    return apiRequest('/api/canteen/slots/reservation', {
      method: 'DELETE',
    });
  },

  placeOrder(payload: {
    items: Array<{ menuId: number; qty: number }>;
    slotId: string;
    paymentMethod: 'UPI' | 'Counter';
    taxEnabled: boolean;
  }): Promise<{ order: CanteenOrder; state: CanteenStateResponse }> {
    return apiRequest('/api/canteen/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  advanceOrder(orderId: string): Promise<{ message: string; state: CanteenStateResponse }> {
    return apiRequest(`/api/admin/orders/${encodeURIComponent(orderId)}/advance`, {
      method: 'POST',
    });
  },

  setKitchenOpen(kitchenOpen: boolean): Promise<{ state: CanteenStateResponse }> {
    return apiRequest('/api/admin/kitchen', {
      method: 'PATCH',
      body: JSON.stringify({ kitchenOpen }),
    });
  },

  addMenuItem(payload: {
    name: string;
    price: number;
    category: FoodCategory;
    diet: DietType;
    prepMins: number;
  }): Promise<{ state: CanteenStateResponse }> {
    return apiRequest('/api/admin/menu', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  patchMenuItem(
    id: number,
    payload: { priceDelta?: number; stockDelta?: number; toggleAvailable?: boolean }
  ): Promise<{ state: CanteenStateResponse }> {
    return apiRequest(`/api/admin/menu/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteMenuItem(id: number): Promise<{ state: CanteenStateResponse }> {
    return apiRequest(`/api/admin/menu/${id}`, { method: 'DELETE' });
  },

  clearUnavailableItems(): Promise<{ state: CanteenStateResponse }> {
    return apiRequest('/api/admin/menu/clear-unavailable', { method: 'POST' });
  },

  addCustomSlot(payload: {
    time: string;
    label: string;
    max: number;
  }): Promise<{ state: CanteenStateResponse }> {
    return apiRequest('/api/admin/slots', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  patchSlot(
    id: string,
    payload: { maxDelta?: number; toggleOpen?: boolean }
  ): Promise<{ state: CanteenStateResponse }> {
    return apiRequest(`/api/admin/slots/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  addStudent(payload: {
    collegeId: string;
    name: string;
    department: string;
    batch: string;
  }): Promise<{ student: StudentRosterRecord; state: CanteenStateResponse }> {
    return apiRequest('/api/admin/students', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  resetStudentPassword(canonicalId: string): Promise<{ state: CanteenStateResponse }> {
    return apiRequest(`/api/admin/students/${encodeURIComponent(canonicalId)}/reset-password`, {
      method: 'POST',
    });
  },

  removeStudent(canonicalId: string): Promise<{ state: CanteenStateResponse }> {
    return apiRequest(`/api/admin/students/${encodeURIComponent(canonicalId)}`, {
      method: 'DELETE',
    });
  },

  updateDefaultStudentPassword(defaultStudentPassword: string): Promise<{ ok: boolean }> {
    return apiRequest('/api/admin/settings/default-password', {
      method: 'PATCH',
      body: JSON.stringify({ defaultStudentPassword }),
    });
  },
};
