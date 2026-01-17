
import React, { useState, useReducer, useEffect, createContext, useContext, useCallback } from 'react';
import { ViewMode, Order, Table, OrderStatus, TableStatus, MenuItem, OrderItem, OrderType, CustomerScreenConfig, PaymentMethod, Promotion, Customer, Reservation, ReservationStatus, AppFont, BorderRadiusSize, AppConfig, ShiftReport, Ingredient, Staff, WorkShift, TimeLog, Role, AppMode, ShiftTemplate, TimeOffRequest, Expense, InventoryTransaction } from './types';
import { api } from './services/api';
import { WaiterView } from './views/WaiterView';
import { POSView } from './views/POSView';
import { KitchenView } from './views/KitchenView';
import { ScreenManagerView } from './views/ScreenManagerView';
import { CustomerView } from './views/CustomerView';
import { CustomerDisplayView } from './views/CustomerDisplayView';
import { MenuView } from './views/MenuView';
import { ManagerView } from './views/ManagerView';
import { ReservationView } from './views/ReservationView';
import { StaffView } from './views/StaffView';
import { UIKitView } from './views/UIKitView';
import { LoginPage } from './views/LoginPage';
import { BranchSelection } from './components/BranchSelection';
import { getCurrentBranchId, setCurrentBranchId } from './services/api';
import { Coffee, Monitor, ChefHat, X, CheckCircle, AlertCircle, Info, Settings, Palette, Type, Cast, Smartphone, Utensils, Briefcase, CalendarDays, MousePointer, BoxSelect, UserCircle, LayoutGrid, Store, Shield, ArrowLeft, Loader2, Library, LogOut, Lock, Building2 } from 'lucide-react';

// --- Auth Types ---
interface AuthUser {
  id: string;
  name: string;
  phone: string;
  roleId: string;
  roleName: string;
  permissions: string[];
  avatar?: string;
}


// --- Toast System ---
type ToastType = 'success' | 'error' | 'info';
interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType>({ showToast: () => { } });
export const useToast = () => useContext(ToastContext);

// --- Theme & Config Helper ---

// Define Color Palettes
const PRESET_THEMES: Record<string, any> = {
  coffee: { // Latte / Light Brown
    50: '#efebe9', 100: '#d7ccc8', 200: '#bcaaa4', 300: '#a1887f', 400: '#8d6e63',
    500: '#795548', 600: '#6d4c41', 700: '#5d4037', 800: '#4e342e', 900: '#3e2723',
  },
  espresso: { // Luxury / Dark Brown (#4A2619 based)
    50: '#f4ecea', 100: '#e3cfc8', 200: '#cfb0a5', 300: '#9c7367', 400: '#82594d',
    500: '#663f33', 600: '#4a2619', 700: '#3d1f14', 800: '#301810', 900: '#24110b',
  },
  moss: { // Vintage / Xanh Rêu (#8B933E based)
    50: '#f8f9f2', 100: '#eff1de', 200: '#e1e5be', 300: '#d0d798', 400: '#c0c976',
    500: '#8b933e', 600: '#767d32', 700: '#5e6328', 800: '#4a4e21', 900: '#3d401e',
  },
  terra: { // Sunset / Cam Đất (#BC4749/Rust based)
    50: '#fbf5f4', 100: '#f5e5e2', 200: '#eccbc5', 300: '#dfaa9f', 400: '#d18678',
    500: '#bc4749', 600: '#a3393b', 700: '#8a2e30', 800: '#702224', 900: '#59191b',
  },
  industrial: { // Slate / Xám Công Nghiệp
    50: '#f1f5f9', 100: '#e2e8f0', 200: '#cbd5e1', 300: '#94a3b8', 400: '#64748b',
    500: '#475569', 600: '#334155', 700: '#1e293b', 800: '#0f172a', 900: '#020617',
  },
  matcha: { // Fresh / Xanh Lá Mạ
    50: '#f1f8e9', 100: '#dcedc8', 200: '#c5e1a5', 300: '#aed581', 400: '#9ccc65',
    500: '#8bc34a', 600: '#767d32', 700: '#689f38', 800: '#558b2f', 900: '#33691e',
  },
  ocean: { // Cool / Xanh Biển
    50: '#e1f5fe', 100: '#b3e5fc', 200: '#81d4fa', 300: '#4fc3f7', 400: '#29b6f6',
    500: '#03a9f4', 600: '#039be5', 700: '#0288d1', 800: '#0277bd', 900: '#01579b',
  },
  berry: { // Sweet / Hồng Phấn
    50: '#fce4ec', 100: '#f8bbd0', 200: '#f48fb1', 300: '#f06292', 400: '#ec407a',
    500: '#e91e63', 600: '#d81b60', 700: '#c2185b', 800: '#ad1457', 900: '#880e4f',
  }
};

const THEME_LABELS: Record<string, string> = {
  coffee: "Nâu Sữa",
  espresso: "Nâu Cafe (Đậm)",
  moss: "Xanh Rêu",
  terra: "Cam Đất",
  industrial: "Xám Industrial",
  matcha: "Xanh Matcha",
  ocean: "Xanh Biển",
  berry: "Hồng Berry",
};

// Function to generate a palette from a single hex color
const generatePalette = (hex: string) => {
  const adjustBrightness = (col: string, amt: number) => {
    let usePound = false;
    if (col[0] === "#") {
      col = col.slice(1);
      usePound = true;
    }
    let num = parseInt(col, 16);
    let r = (num >> 16) + amt;
    if (r > 255) r = 255;
    else if (r < 0) r = 0;
    let b = ((num >> 8) & 0x00FF) + amt;
    if (b > 255) b = 255;
    else if (b < 0) b = 0;
    let g = (num & 0x0000FF) + amt;
    if (g > 255) g = 255;
    else if (g < 0) g = 0;
    return (usePound ? "#" : "") + (g | (b << 8) | (r << 16)).toString(16).padStart(6, '0');
  };

  return {
    50: adjustBrightness(hex, 160),
    100: adjustBrightness(hex, 140),
    200: adjustBrightness(hex, 100),
    300: adjustBrightness(hex, 60),
    400: adjustBrightness(hex, 30),
    500: hex,
    600: adjustBrightness(hex, -20),
    700: adjustBrightness(hex, -40),
    800: adjustBrightness(hex, -60),
    900: adjustBrightness(hex, -80),
  };
};

const AVAILABLE_FONTS: { name: AppFont, label: string, class: string }[] = [
  { name: 'Roboto', label: 'Roboto (Tiêu chuẩn)', class: 'font-sans' },
  { name: 'Inter', label: 'Inter (Hiện đại)', class: 'font-[Inter]' },
  { name: 'Montserrat', label: 'Montserrat (Trẻ trung)', class: 'font-[Montserrat]' },
  { name: 'Lato', label: 'Lato (Thân thiện)', class: 'font-[Lato]' },
  { name: 'Playfair Display', label: 'Playfair (Sang trọng)', class: 'font-serif' },
  { name: 'Oswald', label: 'Oswald (Mạnh mẽ)', class: 'font-[Oswald]' },
];

const BORDER_RADIUS_OPTS: { value: BorderRadiusSize, label: string }[] = [
  { value: '0px', label: 'Vuông vức' },
  { value: '0.5rem', label: 'Bo nhẹ' },
  { value: '1rem', label: 'Bo vừa (Chuẩn)' },
  { value: '1.5rem', label: 'Bo tròn' },
];

// --- Context ---
interface AppState {
  orders: Order[];
  tables: Table[];
  floors: string[];
  menuItems: MenuItem[];
  promotions: Promotion[];
  customers: Customer[];
  reservations: Reservation[];
  ingredients: Ingredient[];
  inventoryHistory: InventoryTransaction[];
  expenses: Expense[];
  config: AppConfig;
  shiftHistory: ShiftReport[];
  staff: Staff[];
  roles: Role[];
  workShifts: WorkShift[];
  shiftTemplates: ShiftTemplate[];
  timeOffRequests: TimeOffRequest[];
  timeLogs: TimeLog[];
}

type Action =
  | { type: 'SET_INITIAL_DATA'; payload: Partial<AppState> }
  | { type: 'ADD_ORDER'; payload: Order }
  | { type: 'UPDATE_ORDER_STATUS'; payload: { orderId: string; status: OrderStatus } }
  | { type: 'UPDATE_ORDER_ITEMS'; payload: { orderId: string; items: OrderItem[]; total: number; discount: number } }
  | { type: 'CANCEL_ORDER'; payload: { orderId: string; reason: string } }
  | { type: 'UPDATE_TABLE_STATUS'; payload: { tableId: string; status: TableStatus } }
  | { type: 'CHECKOUT_ORDER'; payload: { orderId: string; paymentMethod: PaymentMethod; amountGiven?: number; change?: number; tip?: number } }
  | { type: 'UPDATE_CONFIG'; payload: Partial<AppConfig> }
  | { type: 'UPDATE_CUSTOMER_SCREEN'; payload: Partial<CustomerScreenConfig> }
  | { type: 'SYNC_STATE'; payload: AppState }
  | { type: 'ADD_MENU_ITEM'; payload: MenuItem }
  | { type: 'DELETE_MENU_ITEM'; payload: string }
  | { type: 'UPDATE_MENU_ITEM'; payload: MenuItem }
  | { type: 'ADD_PROMOTION'; payload: Promotion }
  | { type: 'DELETE_PROMOTION'; payload: string }
  | { type: 'TOGGLE_PROMOTION'; payload: string }
  | { type: 'ADD_CUSTOMER'; payload: Customer }
  | { type: 'UPDATE_CUSTOMER'; payload: Customer }
  | { type: 'DELETE_CUSTOMER'; payload: string }
  | { type: 'ADD_INGREDIENT'; payload: Ingredient }
  | { type: 'DELETE_INGREDIENT'; payload: string }
  | { type: 'UPDATE_INGREDIENT'; payload: Ingredient }
  | { type: 'ADD_INVENTORY_TX'; payload: InventoryTransaction }
  | { type: 'ADD_EXPENSE'; payload: Expense }
  | { type: 'DELETE_EXPENSE'; payload: string }
  | { type: 'ADD_FLOOR'; payload: string }
  | { type: 'DELETE_FLOOR'; payload: string }
  | { type: 'ADD_TABLE'; payload: Table }
  | { type: 'DELETE_TABLE'; payload: string }
  | { type: 'ADD_RESERVATION'; payload: Reservation }
  | { type: 'UPDATE_RESERVATION_STATUS'; payload: { id: string; status: ReservationStatus } }
  | { type: 'CLOSE_SHIFT'; payload: ShiftReport }
  | { type: 'ADD_STAFF'; payload: Staff }
  | { type: 'UPDATE_STAFF'; payload: Staff }
  | { type: 'DELETE_STAFF'; payload: string }
  | { type: 'ADD_WORK_SHIFT'; payload: WorkShift }
  | { type: 'BULK_ADD_WORK_SHIFTS'; payload: WorkShift[] }
  | { type: 'DELETE_WORK_SHIFT'; payload: string }
  | { type: 'ADD_SHIFT_TEMPLATE'; payload: ShiftTemplate }
  | { type: 'DELETE_SHIFT_TEMPLATE'; payload: string }
  | { type: 'ADD_TIMEOFF_REQUEST'; payload: TimeOffRequest }
  | { type: 'UPDATE_TIMEOFF_STATUS'; payload: { id: string; status: 'APPROVED' | 'REJECTED' } }
  | { type: 'ADD_TIME_LOG'; payload: TimeLog }
  | { type: 'UPDATE_TIME_LOG'; payload: TimeLog }
  | { type: 'ADD_ROLE'; payload: Role }
  | { type: 'UPDATE_ROLE'; payload: Role }
  | { type: 'DELETE_ROLE'; payload: string };

const initialState: AppState = {
  orders: [],
  tables: [],
  floors: ['Tầng 1', 'Tầng 2', 'Sân thượng'],
  menuItems: [],
  promotions: [],
  customers: [],
  ingredients: [],
  inventoryHistory: [],
  expenses: [],
  reservations: [],
  shiftHistory: [],
  staff: [],
  roles: [],
  workShifts: [],
  shiftTemplates: [],
  timeOffRequests: [],
  timeLogs: [],
  config: {
    appName: 'SmartCafe POS',
    theme: 'espresso',
    fontFamily: 'Roboto',
    borderRadius: '1rem',
    customerScreen: {
      welcomeMessage: 'Xin chào quý khách!',
      backgroundImage: 'https://images.unsplash.com/photo-1497935586351-b67a49e012bf?auto=format&fit=crop&q=80',
      showPromotion: true
    },
    payroll: {
      overtimeMultiplier: 1.5,
      latePenaltyPerMinute: 2000,
      standardWorkHours: 8
    }
  }
};

function appReducer(state: AppState, action: Action): AppState {
  let newState = state;
  switch (action.type) {
    case 'SET_INITIAL_DATA':
      newState = { ...state, ...action.payload };
      break;
    case 'ADD_ORDER':
      newState = {
        ...state,
        orders: [...state.orders, action.payload],
        tables: action.payload.tableId
          ? state.tables.map(t => t.id === action.payload.tableId ? { ...t, status: TableStatus.OCCUPIED } : t)
          : state.tables
      };
      break;
    case 'UPDATE_ORDER_STATUS':
      newState = {
        ...state,
        orders: state.orders.map(o => o.id === action.payload.orderId ? { ...o, status: action.payload.status } : o)
      };
      break;
    case 'UPDATE_ORDER_ITEMS':
      newState = {
        ...state,
        orders: state.orders.map(o =>
          o.id === action.payload.orderId
            ? { ...o, items: action.payload.items, total: action.payload.total, discount: action.payload.discount, timestamp: Date.now() }
            : o
        )
      };
      break;
    case 'CANCEL_ORDER':
      const orderToCancel = state.orders.find(o => o.id === action.payload.orderId);
      newState = {
        ...state,
        orders: state.orders.map(o =>
          o.id === action.payload.orderId
            ? { ...o, status: OrderStatus.CANCELLED, cancelReason: action.payload.reason }
            : o
        )
      };
      if (orderToCancel && orderToCancel.tableId) {
        newState.tables = newState.tables.map(t => t.id === orderToCancel.tableId ? { ...t, status: TableStatus.AVAILABLE } : t);
      }
      break;
    case 'UPDATE_TABLE_STATUS':
      newState = {
        ...state,
        tables: state.tables.map(t => t.id === action.payload.tableId ? { ...t, status: action.payload.status } : t)
      };
      break;
    case 'CHECKOUT_ORDER':
      const orderToCheckout = state.orders.find(o => o.id === action.payload.orderId);
      newState = {
        ...state,
        orders: state.orders.map(o => o.id === action.payload.orderId ? {
          ...o,
          status: OrderStatus.COMPLETED,
          paymentMethod: action.payload.paymentMethod,
          amountGiven: action.payload.amountGiven,
          change: action.payload.change,
          tip: action.payload.tip
        } : o)
      };
      if (orderToCheckout && orderToCheckout.tableId) {
        newState.tables = newState.tables.map(t => t.id === orderToCheckout.tableId ? { ...t, status: TableStatus.AVAILABLE } : t);
      }
      break;
    case 'UPDATE_CONFIG':
      newState = {
        ...state,
        config: { ...state.config, ...action.payload }
      };
      break;
    case 'UPDATE_CUSTOMER_SCREEN':
      newState = {
        ...state,
        config: {
          ...state.config,
          customerScreen: { ...state.config.customerScreen, ...action.payload }
        }
      };
      break;
    case 'ADD_MENU_ITEM':
      newState = { ...state, menuItems: [...state.menuItems, action.payload] };
      break;
    case 'DELETE_MENU_ITEM':
      newState = { ...state, menuItems: state.menuItems.filter(i => i.id !== action.payload) };
      break;
    case 'UPDATE_MENU_ITEM':
      newState = { ...state, menuItems: state.menuItems.map(i => i.id === action.payload.id ? action.payload : i) };
      break;
    case 'ADD_PROMOTION':
      newState = { ...state, promotions: [...state.promotions, action.payload] };
      break;
    case 'DELETE_PROMOTION':
      newState = { ...state, promotions: state.promotions.filter(p => p.id !== action.payload) };
      break;
    case 'TOGGLE_PROMOTION':
      newState = {
        ...state,
        promotions: state.promotions.map(p => p.id === action.payload ? { ...p, isActive: !p.isActive } : p)
      };
      break;
    case 'ADD_CUSTOMER':
      newState = { ...state, customers: [...state.customers, action.payload] };
      break;
    case 'UPDATE_CUSTOMER':
      newState = { ...state, customers: state.customers.map(c => c.id === action.payload.id ? action.payload : c) };
      break;
    case 'DELETE_CUSTOMER':
      newState = { ...state, customers: state.customers.filter(c => c.id !== action.payload) };
      break;
    case 'ADD_INGREDIENT':
      newState = { ...state, ingredients: [...state.ingredients, action.payload] };
      break;
    case 'DELETE_INGREDIENT':
      newState = { ...state, ingredients: state.ingredients.filter(i => i.id !== action.payload) };
      break;
    case 'UPDATE_INGREDIENT':
      newState = { ...state, ingredients: state.ingredients.map(i => i.id === action.payload.id ? action.payload : i) };
      break;
    case 'ADD_INVENTORY_TX':
      const tx = action.payload;
      const ingredient = state.ingredients.find(i => i.id === tx.ingredientId);
      if (ingredient) {
        let newStock = ingredient.currentStock;
        let newCost = ingredient.costPerUnit;
        if (tx.type === 'IMPORT') {
          const totalValue = (ingredient.currentStock * ingredient.costPerUnit) + (tx.quantity * (tx.cost || 0));
          const totalQty = ingredient.currentStock + tx.quantity;
          newStock += tx.quantity;
          newCost = totalQty > 0 ? totalValue / totalQty : (tx.cost || 0);
        } else if (tx.type === 'EXPORT') {
          newStock -= tx.quantity;
        } else if (tx.type === 'ADJUSTMENT') {
          newStock = tx.quantity;
        }
        newState = {
          ...state,
          ingredients: state.ingredients.map(i => i.id === tx.ingredientId ? { ...i, currentStock: newStock, costPerUnit: newCost } : i),
          inventoryHistory: [...state.inventoryHistory, tx]
        };
      }
      break;
    case 'ADD_EXPENSE':
      newState = { ...state, expenses: [...state.expenses, action.payload] };
      break;
    case 'DELETE_EXPENSE':
      newState = { ...state, expenses: state.expenses.filter(e => e.id !== action.payload) };
      break;
    case 'ADD_FLOOR':
      if (state.floors.includes(action.payload)) return state;
      newState = { ...state, floors: [...state.floors, action.payload] };
      break;
    case 'DELETE_FLOOR':
      newState = {
        ...state,
        floors: state.floors.filter(f => f !== action.payload),
        tables: state.tables.filter(t => t.floor !== action.payload)
      };
      break;
    case 'ADD_TABLE':
      newState = { ...state, tables: [...state.tables, action.payload] };
      break;
    case 'DELETE_TABLE':
      newState = { ...state, tables: state.tables.filter(t => t.id !== action.payload) };
      break;
    case 'ADD_RESERVATION':
      newState = { ...state, reservations: [...state.reservations, action.payload] };
      break;
    case 'UPDATE_RESERVATION_STATUS':
      newState = {
        ...state,
        reservations: state.reservations.map(r => r.id === action.payload.id ? { ...r, status: action.payload.status } : r)
      };
      break;
    case 'CLOSE_SHIFT':
      const shiftId = action.payload.id;
      newState = {
        ...state,
        shiftHistory: [...state.shiftHistory, action.payload],
        // Tag all currently completed orders (that haven't been tagged yet) with this shift ID
        orders: state.orders.map(o =>
          (o.status === OrderStatus.COMPLETED || o.status === OrderStatus.CANCELLED) && !o.shiftId
            ? { ...o, shiftId: shiftId }
            : o
        )
      };
      break;
    case 'ADD_STAFF':
      newState = { ...state, staff: [...state.staff, action.payload] };
      break;
    case 'UPDATE_STAFF':
      newState = { ...state, staff: state.staff.map(s => s.id === action.payload.id ? action.payload : s) };
      break;
    case 'DELETE_STAFF':
      newState = { ...state, staff: state.staff.filter(s => s.id !== action.payload) };
      break;
    case 'ADD_WORK_SHIFT':
      newState = { ...state, workShifts: [...state.workShifts, action.payload] };
      break;
    case 'BULK_ADD_WORK_SHIFTS':
      const newIds = new Set(action.payload.map(s => s.id));
      const filteredOld = state.workShifts.filter(s => !newIds.has(s.id));
      newState = { ...state, workShifts: [...filteredOld, ...action.payload] };
      break;
    case 'DELETE_WORK_SHIFT':
      newState = { ...state, workShifts: state.workShifts.filter(s => s.id !== action.payload) };
      break;
    case 'ADD_SHIFT_TEMPLATE':
      newState = { ...state, shiftTemplates: [...state.shiftTemplates, action.payload] };
      break;
    case 'DELETE_SHIFT_TEMPLATE':
      newState = { ...state, shiftTemplates: state.shiftTemplates.filter(t => t.id !== action.payload) };
      break;
    case 'ADD_TIMEOFF_REQUEST':
      newState = { ...state, timeOffRequests: [...state.timeOffRequests, action.payload] };
      break;
    case 'UPDATE_TIMEOFF_STATUS':
      newState = { ...state, timeOffRequests: state.timeOffRequests.map(r => r.id === action.payload.id ? { ...r, status: action.payload.status } : r) };
      break;
    case 'ADD_TIME_LOG':
      newState = { ...state, timeLogs: [...state.timeLogs, action.payload] };
      break;
    case 'UPDATE_TIME_LOG':
      newState = { ...state, timeLogs: state.timeLogs.map(l => l.id === action.payload.id ? action.payload : l) };
      break;
    case 'ADD_ROLE':
      newState = { ...state, roles: [...state.roles, action.payload] };
      break;
    case 'UPDATE_ROLE':
      newState = { ...state, roles: state.roles.map(r => r.id === action.payload.id ? action.payload : r) };
      break;
    case 'DELETE_ROLE':
      newState = { ...state, roles: state.roles.filter(r => r.id !== action.payload) };
      break;
    case 'SYNC_STATE':
      return action.payload;
    default:
      return state;
  }

  localStorage.setItem('smartcafe_state', JSON.stringify(newState));
  return newState;
}

interface AppContextType {
  state: AppState;
  dispatch: React.Dispatch<Action>;
}

export const AppContext = createContext<AppContextType>({ state: initialState, dispatch: () => { } });
export const useAppContext = () => useContext(AppContext);

export default function App() {
  const initializer = (initial: AppState) => {
    const saved = localStorage.getItem('smartcafe_state');
    return saved ? JSON.parse(saved) : initial;
  };

  const [state, dispatch] = useReducer(appReducer, initialState, initializer);
  const [isLoading, setIsLoading] = useState(true);
  const [appMode, setAppMode] = useState<AppMode>('LAUNCHPAD');
  const [currentView, setCurrentView] = useState<ViewMode>('WAITER');
  const [showSettings, setShowSettings] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Auth State
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => {
    const saved = localStorage.getItem('auth_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Branch State
  const [currentBranchId, setCurrentBranchIdState] = useState<string | null>(() => {
    return getCurrentBranchId();
  });
  const [currentBranchName, setCurrentBranchName] = useState<string>('');
  const [showBranchSelection, setShowBranchSelection] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (state.menuItems.length === 0) {
          const data = await api.getInitialData();
          dispatch({ type: 'SET_INITIAL_DATA', payload: data });
        }
      } catch (error) {
        console.error("Failed to fetch initial data", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'smartcafe_state' && e.newValue) {
        dispatch({ type: 'SYNC_STATE', payload: JSON.parse(e.newValue) });
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    const pathname = window.location.pathname;
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('mode');

    // Handle standalone screen URLs
    if (pathname === '/kitchen' || pathname === '/kitchen/') {
      setAppMode('STANDALONE_KITCHEN');
      return;
    }
    if (pathname === '/customer-display' || pathname === '/customer-display/') {
      setAppMode('STANDALONE_CUSTOMER');
      return;
    }

    // Handle menu mode
    if (mode === 'menu') {
      setAppMode('POS');
      setCurrentView('CUSTOMER_MENU');
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    let themeColors;
    if (state.config.theme === 'custom' && state.config.customColor) {
      themeColors = generatePalette(state.config.customColor);
    } else {
      themeColors = PRESET_THEMES[state.config.theme] || PRESET_THEMES['coffee'];
    }
    Object.entries(themeColors).forEach(([key, value]) => {
      root.style.setProperty(`--color-primary-${key}`, value as string);
    });
    root.style.setProperty('--font-family', state.config.fontFamily || 'Roboto');
    root.style.setProperty('--border-radius', state.config.borderRadius || '1rem');
  }, [state.config.theme, state.config.customColor, state.config.fontFamily, state.config.borderRadius]);

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  }, []);

  const removeToast = (id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const switchApp = (mode: AppMode) => {
    // Check permission for Manager
    if (mode === 'MANAGER') {
      const managerPerms = ['MANAGE_STAFF', 'MANAGE_MENU', 'VIEW_REPORTS', 'SETTINGS_ACCESS'];
      const hasAccess = authUser?.permissions?.some(p => managerPerms.includes(p));
      if (!hasAccess) {
        showToast('Bạn không có quyền truy cập trang Quản trị', 'error');
        return;
      }
    }
    setAppMode(mode);
    if (mode === 'POS') setCurrentView('WAITER');
    if (mode === 'MANAGER') setCurrentView('MANAGER');
    if (mode === 'STAFF') setCurrentView('STAFF_PORTAL');
  };

  const handleLoginSuccess = (user: AuthUser, token: string) => {
    setAuthUser(user);
    localStorage.setItem('auth_token', token);
    localStorage.setItem('auth_user', JSON.stringify(user));
    // Check if branch is already selected
    if (!getCurrentBranchId()) {
      setShowBranchSelection(true);
    }
  };

  const handleBranchSelect = async (branchId: string) => {
    setCurrentBranchId(branchId);
    setCurrentBranchIdState(branchId);
    setShowBranchSelection(false);
    // Reload data for selected branch
    try {
      const data = await api.getInitialData();
      dispatch({ type: 'SET_INITIAL_DATA', payload: data });
    } catch (error) {
      console.error('Error loading branch data:', error);
    }
  };

  const handleChangeBranch = () => {
    setShowBranchSelection(true);
  };

  const handleLogout = () => {
    setAuthUser(null);
    setCurrentBranchIdState(null);
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    localStorage.removeItem('current_branch_id');
    setAppMode('LAUNCHPAD');
  };

  const renderView = () => {
    switch (currentView) {
      case 'WAITER': return <WaiterView />;
      case 'POS': return <POSView />;
      case 'KITCHEN': return <KitchenView />;
      case 'SCREEN_MANAGER': return <ScreenManagerView onSwitchToCustomer={() => setCurrentView('CUSTOMER')} />;
      case 'MANAGER': return <ManagerView onReturn={() => switchApp('LAUNCHPAD')} />;
      case 'RESERVATION': return <ReservationView />;
      case 'CUSTOMER': return <CustomerView />;
      case 'CUSTOMER_MENU': return <MenuView />;
      case 'STAFF_PORTAL': return <StaffView onReturn={() => switchApp('LAUNCHPAD')} />;
      case 'UI_KIT': return <UIKitView onReturn={() => setAppMode('LAUNCHPAD')} />;
      default: return <WaiterView />;
    }
  };

  const fullScreenViews: ViewMode[] = ['CUSTOMER', 'CUSTOMER_MENU', 'STAFF_PORTAL', 'MANAGER', 'UI_KIT'];

  if (isLoading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-[#fdfcfb]">
        <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mb-4"></div>
        <h2 className="text-xl font-bold text-gray-700">Đang tải dữ liệu...</h2>
        <p className="text-gray-500">Kết nối đến hệ thống máy chủ</p>
      </div>
    );
  }

  // Standalone Kitchen Display - no login required
  if (appMode === 'STANDALONE_KITCHEN') {
    return (
      <AppContext.Provider value={{ state, dispatch }}>
        <ToastContext.Provider value={{ showToast }}>
          <KitchenView standalone={true} />
        </ToastContext.Provider>
      </AppContext.Provider>
    );
  }

  // Standalone Customer Display - no login required
  if (appMode === 'STANDALONE_CUSTOMER') {
    return (
      <AppContext.Provider value={{ state, dispatch }}>
        <ToastContext.Provider value={{ showToast }}>
          <CustomerDisplayView />
        </ToastContext.Provider>
      </AppContext.Provider>
    );
  }

  if (appMode === 'LAUNCHPAD' && currentView !== 'CUSTOMER_MENU') {
    // Show Login Page if not authenticated
    if (!authUser) {
      return (
        <AppContext.Provider value={{ state, dispatch }}>
          <ToastContext.Provider value={{ showToast }}>
            <LoginPage onLoginSuccess={handleLoginSuccess} />
          </ToastContext.Provider>
        </AppContext.Provider>
      );
    }

    // Show Branch Selection if no branch selected
    if (showBranchSelection || !currentBranchId) {
      return (
        <AppContext.Provider value={{ state, dispatch }}>
          <ToastContext.Provider value={{ showToast }}>
            <BranchSelection
              onSelect={handleBranchSelect}
              onBack={() => {
                if (currentBranchId) {
                  setShowBranchSelection(false);
                } else {
                  handleLogout();
                }
              }}
            />
          </ToastContext.Provider>
        </AppContext.Provider>
      );
    }

    // Check if user can access Manager
    const managerPerms = ['MANAGE_STAFF', 'MANAGE_MENU', 'VIEW_REPORTS', 'SETTINGS_ACCESS'];
    const canAccessManager = authUser.permissions?.some(p => managerPerms.includes(p));

    return (
      <AppContext.Provider value={{ state, dispatch }}>
        <ToastContext.Provider value={{ showToast }}>
          <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6 font-sans">
            <div className="max-w-5xl w-full">
              {/* User Info Banner */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-8 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center text-primary-700 font-bold text-lg">
                    {authUser.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-bold text-gray-800">{authUser.name}</p>
                    <p className="text-sm text-gray-500">{authUser.roleName} • {authUser.phone}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {/* Branch Indicator */}
                  <button
                    onClick={handleChangeBranch}
                    className="flex items-center gap-2 px-4 py-2 bg-primary-50 text-primary-700 rounded-xl font-medium hover:bg-primary-100 transition"
                  >
                    <Building2 size={18} />
                    <span className="hidden sm:inline">Chi nhánh:</span>
                    <span className="font-bold">{currentBranchId ? 'Đã chọn' : 'Chưa chọn'}</span>
                  </button>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 text-red-600 hover:bg-red-50 px-4 py-2 rounded-xl font-bold transition"
                  >
                    <LogOut size={18} /><span className="hidden sm:inline">Đăng xuất</span>
                  </button>
                </div>
              </div>

              <div className="text-center mb-12">
                <h1 className="text-4xl font-bold text-gray-800 mb-2">{state.config.appName}</h1>
                <p className="text-gray-500 text-lg">Hệ sinh thái quản lý F&B toàn diện</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <button onClick={() => switchApp('POS')} className="bg-white p-8 rounded-3xl shadow-xl hover:shadow-2xl transition-all hover:-translate-y-2 border border-gray-100 group text-left">
                  <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600 mb-6 group-hover:scale-110 transition-transform"><Store size={32} /></div>
                  <h2 className="text-2xl font-bold text-gray-800 mb-2">POS Bán hàng</h2>
                  <p className="text-gray-500 mb-6 leading-relaxed">Thu ngân, phục vụ và bếp. Gọi món, thanh toán, quản lý bàn.</p>
                  <span className="text-blue-600 font-bold flex items-center gap-2 group-hover:translate-x-2 transition-transform">Truy cập <ArrowLeft className="rotate-180" size={18} /></span>
                </button>

                <button
                  onClick={() => switchApp('MANAGER')}
                  className={`bg-white p-8 rounded-3xl shadow-xl transition-all border border-gray-100 group text-left relative overflow-hidden
                    ${canAccessManager ? 'hover:shadow-2xl hover:-translate-y-2' : 'opacity-60 cursor-not-allowed'}`}
                  disabled={!canAccessManager}
                >
                  {!canAccessManager && (
                    <div className="absolute top-4 right-4 bg-red-100 text-red-600 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                      <Lock size={12} /> Giới hạn
                    </div>
                  )}
                  <div className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600 mb-6 group-hover:scale-110 transition-transform"><LayoutGrid size={32} /></div>
                  <h2 className="text-2xl font-bold text-gray-800 mb-2">Trang Quản trị</h2>
                  <p className="text-gray-500 mb-6 leading-relaxed">Báo cáo doanh thu, thực đơn, nhân sự, kho và tài chính.</p>
                  <span className="text-purple-600 font-bold flex items-center gap-2 group-hover:translate-x-2 transition-transform">
                    {canAccessManager ? 'Truy cập' : 'Yêu cầu quyền Quản lý'} <ArrowLeft className="rotate-180" size={18} />
                  </span>
                </button>

                <button onClick={() => switchApp('STAFF')} className="bg-white p-8 rounded-3xl shadow-xl hover:shadow-2xl transition-all hover:-translate-y-2 border border-gray-100 group text-left">
                  <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center text-green-600 mb-6 group-hover:scale-110 transition-transform"><UserCircle size={32} /></div>
                  <h2 className="text-2xl font-bold text-gray-800 mb-2">Cổng Nhân viên</h2>
                  <p className="text-gray-500 mb-6 leading-relaxed">Chấm công GPS, xem lịch làm việc và lịch sử công.</p>
                  <span className="text-green-600 font-bold flex items-center gap-2 group-hover:translate-x-2 transition-transform">Truy cập <ArrowLeft className="rotate-180" size={18} /></span>
                </button>
              </div>

              <div className="mt-12 flex flex-col items-center gap-4">
                <button
                  onClick={() => { setAppMode('POS'); setCurrentView('UI_KIT'); }}
                  className="flex items-center gap-2 text-gray-400 hover:text-primary-600 font-bold transition text-sm"
                >
                  <Library size={18} /> Hướng dẫn giao diện (UI Kit)
                </button>
                <div className="text-gray-400 text-sm">Phiên bản 2.1 • Được hỗ trợ bởi Gemini AI</div>
              </div>
            </div>
          </div>
        </ToastContext.Provider>
      </AppContext.Provider>
    );
  }

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      <ToastContext.Provider value={{ showToast }}>
        <div className="flex h-screen w-full bg-[#fdfcfb] overflow-hidden font-sans relative transition-all duration-300">
          <div className="absolute top-4 right-4 z-[60] flex flex-col gap-2 pointer-events-none">
            {toasts.map(toast => (
              <div key={toast.id} className={`pointer-events-auto min-w-[300px] p-4 rounded-theme shadow-xl flex items-center gap-3 animate-in slide-in-from-right-10 fade-in duration-300 ${toast.type === 'success' ? 'bg-green-600 text-white' : ''} ${toast.type === 'error' ? 'bg-red-500 text-white' : ''} ${toast.type === 'info' ? 'bg-blue-600 text-white' : ''}`}>
                {toast.type === 'success' && <CheckCircle size={20} />}
                {toast.type === 'error' && <AlertCircle size={20} />}
                {toast.type === 'info' && <Info size={20} />}
                <span className="font-medium flex-1">{toast.message}</span>
                <button onClick={() => removeToast(toast.id)} className="opacity-70 hover:opacity-100"><X size={18} /></button>
              </div>
            ))}
          </div>

          {appMode === 'POS' && !fullScreenViews.includes(currentView) && (
            <aside className="w-16 md:w-24 bg-secondary-100 flex flex-col items-center py-6 md:py-8 z-20 border-r border-gray-200 shrink-0">
              <div className="mb-6 md:mb-10 p-3 md:p-4 bg-primary-100 rounded-theme"><Coffee className="text-primary-800 w-6 h-6 md:w-8 md:h-8" /></div>
              <nav className="flex flex-col gap-4 w-full px-2 md:px-3">
                <NavButton active={currentView === 'WAITER'} onClick={() => setCurrentView('WAITER')} icon={<Coffee />} label="Gọi món" />
                <NavButton active={currentView === 'POS'} onClick={() => setCurrentView('POS')} icon={<Monitor />} label="Thu ngân" />
                <NavButton active={currentView === 'RESERVATION'} onClick={() => setCurrentView('RESERVATION')} icon={<CalendarDays />} label="Đặt bàn" />
                <NavButton active={currentView === 'KITCHEN'} onClick={() => setCurrentView('KITCHEN')} icon={<ChefHat />} label="Bếp" />
                <NavButton active={currentView === 'SCREEN_MANAGER'} onClick={() => setCurrentView('SCREEN_MANAGER')} icon={<Cast />} label="Màn hình" />
              </nav>
              <div className="mt-auto w-full px-2 md:px-3 space-y-3">
                <NavButton active={showSettings} onClick={() => setShowSettings(true)} icon={<Settings />} label="Cài đặt" />
                <button onClick={() => setAppMode('LAUNCHPAD')} className="flex flex-col items-center justify-center gap-1 group w-full text-red-500 hover:bg-red-50 rounded-xl py-2 transition"><ArrowLeft size={20} /><span className="text-[9px] font-bold">Thoát</span></button>
              </div>
            </aside>
          )}

          <main className="flex-1 overflow-hidden relative">{renderView()}</main>

          {showSettings && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
              <div className="bg-white rounded-[32px] w-full max-w-2xl h-[90vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2"><Palette className="text-primary-600" /> Thiết Kế Giao Diện</h2>
                    <p className="text-sm text-gray-500">Tùy chỉnh phong cách quán của bạn</p>
                  </div>
                  <button onClick={() => setShowSettings(false)} className="p-2 bg-white rounded-full hover:bg-gray-200 shadow-sm"><X size={20} /></button>
                </div>
                <div className="flex-1 overflow-y-auto p-8 space-y-8">
                  <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Type size={18} /> Thông tin cơ bản</h3>
                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-gray-600 mb-2">Tên quán</label>
                        <input type="text" value={state.config.appName} onChange={(e) => dispatch({ type: 'UPDATE_CONFIG', payload: { appName: e.target.value } })} className="w-full p-3 rounded-theme bg-gray-50 border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none" />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end">
                  <button onClick={() => setShowSettings(false)} className="bg-primary-600 text-white px-8 py-3 rounded-theme font-bold text-lg hover:bg-primary-700 transition shadow-lg shadow-primary-200">Áp dụng & Đóng</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </ToastContext.Provider>
    </AppContext.Provider>
  );
}

const NavButton = ({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) => (
  <button onClick={onClick} className="flex flex-col items-center justify-center gap-1 group w-full">
    <div className={`w-10 h-8 md:w-12 md:h-8 flex items-center justify-center transition-all duration-300 rounded-theme ${active ? 'bg-primary-200 text-primary-900 shadow-sm' : 'hover:bg-gray-200 text-gray-600'}`}>
      {React.isValidElement(icon) ? React.cloneElement(icon as React.ReactElement<any>, { size: 20 }) : icon}
    </div>
    <span className={`text-[9px] md:text-[10px] font-medium text-center ${active ? 'text-primary-900 font-bold' : 'text-gray-600'}`}>{label}</span>
  </button>
);
