/**
 * Report Routes - Shift reports and analytics
 */

import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// GET /api/reports/shifts - Get shift history
router.get('/shifts', async (req, res) => {
    try {
        const { days } = req.query;
        const where: any = {};

        if (days) {
            where.endTime = { gte: new Date(Date.now() - parseInt(days as string) * 24 * 60 * 60 * 1000) };
        }

        const shifts = await prisma.shiftReport.findMany({
            where,
            orderBy: { endTime: 'desc' }
        });

        res.json(shifts.map(s => ({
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
        })));
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch shift reports' });
    }
});

// POST /api/reports/shifts - Close shift and create report
router.post('/shifts', async (req, res) => {
    try {
        const {
            id, startTime, endTime, totalOrders, totalRevenue,
            revenueByMethod, startCash, cashSales, expectedCash, actualCash, variance, staffName
        } = req.body;

        const report = await prisma.shiftReport.create({
            data: {
                id,
                startTime: new Date(startTime),
                endTime: new Date(endTime),
                totalOrders,
                totalRevenue,
                revenueByMethod,
                startCash,
                cashSales,
                expectedCash,
                actualCash,
                variance,
                staffName
            }
        });

        // Tag completed orders with this shift ID
        await prisma.order.updateMany({
            where: {
                status: { in: ['COMPLETED', 'CANCELLED'] },
                shiftId: null
            },
            data: { shiftId: report.id }
        });

        res.status(201).json({
            ...report,
            startTime: report.startTime.getTime(),
            endTime: report.endTime.getTime()
        });
    } catch (error) {
        console.error('Error creating shift report:', error);
        res.status(500).json({ error: 'Failed to create shift report' });
    }
});

// GET /api/reports/revenue - Get revenue summary
router.get('/revenue', async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const end = endDate ? new Date(endDate as string) : new Date();

        const orders = await prisma.order.findMany({
            where: {
                status: 'COMPLETED',
                createdAt: { gte: start, lte: end }
            }
        });

        const totalRevenue = orders.reduce((sum, o) => sum + o.total - o.discount, 0);
        const totalOrders = orders.length;
        const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

        // Revenue by payment method
        const revenueByMethod: Record<string, number> = { CASH: 0, TRANSFER: 0, CARD: 0 };
        orders.forEach(o => {
            if (o.paymentMethod) {
                revenueByMethod[o.paymentMethod] += o.total - o.discount;
            }
        });

        // Revenue by day
        const revenueByDay: Record<string, number> = {};
        orders.forEach(o => {
            const day = o.createdAt.toISOString().split('T')[0];
            revenueByDay[day] = (revenueByDay[day] || 0) + o.total - o.discount;
        });

        res.json({
            totalRevenue,
            totalOrders,
            avgOrderValue,
            revenueByMethod,
            revenueByDay
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch revenue report' });
    }
});

// GET /api/reports/expenses - Get expense summary
router.get('/expenses', async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const end = endDate ? new Date(endDate as string) : new Date();

        const expenses = await prisma.expense.findMany({
            where: { date: { gte: start, lte: end } },
            orderBy: { date: 'desc' }
        });

        const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

        // Group by category
        const byCategory: Record<string, number> = { FIXED: 0, VARIABLE: 0, MARKETING: 0 };
        expenses.forEach(e => {
            byCategory[e.category] += e.amount;
        });

        res.json({
            totalExpenses,
            byCategory,
            expenses: expenses.map(e => ({
                id: e.id,
                name: e.name,
                amount: e.amount,
                category: e.category,
                date: e.date.getTime(),
                note: e.note
            }))
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch expense report' });
    }
});

// POST /api/reports/expenses - Create expense
router.post('/expenses', async (req, res) => {
    try {
        const { id, name, amount, category, date, note } = req.body;
        const expense = await prisma.expense.create({
            data: { id, name, amount, category, date: new Date(date), note }
        });
        res.status(201).json({
            ...expense,
            date: expense.date.getTime()
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to create expense' });
    }
});

// DELETE /api/reports/expenses/:id - Delete expense
router.delete('/expenses/:id', async (req, res) => {
    try {
        await prisma.expense.delete({ where: { id: req.params.id } });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete expense' });
    }
});

// GET /api/reports/top-products - Get top selling products
router.get('/top-products', async (req, res) => {
    try {
        const { days } = req.query;
        const since = new Date(Date.now() - (parseInt(days as string) || 30) * 24 * 60 * 60 * 1000);

        const orderItems = await prisma.orderItem.findMany({
            where: {
                order: {
                    status: 'COMPLETED',
                    createdAt: { gte: since }
                }
            },
            include: { menuItem: true }
        });

        // Aggregate by product
        const productStats: Record<string, { name: string; quantity: number; revenue: number }> = {};
        orderItems.forEach(item => {
            if (!productStats[item.menuItemId]) {
                productStats[item.menuItemId] = { name: item.name, quantity: 0, revenue: 0 };
            }
            productStats[item.menuItemId].quantity += item.quantity;
            productStats[item.menuItemId].revenue += item.price * item.quantity;
        });

        // Sort by quantity
        const sorted = Object.entries(productStats)
            .sort((a, b) => b[1].quantity - a[1].quantity)
            .slice(0, 10)
            .map(([id, stats]) => ({ id, ...stats }));

        res.json(sorted);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch top products' });
    }
});

export { router as reportRouter };
