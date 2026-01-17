// SmartCafe POS - Database Seed Script
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Seeding database...');

    // Clean existing data
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.recipeItem.deleteMany();
    await prisma.itemSize.deleteMany();
    await prisma.inventoryTransaction.deleteMany();
    await prisma.timeLog.deleteMany();
    await prisma.workShift.deleteMany();
    await prisma.timeOffRequest.deleteMany();
    await prisma.reservation.deleteMany();
    await prisma.table.deleteMany();
    await prisma.floor.deleteMany();
    await prisma.menuItem.deleteMany();
    await prisma.ingredient.deleteMany();
    await prisma.staff.deleteMany();
    await prisma.role.deleteMany();
    await prisma.customer.deleteMany();
    await prisma.promotion.deleteMany();
    await prisma.topping.deleteMany();
    await prisma.shiftTemplate.deleteMany();
    await prisma.expense.deleteMany();
    await prisma.shiftReport.deleteMany();
    await prisma.appConfig.deleteMany();
    await prisma.branchInventory.deleteMany();
    await prisma.branchMenuPrice.deleteMany();
    await prisma.branch.deleteMany();

    // 0. Create Default Branch
    console.log('Creating default branch...');
    const mainBranch = await prisma.branch.create({
        data: {
            id: 'branch_main',
            name: 'Chi nhánh Chính',
            address: '123 Nguyễn Huệ, Quận 1, TP.HCM',
            phone: '028-1234-5678',
            isMain: true,
            isActive: true
        }
    });

    // 1. Create Roles
    console.log('Creating roles...');
    const roles = await Promise.all([
        prisma.role.create({
            data: {
                id: 'r_super_admin',
                name: 'Super Admin',
                description: 'Quản lý toàn hệ thống đa chi nhánh',
                permissions: ['POS_ACCESS', 'KITCHEN_ACCESS', 'MANAGE_MENU', 'MANAGE_STAFF', 'MANAGE_ROLES', 'VIEW_REPORTS', 'SETTINGS_ACCESS', 'MANAGE_BRANCHES'],
                isSystem: true,
                color: 'bg-purple-100 text-purple-800'
            }
        }),
        prisma.role.create({
            data: {
                id: 'r_manager',
                name: 'Quản lý Cửa hàng',
                description: 'Toàn quyền truy cập hệ thống chi nhánh',
                permissions: ['POS_ACCESS', 'KITCHEN_ACCESS', 'MANAGE_MENU', 'MANAGE_STAFF', 'MANAGE_ROLES', 'VIEW_REPORTS', 'SETTINGS_ACCESS'],
                isSystem: true,
                color: 'bg-red-100 text-red-800'
            }
        }),
        prisma.role.create({
            data: {
                id: 'r_cashier',
                name: 'Thu ngân',
                description: 'Bán hàng và thanh toán',
                permissions: ['POS_ACCESS'],
                isSystem: true,
                color: 'bg-green-100 text-green-800'
            }
        }),
        prisma.role.create({
            data: {
                id: 'r_barista',
                name: 'Pha chế / Bếp',
                description: 'Xem màn hình bếp và cập nhật trạng thái món',
                permissions: ['KITCHEN_ACCESS'],
                isSystem: true,
                color: 'bg-blue-100 text-blue-800'
            }
        }),
        prisma.role.create({
            data: {
                id: 'r_waiter',
                name: 'Phục vụ',
                description: 'Gọi món cho khách (Giới hạn)',
                permissions: [],
                isSystem: true,
                color: 'bg-yellow-100 text-yellow-800'
            }
        })
    ]);

    // 2. Create Floors (linked to main branch)
    console.log('Creating floors...');
    const floor1 = await prisma.floor.create({ data: { id: 'floor1', name: 'Tầng 1', branchId: mainBranch.id } });
    const floor2 = await prisma.floor.create({ data: { id: 'floor2', name: 'Tầng 2', branchId: mainBranch.id } });
    const floor3 = await prisma.floor.create({ data: { id: 'floor3', name: 'Sân thượng', branchId: mainBranch.id } });

    // 3. Create Tables
    console.log('Creating tables...');
    for (let i = 1; i <= 6; i++) {
        await prisma.table.create({
            data: { id: `t${i}`, name: `Bàn ${i}`, floorId: floor1.id, status: 'AVAILABLE' }
        });
    }
    for (let i = 7; i <= 12; i++) {
        await prisma.table.create({
            data: { id: `t${i}`, name: `Bàn ${i}`, floorId: floor2.id, status: 'AVAILABLE' }
        });
    }
    for (let i = 13; i <= 16; i++) {
        await prisma.table.create({
            data: { id: `t${i}`, name: `Bàn ${i}`, floorId: floor3.id, status: 'AVAILABLE' }
        });
    }

    // 4. Create Ingredients
    console.log('Creating ingredients...');
    const ingredients = await Promise.all([
        prisma.ingredient.create({ data: { id: 'i1', name: 'Hạt Arabica Cầu Đất', unit: 'kg', currentStock: 5.5, minStock: 2, costPerUnit: 250000 } }),
        prisma.ingredient.create({ data: { id: 'i2', name: 'Hạt Robusta Buôn Mê', unit: 'kg', currentStock: 12, minStock: 5, costPerUnit: 120000 } }),
        prisma.ingredient.create({ data: { id: 'i3', name: 'Sữa Tươi Thanh Trùng', unit: 'l', currentStock: 24, minStock: 10, costPerUnit: 35000 } }),
        prisma.ingredient.create({ data: { id: 'i4', name: 'Sữa Đặc Ngôi Sao', unit: 'box', currentStock: 45, minStock: 12, costPerUnit: 18000 } }),
        prisma.ingredient.create({ data: { id: 'i5', name: 'Syrup Caramel', unit: 'ml', currentStock: 2500, minStock: 1000, costPerUnit: 200 } }),
        prisma.ingredient.create({ data: { id: 'i6', name: 'Trà Đen Túi Lọc', unit: 'box', currentStock: 8, minStock: 3, costPerUnit: 45000 } }),
        prisma.ingredient.create({ data: { id: 'i7', name: 'Đào Ngâm', unit: 'box', currentStock: 15, minStock: 5, costPerUnit: 65000 } }),
        prisma.ingredient.create({ data: { id: 'i8', name: 'Bột Matcha Nhật', unit: 'g', currentStock: 800, minStock: 200, costPerUnit: 1500 } }),
        prisma.ingredient.create({ data: { id: 'i9', name: 'Đường Phèn', unit: 'kg', currentStock: 10, minStock: 2, costPerUnit: 25000 } }),
        prisma.ingredient.create({ data: { id: 'i10', name: 'Kem Béo Thực Vật', unit: 'ml', currentStock: 3000, minStock: 1000, costPerUnit: 80 } }),
    ]);

    // 5. Create Menu Items with Sizes and Recipes
    console.log('Creating menu items...');
    const menuItems = [
        {
            id: 'm1', name: 'Cà phê Đen', category: 'Cà phê', price: 35000,
            description: 'Cà phê đậm đà, hương thơm mạnh mẽ.',
            image: 'https://picsum.photos/id/1060/200/200',
            sizes: [{ name: 'S', priceAdjustment: 0 }, { name: 'M', priceAdjustment: 5000 }, { name: 'L', priceAdjustment: 10000 }],
            recipe: [{ ingredientId: 'i1', quantity: 0.02 }, { ingredientId: 'i9', quantity: 0.01 }]
        },
        {
            id: 'm2', name: 'Cappuccino', category: 'Cà phê', price: 45000,
            description: 'Espresso kết hợp với sữa nóng và bọt sữa mịn.',
            image: 'https://picsum.photos/id/1062/200/200',
            sizes: [{ name: 'S', priceAdjustment: 0 }, { name: 'M', priceAdjustment: 6000 }],
            recipe: [{ ingredientId: 'i1', quantity: 0.018 }, { ingredientId: 'i3', quantity: 0.15 }]
        },
        {
            id: 'm3', name: 'Bạc Xỉu', category: 'Cà phê', price: 48000,
            description: 'Cà phê sữa ngọt ngào, nhiều sữa ít cà phê.',
            image: 'https://picsum.photos/id/425/200/200',
            sizes: [{ name: 'S', priceAdjustment: 0 }, { name: 'M', priceAdjustment: 5000 }, { name: 'L', priceAdjustment: 10000 }],
            recipe: [{ ingredientId: 'i2', quantity: 0.015 }, { ingredientId: 'i4', quantity: 0.04 }, { ingredientId: 'i3', quantity: 0.06 }]
        },
        {
            id: 'm4', name: 'Cold Brew', category: 'Cà phê', price: 50000,
            description: 'Cà phê ủ lạnh thanh mát, ít chua.',
            image: 'https://picsum.photos/id/76/200/200',
            sizes: [],
            recipe: [{ ingredientId: 'i1', quantity: 0.025 }]
        },
        {
            id: 'm5', name: 'Bánh Sừng Bò', category: 'Bánh', price: 30000,
            description: 'Bánh ngàn lớp giòn rụm, thơm mùi bơ.',
            image: 'https://picsum.photos/id/292/200/200',
            sizes: [], recipe: []
        },
        {
            id: 'm6', name: 'Phô Mai', category: 'Bánh', price: 55000,
            description: 'Bánh phô mai béo ngậy cổ điển.',
            image: 'https://picsum.photos/id/1081/200/200',
            sizes: [], recipe: []
        },
        {
            id: 'm7', name: 'Trà Xanh Nhật', category: 'Trà', price: 40000,
            description: 'Trà Sencha Nhật Bản thanh khiết.',
            image: 'https://picsum.photos/id/225/200/200',
            sizes: [{ name: 'M', priceAdjustment: 0 }, { name: 'L', priceAdjustment: 8000 }],
            recipe: [{ ingredientId: 'i8', quantity: 5 }]
        },
        {
            id: 'm8', name: 'Sinh Tố Dâu', category: 'Đồ uống', price: 60000,
            description: 'Sinh tố dâu tây tươi mát lạnh.',
            image: 'https://picsum.photos/id/326/200/200',
            sizes: [],
            recipe: [{ ingredientId: 'i4', quantity: 0.03 }, { ingredientId: 'i3', quantity: 0.05 }]
        },
        {
            id: 'm9', name: 'Tiramisu', category: 'Bánh', price: 65000,
            description: 'Bánh Ý mềm mịn, vị cacao và rượu nhẹ.',
            image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&q=80&w=200',
            sizes: [], recipe: []
        },
        {
            id: 'm10', name: 'Mousse Chanh Leo', category: 'Bánh', price: 45000,
            description: 'Chua ngọt thanh mát, cốt bánh mềm.',
            image: 'https://images.unsplash.com/photo-1519340333755-56e9c1d04579?auto=format&fit=crop&q=80&w=200',
            sizes: [], recipe: []
        },
        {
            id: 'm11', name: 'Trà Đào Cam Sả', category: 'Trà', price: 55000,
            description: 'Trà đen thơm lừng với đào miếng giòn.',
            image: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&q=80&w=200',
            sizes: [{ name: 'M', priceAdjustment: 0 }, { name: 'L', priceAdjustment: 10000 }],
            recipe: [{ ingredientId: 'i6', quantity: 1 }, { ingredientId: 'i7', quantity: 0.1 }]
        },
        {
            id: 'tp_solo_1', name: 'Chén Trân Châu Đen', category: 'Topping', price: 10000,
            description: 'Trân châu đường đen nấu mới mỗi ngày (chén riêng).',
            image: 'https://images.unsplash.com/photo-1627993079944-e22986422d32?auto=format&fit=crop&q=80&w=200',
            sizes: [], recipe: []
        },
        {
            id: 'tp_solo_2', name: 'Kem Cheese (Ly)', category: 'Topping', price: 15000,
            description: 'Lớp kem phô mai mặn béo ngậy.',
            image: 'https://images.unsplash.com/photo-1579887829663-67706e62e6ac?auto=format&fit=crop&q=80&w=200',
            sizes: [],
            recipe: [{ ingredientId: 'i10', quantity: 50 }]
        }
    ];

    for (const item of menuItems) {
        await prisma.menuItem.create({
            data: {
                id: item.id,
                name: item.name,
                category: item.category,
                price: item.price,
                description: item.description,
                image: item.image,
                sizes: { create: item.sizes },
                recipe: { create: item.recipe }
            }
        });
    }

    // 6. Create Toppings
    console.log('Creating toppings...');
    await prisma.topping.createMany({
        data: [
            { id: 'tp1', name: 'Trân châu đen', price: 5000 },
            { id: 'tp2', name: 'Trân châu trắng', price: 5000 },
            { id: 'tp3', name: 'Thạch trái cây', price: 5000 },
            { id: 'tp4', name: 'Kem Cheese', price: 10000 },
            { id: 'tp5', name: 'Shot Espresso', price: 10000 },
            { id: 'tp6', name: 'Sốt Caramel', price: 5000 },
        ]
    });

    // 7. Create Staff (with passwords for login)
    console.log('Creating staff...');
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash('123456', 10);
    const adminPassword = await bcrypt.hash('admin123', 10);

    const staffList = [
        { id: 's_admin', name: 'Admin Hệ Thống', phone: '0901234567', roleId: 'r_super_admin', hourlyRate: 0, pinCode: '0000', password: hashedPassword, branchId: null },
        { id: 's1', name: 'Nguyễn Quản Lý', phone: '0909111001', roleId: 'r_manager', hourlyRate: 100000, pinCode: '8888', password: hashedPassword, branchId: 'branch_main' },
        { id: 's2', name: 'Trần Thu Ngân', phone: '0909222001', roleId: 'r_cashier', hourlyRate: 35000, pinCode: '1111', password: hashedPassword, branchId: 'branch_main' },
        { id: 's3', name: 'Lê Tính Tiền', phone: '0909222002', roleId: 'r_cashier', hourlyRate: 35000, pinCode: '1112', password: hashedPassword, branchId: 'branch_main' },
        { id: 's4', name: 'Phạm Pha Chế', phone: '0909333001', roleId: 'r_barista', hourlyRate: 40000, pinCode: '2221', password: hashedPassword, branchId: 'branch_main' },
        { id: 's5', name: 'Võ Barista', phone: '0909333002', roleId: 'r_barista', hourlyRate: 42000, pinCode: '2222', password: hashedPassword, branchId: 'branch_main' },
        { id: 's6', name: 'Đặng Cafe', phone: '0909333003', roleId: 'r_barista', hourlyRate: 38000, pinCode: '2223', password: hashedPassword, branchId: 'branch_main' },
        { id: 's7', name: 'Bùi Bartender', phone: '0909333004', roleId: 'r_barista', hourlyRate: 40000, pinCode: '2224', password: hashedPassword, branchId: 'branch_main' },
        { id: 's8', name: 'Hoàng Phục Vụ', phone: '0909444001', roleId: 'r_waiter', hourlyRate: 25000, pinCode: '3331', password: hashedPassword, branchId: 'branch_main' },
        { id: 's9', name: 'Ngô Chạy Bàn', phone: '0909444002', roleId: 'r_waiter', hourlyRate: 25000, pinCode: '3332', password: hashedPassword, branchId: 'branch_main' },
        { id: 's10', name: 'Đỗ Order', phone: '0909444003', roleId: 'r_waiter', hourlyRate: 26000, pinCode: '3333', password: hashedPassword, branchId: 'branch_main' },
        { id: 's11', name: 'Hồ Bưng Bê', phone: '0909444004', roleId: 'r_waiter', hourlyRate: 24000, pinCode: '3334', password: hashedPassword, branchId: 'branch_main' },
    ];

    for (const staff of staffList) {
        await prisma.staff.create({ data: staff });
    }

    // 8. Create Customers
    console.log('Creating customers...');
    await prisma.customer.createMany({
        data: [
            { id: 'c1', name: 'Nguyễn Văn A', phone: '0901234567', points: 150, lastVisit: new Date(Date.now() - 86400000) },
            { id: 'c2', name: 'Trần Thị B', phone: '0912345678', points: 340, lastVisit: new Date(Date.now() - 172800000) },
            { id: 'c3', name: 'Lê Văn C', phone: '0987654321', points: 50, lastVisit: new Date(Date.now() - 604800000) },
            { id: 'c4', name: 'Phạm Thị D', phone: '0933444555', points: 200, lastVisit: new Date(Date.now() - 432000000) },
            { id: 'c5', name: 'Hoàng Văn E', phone: '0911223344', points: 10, lastVisit: new Date(Date.now() - 2000000) },
        ]
    });

    // 9. Create Shift Templates
    console.log('Creating shift templates...');
    await prisma.shiftTemplate.createMany({
        data: [
            { id: 'st_morning', name: 'Ca Sáng', startTime: '07:00', endTime: '12:00', color: 'bg-blue-100 text-blue-700' },
            { id: 'st_afternoon', name: 'Ca Chiều', startTime: '12:00', endTime: '18:00', color: 'bg-orange-100 text-orange-700' },
            { id: 'st_evening', name: 'Ca Tối', startTime: '18:00', endTime: '22:00', color: 'bg-purple-100 text-purple-700' },
            { id: 'st_full', name: 'Full-time', startTime: '08:00', endTime: '17:00', color: 'bg-green-100 text-green-700' },
        ]
    });

    // 10. Create Promotions
    console.log('Creating promotions...');
    const now = Date.now();
    await prisma.promotion.createMany({
        data: [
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
                schedule: { startDate: now - 86400000, endDate: now + 86400000 * 30, daysOfWeek: [], startHour: '06:00', endHour: '11:00' },
                conditions: { targetCategory: 'Cà phê' },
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
                schedule: { startDate: now - 86400000, endDate: now + 86400000 * 30, daysOfWeek: [], startHour: '14:00', endHour: '17:00', isHappyHour: true },
                conditions: { targetCategory: 'Trà' },
                audience: ['ALL'],
                discountValue: 0,
                discountUnit: 'PERCENT',
                limits: {},
                stats: { totalRevenue: 800000, totalDiscountGiven: 400000, usageCount: 15 },
                benefitConfig: { buyQuantity: 1, getQuantity: 1, discountPercent: 100 }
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
                schedule: { startDate: now - 86400000, endDate: now + 86400000 * 7, daysOfWeek: [], startHour: '00:00', endHour: '23:59' },
                conditions: { minBillValue: 100000 },
                audience: ['ALL'],
                discountValue: 10,
                discountUnit: 'PERCENT',
                limits: { maxDiscountAmount: 50000 },
                stats: { totalRevenue: 0, totalDiscountGiven: 0, usageCount: 0 }
            }
        ]
    });

    // 11. Create Expenses
    console.log('Creating expenses...');
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    await prisma.expense.createMany({
        data: [
            { id: 'ex1', name: 'Tiền thuê mặt bằng T10', amount: 15000000, category: 'FIXED', date: new Date(startOfToday.getTime() - 86400000 * 15) },
            { id: 'ex2', name: 'Tiền điện T10', amount: 3500000, category: 'VARIABLE', date: new Date(startOfToday.getTime() - 86400000 * 5) },
            { id: 'ex3', name: 'Internet Viettel', amount: 300000, category: 'FIXED', date: new Date(startOfToday.getTime() - 86400000 * 20) },
            { id: 'ex4', name: 'In ấn Menu mới', amount: 1200000, category: 'MARKETING', date: new Date(startOfToday.getTime() - 86400000 * 10) },
            { id: 'ex5', name: 'Sửa máy pha cafe', amount: 500000, category: 'VARIABLE', date: new Date(startOfToday.getTime() - 86400000 * 2) },
            { id: 'ex6', name: 'Mua ly nhựa (1000 cái)', amount: 800000, category: 'VARIABLE', date: new Date(startOfToday.getTime() - 86400000 * 12) },
            { id: 'ex7', name: 'Chạy Ads Facebook', amount: 2000000, category: 'MARKETING', date: new Date(startOfToday.getTime() - 86400000 * 25) },
            { id: 'ex8', name: 'Tiền nước T10', amount: 1200000, category: 'VARIABLE', date: new Date(startOfToday.getTime() - 86400000 * 4) },
        ]
    });

    // 12. Create Sample Orders (30 days history)
    console.log('Creating sample orders...');
    const menuItemIds = menuItems.slice(0, 8).map(m => ({ id: m.id, name: m.name, price: m.price }));
    const paymentMethods = ['CASH', 'TRANSFER', 'CARD'];

    for (let day = 0; day < 30; day++) {
        const date = new Date();
        date.setDate(date.getDate() - day);
        const dayOfWeek = date.getDay();
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 5 || dayOfWeek === 6;
        const orderCount = Math.floor(Math.random() * 20) + (isWeekend ? 30 : 15);

        for (let j = 0; j < orderCount; j++) {
            const hour = Math.floor(Math.random() * 12) + 7;
            const orderTime = new Date(date);
            orderTime.setHours(hour, Math.floor(Math.random() * 60), 0, 0);

            const itemCount = Math.floor(Math.random() * 3) + 1;
            let total = 0;
            const orderItems: { menuItemId: string; name: string; price: number; quantity: number }[] = [];

            for (let k = 0; k < itemCount; k++) {
                const item = menuItemIds[Math.floor(Math.random() * menuItemIds.length)];
                const qty = Math.floor(Math.random() * 2) + 1;
                total += item.price * qty;
                orderItems.push({ menuItemId: item.id, name: item.name, price: item.price, quantity: qty });
            }

            await prisma.order.create({
                data: {
                    id: `ord_${day}_${j}`,
                    type: Math.random() > 0.4 ? 'DINE_IN' : 'TAKE_AWAY',
                    status: 'COMPLETED',
                    total,
                    discount: 0,
                    paymentMethod: paymentMethods[Math.floor(Math.random() * paymentMethods.length)],
                    tableId: Math.random() > 0.4 ? `t${Math.floor(Math.random() * 10) + 1}` : null,
                    createdAt: orderTime,
                    updatedAt: orderTime,
                    items: { create: orderItems }
                }
            });
        }
    }

    // 13. Create Reservations
    console.log('Creating reservations...');
    await prisma.reservation.createMany({
        data: [
            { id: 'res1', customerName: 'Anh Minh', phone: '0912345678', peopleCount: 4, time: new Date(Date.now() + 3600000), status: 'CONFIRMED', tableId: 't1' },
            { id: 'res2', customerName: 'Chị Lan', phone: '0987654321', peopleCount: 2, time: new Date(Date.now() + 7200000), status: 'PENDING' },
            { id: 'res3', customerName: 'Nhóm Cty ABC', phone: '0909090909', peopleCount: 10, time: new Date(startOfToday.getTime() + 86400000 + 36000000), status: 'CONFIRMED', note: 'Cần không gian yên tĩnh' },
        ]
    });

    // 14. Create Work Shifts (current month)
    console.log('Creating work shifts...');
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

    for (let day = 1; day <= daysInMonth; day++) {
        const dateTimestamp = new Date(currentYear, currentMonth, day);
        for (let i = 0; i < staffList.length; i++) {
            if ((day + i) % 7 === 0) continue; // Some days off

            const staff = staffList[i];
            const isMorning = (Math.floor((day - 1) / 7) + i) % 2 === 0;

            await prisma.workShift.create({
                data: {
                    id: `sh_${day}_${staff.id}`,
                    staffId: staff.id,
                    date: dateTimestamp,
                    startTime: isMorning ? '07:00' : '15:00',
                    endTime: isMorning ? '15:00' : '23:00',
                    note: isMorning ? 'Ca Sáng' : 'Ca Tối'
                }
            });
        }
    }

    // 15. Create Time Logs (last 3 days)
    console.log('Creating time logs...');
    for (let i = 0; i < 3; i++) {
        const logDate = new Date();
        logDate.setDate(logDate.getDate() - i);
        logDate.setHours(0, 0, 0, 0);

        for (const staff of staffList.slice(0, 6)) {
            if (Math.random() > 0.9) continue; // Some missed check-ins

            const checkInHour = i % 2 === 0 ? 7 : 15;
            const checkIn = new Date(logDate);
            checkIn.setHours(checkInHour, Math.floor(Math.random() * 15), 0);

            const checkOut = i > 0 ? new Date(logDate) : undefined;
            if (checkOut) checkOut.setHours(checkInHour + 8, Math.floor(Math.random() * 30), 0);

            await prisma.timeLog.create({
                data: {
                    staffId: staff.id,
                    date: logDate,
                    checkIn,
                    checkOut,
                    locationVerified: true,
                    latitude: 10.762622 + (Math.random() * 0.01 - 0.005),
                    longitude: 106.660172 + (Math.random() * 0.01 - 0.005)
                }
            });
        }
    }

    // 16. Create App Config
    console.log('Creating app config...');
    await prisma.appConfig.create({
        data: {
            id: 'default',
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
    });

    console.log('✅ Seeding completed!');

    // Print summary
    const counts = {
        roles: await prisma.role.count(),
        staff: await prisma.staff.count(),
        customers: await prisma.customer.count(),
        menuItems: await prisma.menuItem.count(),
        tables: await prisma.table.count(),
        orders: await prisma.order.count(),
        promotions: await prisma.promotion.count(),
        ingredients: await prisma.ingredient.count(),
    };
    console.log('\n📊 Database Summary:');
    console.log(`   Roles: ${counts.roles}`);
    console.log(`   Staff: ${counts.staff}`);
    console.log(`   Customers: ${counts.customers}`);
    console.log(`   Menu Items: ${counts.menuItems}`);
    console.log(`   Tables: ${counts.tables}`);
    console.log(`   Orders: ${counts.orders}`);
    console.log(`   Promotions: ${counts.promotions}`);
    console.log(`   Ingredients: ${counts.ingredients}`);
}

main()
    .catch((e) => {
        console.error('❌ Seed failed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
