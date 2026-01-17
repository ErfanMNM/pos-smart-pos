/**
 * SmartCafe POS - API Service
 * Connects to backend at localhost:3001
 */

const API_BASE = 'http://localhost:3001/api';

const handleResponse = async (res: Response) => {
    if (!res.ok) {
        const error = await res.json().catch(() => ({ error: 'Request failed' }));
        throw new Error(error.error || 'API Error');
    }
    return res.json();
};

const getAuthHeaders = () => {
    const token = localStorage.getItem('auth_token');
    return {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };
};

// Helper to get current branch ID from localStorage
export const getCurrentBranchId = (): string | null => {
    return localStorage.getItem('current_branch_id');
};

// Helper to set current branch ID
export const setCurrentBranchId = (branchId: string) => {
    localStorage.setItem('current_branch_id', branchId);
};

export const api = {
    // === INIT ===
    getInitialData: async () => {
        const branchId = getCurrentBranchId();
        const params = branchId ? `?branchId=${branchId}` : '';
        const res = await fetch(`${API_BASE}/init${params}`);
        return handleResponse(res);
    },

    // === ORDERS ===
    createOrder: async (orderData: any) => {
        const res = await fetch(`${API_BASE}/orders`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(orderData)
        });
        return handleResponse(res);
    },

    updateOrderStatus: async (orderId: string, status: string, data?: any) => {
        const res = await fetch(`${API_BASE}/orders/${orderId}/status`, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify({ status, ...data })
        });
        return handleResponse(res);
    },

    updateOrderItems: async (orderId: string, items: any[], total: number, discount: number) => {
        const res = await fetch(`${API_BASE}/orders/${orderId}/items`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({ items, total, discount })
        });
        return handleResponse(res);
    },

    checkoutOrder: async (orderId: string, paymentData: any) => {
        const res = await fetch(`${API_BASE}/orders/${orderId}/checkout`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(paymentData)
        });
        return handleResponse(res);
    },

    cancelOrder: async (orderId: string, reason?: string) => {
        const res = await fetch(`${API_BASE}/orders/${orderId}/cancel`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ reason })
        });
        return handleResponse(res);
    },

    // === MENU ===
    getMenuItems: async () => {
        const res = await fetch(`${API_BASE}/menu`);
        return handleResponse(res);
    },

    createMenuItem: async (data: any) => {
        const res = await fetch(`${API_BASE}/menu`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    updateMenuItem: async (id: string, data: any) => {
        const res = await fetch(`${API_BASE}/menu/${id}`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    deleteMenuItem: async (id: string) => {
        const res = await fetch(`${API_BASE}/menu/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        return handleResponse(res);
    },

    // === TABLES ===
    getTables: async () => {
        const res = await fetch(`${API_BASE}/tables`);
        return handleResponse(res);
    },

    updateTableStatus: async (tableId: string, status: string) => {
        const res = await fetch(`${API_BASE}/tables/${tableId}/status`, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify({ status })
        });
        return handleResponse(res);
    },

    createTable: async (data: any) => {
        const res = await fetch(`${API_BASE}/tables`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    deleteTable: async (id: string) => {
        const res = await fetch(`${API_BASE}/tables/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        return handleResponse(res);
    },

    // === FLOORS ===
    createFloor: async (name: string) => {
        const res = await fetch(`${API_BASE}/tables/floors`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ name })
        });
        return handleResponse(res);
    },

    // === STAFF ===
    getStaff: async () => {
        const res = await fetch(`${API_BASE}/staff`);
        return handleResponse(res);
    },

    createStaff: async (data: any) => {
        const res = await fetch(`${API_BASE}/staff`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    updateStaff: async (id: string, data: any) => {
        const res = await fetch(`${API_BASE}/staff/${id}`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    deleteStaff: async (id: string) => {
        const res = await fetch(`${API_BASE}/staff/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        return handleResponse(res);
    },

    // === TIME LOGS ===
    clockIn: async (staffId: string, location?: { lat: number; lng: number }) => {
        const res = await fetch(`${API_BASE}/staff/time-logs`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ staffId, type: 'IN', ...location })
        });
        return handleResponse(res);
    },

    clockOut: async (staffId: string) => {
        const res = await fetch(`${API_BASE}/staff/time-logs`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ staffId, type: 'OUT' })
        });
        return handleResponse(res);
    },

    createTimeLog: async (data: any) => {
        const res = await fetch(`${API_BASE}/staff/time-logs`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    updateTimeLog: async (id: string, data: any) => {
        const res = await fetch(`${API_BASE}/staff/time-logs/${id}`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    // === CUSTOMERS ===
    getCustomers: async () => {
        const res = await fetch(`${API_BASE}/customers`);
        return handleResponse(res);
    },

    searchCustomer: async (phone: string) => {
        const res = await fetch(`${API_BASE}/customers/search?phone=${phone}`);
        return handleResponse(res);
    },

    createCustomer: async (data: any) => {
        const res = await fetch(`${API_BASE}/customers`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    updateCustomer: async (id: string, data: any) => {
        const res = await fetch(`${API_BASE}/customers/${id}`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    // === PROMOTIONS ===
    getPromotions: async () => {
        const res = await fetch(`${API_BASE}/promotions`);
        return handleResponse(res);
    },

    createPromotion: async (data: any) => {
        const res = await fetch(`${API_BASE}/promotions`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    updatePromotion: async (id: string, data: any) => {
        const res = await fetch(`${API_BASE}/promotions/${id}`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    togglePromotion: async (id: string, isActive: boolean) => {
        const res = await fetch(`${API_BASE}/promotions/${id}/toggle`, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify({ isActive })
        });
        return handleResponse(res);
    },

    // === INVENTORY ===
    getIngredients: async () => {
        const res = await fetch(`${API_BASE}/inventory`);
        return handleResponse(res);
    },

    createIngredient: async (data: any) => {
        const res = await fetch(`${API_BASE}/inventory`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    updateIngredient: async (id: string, data: any) => {
        const res = await fetch(`${API_BASE}/inventory/${id}`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    addInventoryTransaction: async (data: any) => {
        const res = await fetch(`${API_BASE}/inventory/transactions`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    // === RESERVATIONS ===
    getReservations: async () => {
        const res = await fetch(`${API_BASE}/reservations`);
        return handleResponse(res);
    },

    createReservation: async (data: any) => {
        const res = await fetch(`${API_BASE}/reservations`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    updateReservation: async (id: string, data: any) => {
        const res = await fetch(`${API_BASE}/reservations/${id}`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    // === REPORTS ===
    getShiftHistory: async () => {
        const res = await fetch(`${API_BASE}/reports/shifts`);
        return handleResponse(res);
    },

    closeShift: async (data: any) => {
        const res = await fetch(`${API_BASE}/reports/shifts`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    getRevenueReport: async (startDate?: string, endDate?: string) => {
        const params = new URLSearchParams();
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        const res = await fetch(`${API_BASE}/reports/revenue?${params}`);
        return handleResponse(res);
    },

    getExpenses: async () => {
        const res = await fetch(`${API_BASE}/reports/expenses`);
        return handleResponse(res);
    },

    addExpense: async (data: any) => {
        const res = await fetch(`${API_BASE}/reports/expenses`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    // === ROLES ===
    getRoles: async () => {
        const res = await fetch(`${API_BASE}/staff/roles`);
        return handleResponse(res);
    },

    createRole: async (data: any) => {
        const res = await fetch(`${API_BASE}/staff/roles`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    // === WORK SHIFTS ===
    getWorkShifts: async (month?: number, year?: number) => {
        const params = new URLSearchParams();
        if (month) params.append('month', String(month));
        if (year) params.append('year', String(year));
        const res = await fetch(`${API_BASE}/staff/work-shifts?${params}`);
        return handleResponse(res);
    },

    createWorkShifts: async (shifts: any[]) => {
        const res = await fetch(`${API_BASE}/staff/work-shifts`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ shifts })
        });
        return handleResponse(res);
    },

    // === CONFIG ===
    getConfig: async () => {
        const res = await fetch(`${API_BASE}/config`);
        return handleResponse(res);
    },

    updateConfig: async (data: any) => {
        const res = await fetch(`${API_BASE}/config`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    // === BRANCHES ===
    getBranches: async () => {
        const res = await fetch(`${API_BASE}/branches`, {
            headers: getAuthHeaders()
        });
        return handleResponse(res);
    },

    getBranch: async (id: string) => {
        const res = await fetch(`${API_BASE}/branches/${id}`, {
            headers: getAuthHeaders()
        });
        return handleResponse(res);
    },

    createBranch: async (data: any) => {
        const res = await fetch(`${API_BASE}/branches`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    updateBranch: async (id: string, data: any) => {
        const res = await fetch(`${API_BASE}/branches/${id}`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(data)
        });
        return handleResponse(res);
    },

    deleteBranch: async (id: string) => {
        const res = await fetch(`${API_BASE}/branches/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        return handleResponse(res);
    },

    getBranchStats: async (id: string) => {
        const res = await fetch(`${API_BASE}/branches/${id}/stats`, {
            headers: getAuthHeaders()
        });
        return handleResponse(res);
    }
};
