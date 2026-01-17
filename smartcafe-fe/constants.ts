
import { MenuItem, Table, TableStatus, Topping, SugarLevel, IceLevel, Promotion, Permission, Role, ShiftTemplate } from './types';

export const MENU_ITEMS: MenuItem[] = [
  // Cà phê
  {
    id: 'm1',
    name: 'Cà phê Đen',
    category: 'Cà phê',
    price: 35000,
    description: 'Cà phê đậm đà, hương thơm mạnh mẽ.',
    image: 'https://picsum.photos/id/1060/200/200',
    sizes: [
      { name: 'S', priceAdjustment: 0 },
      { name: 'M', priceAdjustment: 5000 },
      { name: 'L', priceAdjustment: 10000 }
    ],
    recipe: [
      { ingredientId: 'i1', quantity: 0.02 }, // 20g cafe hạt
      { ingredientId: 'i9', quantity: 0.01 }  // 10g đường
    ]
  },
  {
    id: 'm2',
    name: 'Cappuccino',
    category: 'Cà phê',
    price: 45000,
    description: 'Espresso kết hợp với sữa nóng và bọt sữa mịn.',
    image: 'https://picsum.photos/id/1062/200/200',
    sizes: [
      { name: 'S', priceAdjustment: 0 },
      { name: 'M', priceAdjustment: 6000 }
    ],
    recipe: [
      { ingredientId: 'i1', quantity: 0.018 }, // 18g cafe
      { ingredientId: 'i3', quantity: 0.15 }   // 150ml sữa tươi
    ]
  },
  {
    id: 'm3',
    name: 'Bạc Xỉu',
    category: 'Cà phê',
    price: 48000,
    description: 'Cà phê sữa ngọt ngào, nhiều sữa ít cà phê.',
    image: 'https://picsum.photos/id/425/200/200',
    sizes: [
      { name: 'S', priceAdjustment: 0 },
      { name: 'M', priceAdjustment: 5000 },
      { name: 'L', priceAdjustment: 10000 }
    ],
    recipe: [
      { ingredientId: 'i2', quantity: 0.015 }, // 15g Robusta
      { ingredientId: 'i4', quantity: 0.04 },  // 40g sữa đặc
      { ingredientId: 'i3', quantity: 0.06 }   // 60ml sữa tươi
    ]
  },
  {
    id: 'm4',
    name: 'Cold Brew',
    category: 'Cà phê',
    price: 50000,
    description: 'Cà phê ủ lạnh thanh mát, ít chua.',
    image: 'https://picsum.photos/id/76/200/200',
    recipe: [
      { ingredientId: 'i1', quantity: 0.025 }
    ]
  },
  // Bánh
  {
    id: 'm5',
    name: 'Bánh Sừng Bò',
    category: 'Bánh',
    price: 30000,
    description: 'Bánh ngàn lớp giòn rụm, thơm mùi bơ.',
    image: 'https://picsum.photos/id/292/200/200'
  },
  {
    id: 'm6',
    name: 'Phô Mai',
    category: 'Bánh', // Đổi category thành Bánh cho dễ gộp Combo
    price: 55000,
    description: 'Bánh phô mai béo ngậy cổ điển.',
    image: 'https://picsum.photos/id/1081/200/200'
  },
  {
    id: 'm9',
    name: 'Tiramisu',
    category: 'Bánh',
    price: 65000,
    description: 'Bánh Ý mềm mịn, vị cacao và rượu nhẹ.',
    image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&q=80&w=200'
  },
  {
    id: 'm10',
    name: 'Mousse Chanh Leo',
    category: 'Bánh',
    price: 45000,
    description: 'Chua ngọt thanh mát, cốt bánh mềm.',
    image: 'https://images.unsplash.com/photo-1519340333755-56e9c1d04579?auto=format&fit=crop&q=80&w=200'
  },
  // Trà
  {
    id: 'm7',
    name: 'Trà Xanh Nhật',
    category: 'Trà',
    price: 40000,
    description: 'Trà Sencha Nhật Bản thanh khiết.',
    image: 'https://picsum.photos/id/225/200/200',
    sizes: [
      { name: 'M', priceAdjustment: 0 },
      { name: 'L', priceAdjustment: 8000 }
    ],
    recipe: [
      { ingredientId: 'i8', quantity: 5 } // 5g bột matcha
    ]
  },
  {
    id: 'm11',
    name: 'Trà Đào Cam Sả',
    category: 'Trà',
    price: 55000,
    description: 'Trà đen thơm lừng với đào miếng giòn.',
    image: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&q=80&w=200',
    sizes: [
      { name: 'M', priceAdjustment: 0 },
      { name: 'L', priceAdjustment: 10000 }
    ],
    recipe: [
      { ingredientId: 'i6', quantity: 1 }, // 1 túi lọc
      { ingredientId: 'i7', quantity: 0.1 } // 2 miếng đào ~ 0.1 hộp (ví dụ)
    ]
  },
  // Đồ uống
  {
    id: 'm8',
    name: 'Sinh Tố Dâu',
    category: 'Đồ uống',
    price: 60000,
    description: 'Sinh tố dâu tây tươi mát lạnh.',
    image: 'https://picsum.photos/id/326/200/200',
    recipe: [
      { ingredientId: 'i4', quantity: 0.03 },
      { ingredientId: 'i3', quantity: 0.05 }
    ]
  },
  // Topping Bán Lẻ (Standalone)
  {
    id: 'tp_solo_1',
    name: 'Chén Trân Châu Đen',
    category: 'Topping',
    price: 10000,
    description: 'Trân châu đường đen nấu mới mỗi ngày (chén riêng).',
    image: 'https://images.unsplash.com/photo-1627993079944-e22986422d32?auto=format&fit=crop&q=80&w=200'
  },
  {
    id: 'tp_solo_2',
    name: 'Kem Cheese (Ly)',
    category: 'Topping',
    price: 15000,
    description: 'Lớp kem phô mai mặn béo ngậy.',
    image: 'https://images.unsplash.com/photo-1579887829663-67706e62e6ac?auto=format&fit=crop&q=80&w=200',
    recipe: [
      { ingredientId: 'i10', quantity: 50 } // 50ml kem béo
    ]
  }
];

// Updated Table Structure with Floors
export const TABLES: Table[] = [
  ...Array.from({ length: 6 }, (_, i) => ({
    id: `t${i + 1}`,
    name: `Bàn ${i + 1}`,
    floor: 'Tầng 1',
    status: TableStatus.AVAILABLE
  })),
  ...Array.from({ length: 6 }, (_, i) => ({
    id: `t${i + 7}`,
    name: `Bàn ${i + 7}`,
    floor: 'Tầng 2',
    status: TableStatus.AVAILABLE
  })),
  ...Array.from({ length: 4 }, (_, i) => ({
    id: `t${i + 13}`,
    name: `Bàn ${i + 13}`,
    floor: 'Sân thượng',
    status: TableStatus.AVAILABLE
  }))
];

export const CATEGORIES = ['Tất cả', 'Cà phê', 'Trà', 'Bánh', 'Topping', 'Đồ uống'];

// --- Options Constants ---

export const SUGAR_OPTIONS: SugarLevel[] = ['0%', '30%', '50%', '70%', '100%'];
export const ICE_OPTIONS: IceLevel[] = ['Nóng', '0%', '50%', '100%', 'Đá riêng'];

export const TOPPING_OPTIONS: Topping[] = [
  { id: 'tp1', name: 'Trân châu đen', price: 5000 },
  { id: 'tp2', name: 'Trân châu trắng', price: 5000 },
  { id: 'tp3', name: 'Thạch trái cây', price: 5000 },
  { id: 'tp4', name: 'Kem Cheese', price: 10000 },
  { id: 'tp5', name: 'Shot Espresso', price: 10000 },
  { id: 'tp6', name: 'Sốt Caramel', price: 5000 },
];

export const DRINK_CATEGORIES = ['Cà phê', 'Trà', 'Đồ uống'];

// --- Promotions (Updated Mock) ---
export const PROMOTIONS: Promotion[] = [
  {
    id: 'promo_combo_morning',
    code: 'CB1',
    name: 'Combo Sáng',
    description: 'Giảm 15k khi mua 1 Cà phê + 1 Bánh (Chỉ buổi sáng).',
    type: 'COMBO_FIXED',
    isActive: true,
    priority: 10,
    style: 'GOLD',
    customColor: '#F59E0B',
    schedule: {
      startDate: Date.now() - 86400000, // Yesterday
      endDate: Date.now() + 86400000 * 30, // +30 days
      daysOfWeek: [], // All days
      startHour: '06:00',
      endHour: '11:00'
    },
    conditions: {
      targetCategory: 'Cà phê',
    },
    audience: ['ALL'],
    discountValue: 15000,
    discountUnit: 'FIXED_AMOUNT',
    limits: { maxUsagePerCustomer: 1 },
    stats: { totalRevenue: 1500000, totalDiscountGiven: 300000, usageCount: 20 }
  },
  {
    id: 'promo_b1g1_tea',
    code: 'HPH',
    name: 'Happy Hour',
    description: 'Mua 2 ly Trà tính tiền 1 (14h - 17h).',
    type: 'BUY_X_GET_Y',
    isActive: true,
    priority: 20,
    style: 'GREEN',
    customColor: '#10B981',
    schedule: {
      startDate: Date.now() - 86400000,
      endDate: Date.now() + 86400000 * 30,
      daysOfWeek: [],
      startHour: '14:00',
      endHour: '17:00',
      isHappyHour: true
    },
    conditions: {
      targetCategory: 'Trà'
    },
    audience: ['ALL'],
    discountValue: 0,
    discountUnit: 'PERCENT',
    limits: {},
    stats: { totalRevenue: 800000, totalDiscountGiven: 400000, usageCount: 15 },
    benefitConfig: {
      buyQuantity: 1,
      getQuantity: 1,
      discountPercent: 100
    }
  },
  {
    id: 'promo_discount_all',
    code: 'OPN',
    name: 'Khai Trương',
    description: 'Giảm 10% Tổng Bill.',
    type: 'DISCOUNT_BILL',
    isActive: false,
    priority: 5,
    style: 'PINK',
    customColor: '#EC4899',
    schedule: {
      startDate: Date.now() - 86400000,
      endDate: Date.now() + 86400000 * 7,
      daysOfWeek: [],
      startHour: '00:00',
      endHour: '23:59'
    },
    conditions: {
      minBillValue: 100000
    },
    audience: ['ALL'],
    discountValue: 10,
    discountUnit: 'PERCENT',
    limits: { maxDiscountAmount: 50000 },
    stats: { totalRevenue: 0, totalDiscountGiven: 0, usageCount: 0 }
  }
];

// --- ROLES & PERMISSIONS ---

export const SYSTEM_PERMISSIONS: Permission[] = [
  { key: 'POS_ACCESS', label: 'Truy cập Thu Ngân', description: 'Cho phép sử dụng màn hình bán hàng, thanh toán.' },
  { key: 'KITCHEN_ACCESS', label: 'Truy cập Bếp', description: 'Xem danh sách món cần chế biến.' },
  { key: 'MANAGE_MENU', label: 'Quản lý Menu', description: 'Thêm, sửa, xóa món ăn và danh mục.' },
  { key: 'MANAGE_STAFF', label: 'Quản lý Nhân sự', description: 'Xem danh sách, thêm nhân viên, xếp lịch.' },
  { key: 'MANAGE_ROLES', label: 'Phân quyền', description: 'Tạo vai trò và cấp quyền truy cập.' },
  { key: 'VIEW_REPORTS', label: 'Xem Báo cáo', description: 'Xem doanh thu, thống kê bán hàng.' },
  { key: 'SETTINGS_ACCESS', label: 'Cấu hình', description: 'Chỉnh sửa thông tin quán, máy in, giao diện.' },
];

export const DEFAULT_ROLES: Role[] = [
  {
    id: 'r_manager',
    name: 'Quản lý Cửa hàng',
    description: 'Toàn quyền truy cập hệ thống',
    permissions: ['POS_ACCESS', 'KITCHEN_ACCESS', 'MANAGE_MENU', 'MANAGE_STAFF', 'MANAGE_ROLES', 'VIEW_REPORTS', 'SETTINGS_ACCESS'],
    isSystem: true,
    color: 'bg-red-100 text-red-800'
  },
  {
    id: 'r_cashier',
    name: 'Thu ngân',
    description: 'Bán hàng và thanh toán',
    permissions: ['POS_ACCESS'],
    isSystem: true,
    color: 'bg-green-100 text-green-800'
  },
  {
    id: 'r_barista',
    name: 'Pha chế / Bếp',
    description: 'Xem màn hình bếp và cập nhật trạng thái món',
    permissions: ['KITCHEN_ACCESS'],
    isSystem: true,
    color: 'bg-blue-100 text-blue-800'
  },
  {
    id: 'r_waiter',
    name: 'Phục vụ',
    description: 'Gọi món cho khách (Giới hạn)',
    permissions: [],
    isSystem: true,
    color: 'bg-yellow-100 text-yellow-800'
  }
];

// --- SHIFT TEMPLATES (NEW) ---
export const SHIFT_TEMPLATES: ShiftTemplate[] = [
  { id: 'st_morning', name: 'Ca Sáng', startTime: '07:00', endTime: '12:00', color: 'bg-blue-100 text-blue-700' },
  { id: 'st_afternoon', name: 'Ca Chiều', startTime: '12:00', endTime: '18:00', color: 'bg-orange-100 text-orange-700' },
  { id: 'st_evening', name: 'Ca Tối', startTime: '18:00', endTime: '22:00', color: 'bg-purple-100 text-purple-700' },
  { id: 'st_full', name: 'Full-time', startTime: '08:00', endTime: '17:00', color: 'bg-green-100 text-green-700' },
];
