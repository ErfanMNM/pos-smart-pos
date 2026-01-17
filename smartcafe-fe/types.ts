
export enum OrderType {
  DINE_IN = 'DINE_IN',
  TAKE_AWAY = 'TAKE_AWAY'
}

export enum OrderStatus {
  PENDING = 'PENDING',   // Sent to kitchen
  PREPARING = 'PREPARING', // Kitchen accepted
  READY = 'READY',     // Ready to serve
  SERVED = 'SERVED',    // Customer has it
  COMPLETED = 'COMPLETED', // Paid and closed
  CANCELLED = 'CANCELLED' // Added: Cancelled due to error
}

export enum TableStatus {
  AVAILABLE = 'AVAILABLE',
  OCCUPIED = 'OCCUPIED',
  RESERVED = 'RESERVED'
}

export enum PaymentMethod {
  CASH = 'CASH',
  TRANSFER = 'TRANSFER',
  CARD = 'CARD'
}

export interface ItemSize {
  name: string; // S, M, L
  priceAdjustment: number; // +0, +5000, +10000
}

// --- Recipe & Inventory Types ---
export interface Ingredient {
  id: string;
  name: string;
  unit: string; // g, ml, kg, pcs
  currentStock: number; // New: Tồn kho hiện tại
  minStock: number; // New: Mức cảnh báo hết hàng
  costPerUnit: number; // New: Giá vốn trung bình
}

export interface InventoryTransaction {
  id: string;
  ingredientId: string;
  type: 'IMPORT' | 'EXPORT' | 'ADJUSTMENT'; // Nhập, Xuất (dùng), Điều chỉnh (kiểm kê)
  quantity: number;
  cost?: number; // Tổng giá trị (chỉ dùng cho nhập)
  date: number;
  reason?: string;
  staffId?: string;
}

export interface Expense {
  id: string;
  name: string; // Tiền điện, Tiền nhà, ...
  amount: number;
  category: 'FIXED' | 'VARIABLE' | 'MARKETING'; // Định phí, Biến phí
  date: number;
  note?: string;
}

export interface RecipeItem {
  ingredientId: string;
  quantity: number;
}

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  image: string;
  sizes?: ItemSize[]; // New: List of sizes
  recipe?: RecipeItem[]; // New: List of ingredients required
}

// --- New Options Types ---
export type SugarLevel = '0%' | '30%' | '50%' | '70%' | '100%';
export type IceLevel = '0%' | '50%' | '100%' | 'Nóng' | 'Đá riêng';

export interface Topping {
  id: string;
  name: string;
  price: number;
}

export interface OrderItem {
  itemId: string;
  name: string;
  price: number;
  quantity: number;
  note?: string;
  // New fields
  size?: ItemSize; // Selected size
  sugar?: SugarLevel;
  ice?: IceLevel;
  toppings?: Topping[];
}

export interface Order {
  id: string;
  tableId?: string; // Null for Take away
  type: OrderType;
  status: OrderStatus;
  items: OrderItem[];
  timestamp: number;
  total: number;
  discount: number; // Số tiền được giảm
  paymentMethod?: PaymentMethod;
  cancelReason?: string; // Added: Reason for cancellation
  shiftId?: string; // Added: Link to ShiftReport ID used for filtering history by shift
  // New Payment Details
  amountGiven?: number; // Tiền khách đưa
  change?: number; // Tiền thừa
  tip?: number; // Tiền tip
}

export interface Table {
  id: string;
  name: string;
  floor: string; // New: Floor/Zone name
  status: TableStatus;
}

export type AppMode = 'LAUNCHPAD' | 'POS' | 'MANAGER' | 'STAFF' | 'STANDALONE_KITCHEN' | 'STANDALONE_CUSTOMER';

export type ViewMode = 'WAITER' | 'POS' | 'KITCHEN' | 'SCREEN_MANAGER' | 'CUSTOMER' | 'CUSTOMER_MENU' | 'MANAGER' | 'RESERVATION' | 'STAFF_PORTAL' | 'UI_KIT';

export interface CustomerScreenConfig {
  welcomeMessage: string;
  backgroundImage: string;
  showPromotion: boolean;
}

// --- Advanced Promotion Types (Upgraded) ---
export type PromotionType = 'DISCOUNT_BILL' | 'BUY_X_GET_Y' | 'COMBO_FIXED' | 'DISCOUNT_ITEM';
export type PromotionStyle = 'GOLD' | 'PINK' | 'BLUE' | 'GREEN' | 'PURPLE' | 'DARK';
export type DiscountUnit = 'PERCENT' | 'FIXED_AMOUNT';
export type TargetAudience = 'ALL' | 'VIP' | 'MEMBER' | 'NEW_CUSTOMER';

export interface PromotionSchedule {
  startDate: number; // Timestamp
  endDate: number;   // Timestamp
  daysOfWeek: number[]; // 0 (Sun) - 6 (Sat). Empty = All days
  startHour: string; // "08:00"
  endHour: string;   // "11:00"
  isHappyHour?: boolean;
}

// Cấu hình điều kiện cơ bản
export interface PromotionConditions {
  minBillValue?: number;
  minQuantity?: number;
  targetCategory?: string; // For broad category targeting
  weatherCondition?: { type: 'TEMP_BELOW' | 'RAIN', value?: number };
}

// Cấu hình chi tiết cho Combo (Món A + Món B = Giá C)
export interface ComboConfig {
  items: string[]; // List of Item IDs required in the combo
  fixedPrice: number; // The total price for this bundle
}

// Cấu hình cho Buy X Get Y (Mua 1 Tặng 1, Mua 3 Tặng 1...)
export interface BenefitConfig {
  buyItemId?: string; // Nếu null -> áp dụng cho targetCategory
  buyQuantity: number; // Mua bao nhiêu (vd: 1, 2, 3)

  getItemId?: string; // Tặng món gì? (Nếu null -> Tặng chính món đó)
  getQuantity: number; // Tặng bao nhiêu
  discountPercent: number; // 100 = Free, 50 = Giảm 50%
}

export interface PromotionLimits {
  maxUsageTotal?: number; // Toàn bộ chương trình
  maxUsagePerCustomer?: number; // Mỗi khách
  maxDiscountAmount?: number; // Giảm tối đa bao nhiêu tiền (cho %)
}

export interface PromotionStats {
  totalRevenue: number; // Doanh thu mang lại
  totalDiscountGiven: number; // Tổng tiền đã giảm
  usageCount: number; // Số lần dùng
}

export interface Promotion {
  id: string;
  code: string; // New: Mã thẻ (VD: HPH, KM1) - Max 3 chars
  name: string;
  description: string;
  type: PromotionType;
  isActive: boolean;
  priority: number;
  style: PromotionStyle;
  customColor?: string; // New: Hex color code (e.g. #FF5733)

  // Logic
  schedule: PromotionSchedule;
  conditions: PromotionConditions;
  audience: TargetAudience[];

  // Specific Rules
  comboConfig?: ComboConfig;
  benefitConfig?: BenefitConfig;

  // Simple Discount 
  discountValue: number;
  discountUnit: DiscountUnit;

  // Controls
  limits: PromotionLimits;
  stats: PromotionStats;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  points: number;
  lastVisit: number;
  type?: 'NORMAL' | 'MEMBER' | 'VIP'; // New
}

// --- Reservation Types ---
export enum ReservationStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  ARRIVED = 'ARRIVED',
  CANCELLED = 'CANCELLED'
}

export interface Reservation {
  id: string;
  customerName: string;
  phone: string;
  time: number; // Timestamp
  peopleCount: number;
  tableId?: string; // Optional (can allow booking without specific table yet)
  status: ReservationStatus;
  note?: string;
}

// --- Shift Closing Types ---
export interface ShiftReport {
  id: string;
  startTime: number; // Thời điểm bắt đầu ca (hoặc thời điểm chốt ca trước)
  endTime: number; // Thời điểm chốt ca
  totalOrders: number;
  totalRevenue: number;
  revenueByMethod: {
    [key in PaymentMethod]: number;
  };
  // Cash Management
  startCash: number; // Tiền mặt đầu ca
  cashSales: number; // Tiền mặt thu được từ bán hàng
  expectedCash: number; // Tổng lý thuyết (Đầu ca + Bán hàng)
  actualCash: number; // Tiền thực tế đếm được
  variance: number; // Chênh lệch (Thực tế - Lý thuyết)

  staffName?: string;
}

// --- STAFF MANAGEMENT TYPES ---

export type PermissionKey =
  | 'POS_ACCESS'
  | 'KITCHEN_ACCESS'
  | 'MANAGE_MENU'
  | 'MANAGE_STAFF'
  | 'MANAGE_ROLES'
  | 'VIEW_REPORTS'
  | 'SETTINGS_ACCESS';

export interface Permission {
  key: PermissionKey;
  label: string;
  description: string;
}

export interface Role {
  id: string;
  name: string;
  description?: string;
  permissions: PermissionKey[];
  isSystem?: boolean; // System roles cannot be deleted
  color?: string; // UI Color
}

export interface StaffPreferences {
  preferredShifts: ('MORNING' | 'AFTERNOON' | 'EVENING')[];
  unavailableDays: number[]; // 0-6
  maxHoursPerWeek?: number;
}

export interface Staff {
  id: string;
  name: string;
  phone: string;
  roleId: string; // Link to Role.id
  hourlyRate: number; // Mức lương theo giờ
  pinCode: string; // Mã PIN để đăng nhập/chấm công
  isActive: boolean;
  avatar?: string;
  preferences?: StaffPreferences; // NEW: AI Styling
}

// --- ADVANCED SCHEDULING TYPES ---

export interface ShiftTemplate {
  id: string;
  name: string; // "Ca Sáng", "Ca Tối"
  startTime: string; // "07:00"
  endTime: string; // "12:00"
  color: string; // Color code for UI
  requiredRoles?: string[]; // Role IDs required for this shift type (optional)
}

export interface WorkShift {
  id: string;
  staffId: string;
  date: number; // Timestamp start of day
  startTime: string; // "08:00"
  endTime: string; // "16:00"
  templateId?: string; // If created from a template
  note?: string;
  roleId?: string; // Position assigned for this specific shift
  isOvertime?: boolean; // New
}

export type TimeOffStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type TimeOffType = 'LEAVE' | 'SICK' | 'UNPAID';

export interface TimeOffRequest {
  id: string;
  staffId: string;
  startDate: number;
  endDate: number;
  type: TimeOffType;
  reason: string;
  status: TimeOffStatus;
  requestDate: number;
}

export interface ShiftSwapRequest {
  id: string;
  requesterId: string;
  targetStaffId?: string; // Optional: specific person, or open pool
  shiftId: string; // The shift wanting to swap OUT
  targetShiftId?: string; // The shift wanting to swap IN (optional)
  reason?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requestDate: number;
}

export interface TimeLog {
  id: string;
  staffId: string;
  checkIn: number; // Timestamp
  checkOut?: number; // Timestamp
  locationVerified: boolean; // GPS check
  latitude?: number; // New
  longitude?: number; // New
  address?: string; // New: Địa chỉ thực tế
  date: number; // Timestamp start of day
  lateMinutes?: number; // Calculated later
  adjustment?: number; // New: Tiền thưởng/phạt (+/-)
  note?: string; // New: Ghi chú của quản lý
}

export interface PayrollConfig {
  overtimeMultiplier: number; // e.g., 1.5
  latePenaltyPerMinute: number; // e.g., 5000
  standardWorkHours: number; // e.g., 8
}

export type AppFont = 'Roboto' | 'Inter' | 'Montserrat' | 'Playfair Display' | 'Oswald' | 'Lato';
export type BorderRadiusSize = '0px' | '0.5rem' | '1rem' | '1.5rem'; // Sharp, Small, Medium, Large

export interface AppConfig {
  appName: string;
  theme: 'coffee' | 'espresso' | 'moss' | 'terra' | 'industrial' | 'matcha' | 'ocean' | 'berry' | 'dark' | 'custom';
  customColor?: string; // Hex code for custom theme
  fontFamily: AppFont;
  borderRadius: BorderRadiusSize;
  customerScreen: CustomerScreenConfig;
  payroll: PayrollConfig; // NEW
}
