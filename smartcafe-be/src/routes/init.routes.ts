/**
 * Init Routes - Load all initial data for frontend
 * 
 * This single endpoint returns all data needed to initialize the frontend,
 * replacing the mock API's getInitialData function.
 */

import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

/**
 * GET /api/init
 * Returns all initial data for the application
 * Query params:
 *   - branchId: Optional branch ID to filter branch-specific data
 */
router.get('/', async (req, res) => {
    try {
        const branchId = req.query.branchId as string | undefined;

        // Branch filter for branch-specific data
        const branchFilter = branchId ? { branchId } : {};
        const branchFloorFilter = branchId ? { floor: { branchId } } : {};

        // Fetch all data in parallel
        const [
            menuItems,
            tables,
            floors,
            orders,
            promotions,
            customers,
            ingredients,
            inventoryHistory,
            expenses,
            staff,
            roles,
            workShifts,
            shiftTemplates,
            timeLogs,
            timeOffRequests,
            reservations,
            shiftHistory,
            config,
            toppings,
            branches
        ] = await Promise.all([
            // Menu items with sizes and recipes (global - not filtered by branch)
            prisma.menuItem.findMany({
                include: {
                    sizes: true,
                    recipe: true
                }
            }),
            // Tables with floor info (filtered by branch)
            prisma.table.findMany({
                where: branchFloorFilter,
                include: { floor: true }
            }),
            // Floors (filtered by branch)
            prisma.floor.findMany({
                where: branchFilter
            }),
            // Orders with items (filtered by branch, last 30 days + today's active)
            prisma.order.findMany({
                where: {
                    ...(branchId ? { branchId } : {}),
                    OR: [
                        { status: { in: ['PENDING', 'PREPARING', 'READY', 'SERVED'] } },
                        { createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } }
                    ]
                },
                include: { items: true },
                orderBy: { createdAt: 'desc' }
            }),
            // Promotions (global)
            prisma.promotion.findMany(),
            // Customers (global)
            prisma.customer.findMany(),
            // Ingredients (global)
            prisma.ingredient.findMany(),
            // Inventory history (filtered by branch)
            prisma.inventoryTransaction.findMany({
                where: {
                    ...(branchId ? { branchId } : {}),
                    createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
                },
                orderBy: { createdAt: 'desc' }
            }),
            // Expenses (filtered by branch)
            prisma.expense.findMany({
                where: {
                    ...(branchId ? { branchId } : {}),
                    date: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
                },
                orderBy: { date: 'desc' }
            }),
            // Staff with role (filtered by branch, but include null branchId for floating staff)
            prisma.staff.findMany({
                where: branchId ? { OR: [{ branchId }, { branchId: null }] } : {},
                include: { role: true }
            }),
            // Roles
            prisma.role.findMany(),
            // Work shifts (current month)
            prisma.workShift.findMany({
                where: {
                    date: {
                        gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
                        lte: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0)
                    }
                }
            }),
            // Shift templates
            prisma.shiftTemplate.findMany(),
            // Time logs (last 7 days)
            prisma.timeLog.findMany({
                where: { date: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
                orderBy: { date: 'desc' }
            }),
            // Time off requests
            prisma.timeOffRequest.findMany({
                orderBy: { requestDate: 'desc' }
            }),
            // Reservations (today and future)
            prisma.reservation.findMany({
                where: { time: { gte: new Date() } },
                orderBy: { time: 'asc' }
            }),
            // Shift reports (last 30 days)
            prisma.shiftReport.findMany({
                where: { endTime: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
                orderBy: { endTime: 'desc' }
            }),
            // App config
            prisma.appConfig.findFirst(),
            // Toppings
            prisma.topping.findMany(),
            // Branches (for branch switching)
            prisma.branch.findMany({ where: { isActive: true } })
        ]);

        // Transform data to match frontend format
        const transformedData = {
            menuItems: menuItems.map(item => ({
                id: item.id,
                name: item.name,
                category: item.category,
                price: item.price,
                description: item.description,
                image: item.image,
                sizes: item.sizes.map(s => ({ name: s.name, priceAdjustment: s.priceAdjustment })),
                recipe: item.recipe.map(r => ({ ingredientId: r.ingredientId, quantity: r.quantity }))
            })),
            tables: tables.map(t => ({
                id: t.id,
                name: t.name,
                floor: t.floor.name,
                status: t.status
            })),
            floors: floors.map(f => f.name),
            orders: orders.map(o => ({
                id: o.id,
                tableId: o.tableId,
                type: o.type,
                status: o.status,
                items: o.items.map(i => ({
                    itemId: i.menuItemId,
                    name: i.name,
                    price: i.price,
                    quantity: i.quantity,
                    note: i.note,
                    size: i.size ? { name: i.size, priceAdjustment: 0 } : undefined,
                    sugar: i.sugar,
                    ice: i.ice,
                    toppings: i.toppings
                })),
                timestamp: o.createdAt.getTime(),
                total: o.total,
                discount: o.discount,
                paymentMethod: o.paymentMethod,
                cancelReason: o.cancelReason,
                shiftId: o.shiftId,
                amountGiven: o.amountGiven,
                change: o.change,
                tip: o.tip
            })),
            promotions: promotions.map(p => ({
                id: p.id,
                code: p.code,
                name: p.name,
                description: p.description,
                type: p.type,
                isActive: p.isActive,
                priority: p.priority,
                style: p.style,
                customColor: p.customColor,
                schedule: p.schedule,
                conditions: p.conditions,
                audience: p.audience,
                comboConfig: p.comboConfig,
                benefitConfig: p.benefitConfig,
                discountValue: p.discountValue,
                discountUnit: p.discountUnit,
                limits: p.limits,
                stats: p.stats
            })),
            customers: customers.map(c => ({
                id: c.id,
                name: c.name,
                phone: c.phone,
                points: c.points,
                type: c.type,
                lastVisit: c.lastVisit.getTime()
            })),
            ingredients: ingredients.map(i => ({
                id: i.id,
                name: i.name,
                unit: i.unit,
                currentStock: i.currentStock,
                minStock: i.minStock,
                costPerUnit: i.costPerUnit
            })),
            inventoryHistory: inventoryHistory.map(t => ({
                id: t.id,
                ingredientId: t.ingredientId,
                type: t.type,
                quantity: t.quantity,
                cost: t.cost,
                date: t.createdAt.getTime(),
                reason: t.reason,
                staffId: t.staffId
            })),
            expenses: expenses.map(e => ({
                id: e.id,
                name: e.name,
                amount: e.amount,
                category: e.category,
                date: e.date.getTime(),
                note: e.note
            })),
            staff: staff.map(s => ({
                id: s.id,
                name: s.name,
                phone: s.phone,
                roleId: s.roleId,
                hourlyRate: s.hourlyRate,
                pinCode: s.pinCode,
                isActive: s.isActive,
                avatar: s.avatar,
                preferences: s.preferences
            })),
            roles: roles.map(r => ({
                id: r.id,
                name: r.name,
                description: r.description,
                permissions: r.permissions,
                isSystem: r.isSystem,
                color: r.color
            })),
            workShifts: workShifts.map(w => ({
                id: w.id,
                staffId: w.staffId,
                date: w.date.getTime(),
                startTime: w.startTime,
                endTime: w.endTime,
                templateId: w.templateId,
                note: w.note,
                roleId: w.roleId,
                isOvertime: w.isOvertime
            })),
            shiftTemplates: shiftTemplates.map(t => ({
                id: t.id,
                name: t.name,
                startTime: t.startTime,
                endTime: t.endTime,
                color: t.color
            })),
            timeLogs: timeLogs.map(l => ({
                id: l.id,
                staffId: l.staffId,
                date: l.date.getTime(),
                checkIn: l.checkIn.getTime(),
                checkOut: l.checkOut?.getTime(),
                locationVerified: l.locationVerified,
                latitude: l.latitude,
                longitude: l.longitude,
                address: l.address,
                lateMinutes: l.lateMinutes,
                adjustment: l.adjustment,
                note: l.note
            })),
            timeOffRequests: timeOffRequests.map(r => ({
                id: r.id,
                staffId: r.staffId,
                startDate: r.startDate.getTime(),
                endDate: r.endDate.getTime(),
                type: r.type,
                reason: r.reason,
                status: r.status,
                requestDate: r.requestDate.getTime()
            })),
            reservations: reservations.map(r => ({
                id: r.id,
                customerName: r.customerName,
                phone: r.phone,
                peopleCount: r.peopleCount,
                time: r.time.getTime(),
                status: r.status,
                note: r.note,
                tableId: r.tableId
            })),
            shiftHistory: shiftHistory.map(s => ({
                id: s.id,
                startTime: s.startTime.getTime(),
                endTime: s.endTime.getTime(),
                totalOrders: s.totalOrders,
                totalRevenue: s.totalRevenue,
                revenueByMethod: s.revenueByMethod,
                startCash: s.startCash,
                cashSales: s.cashSales,
                expectedCash: s.expectedCash,
                actualCash: s.actualCash,
                variance: s.variance,
                staffName: s.staffName
            })),
            toppings: toppings.map(t => ({
                id: t.id,
                name: t.name,
                price: t.price
            })),
            config: config ? {
                appName: config.appName,
                theme: config.theme,
                customColor: config.customColor,
                fontFamily: config.fontFamily,
                borderRadius: config.borderRadius,
                customerScreen: config.customerScreen,
                payroll: config.payroll
            } : undefined
        };

        res.json(transformedData);
    } catch (error) {
        console.error('Error fetching initial data:', error);
        res.status(500).json({ error: 'Failed to fetch initial data' });
    }
});

export { router as initRouter };
