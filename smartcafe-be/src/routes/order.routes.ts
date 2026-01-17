/**
 * Order Routes - CRUD operations for orders
 */

import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// GET /api/orders - Get orders (with filters)
router.get('/', async (req, res) => {
    try {
        const { status, tableId, date, limit } = req.query;

        const where: any = {};
        if (status) where.status = status;
        if (tableId) where.tableId = tableId;
        if (date) {
            const startOfDay = new Date(date as string);
            startOfDay.setHours(0, 0, 0, 0);
            const endOfDay = new Date(date as string);
            endOfDay.setHours(23, 59, 59, 999);
            where.createdAt = { gte: startOfDay, lte: endOfDay };
        }

        const orders = await prisma.order.findMany({
            where,
            include: { items: true },
            orderBy: { createdAt: 'desc' },
            take: limit ? parseInt(limit as string) : undefined
        });

        // Transform to frontend format
        const transformed = orders.map(o => ({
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
        }));

        res.json(transformed);
    } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({ error: 'Failed to fetch orders' });
    }
});

// GET /api/orders/active - Get active orders (for kitchen/POS)
router.get('/active', async (req, res) => {
    try {
        const orders = await prisma.order.findMany({
            where: { status: { in: ['PENDING', 'PREPARING', 'READY', 'SERVED'] } },
            include: { items: true },
            orderBy: { createdAt: 'asc' }
        });

        const transformed = orders.map(o => ({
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
            discount: o.discount
        }));

        res.json(transformed);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch active orders' });
    }
});

// POST /api/orders - Create order
router.post('/', async (req, res) => {
    try {
        const { id, tableId, branchId, type, items, total, discount } = req.body;

        const order = await prisma.order.create({
            data: {
                id,
                tableId,
                branchId,
                type,
                status: 'PENDING',
                total: total || 0,
                discount: discount || 0,
                items: {
                    create: items.map((i: any) => ({
                        menuItemId: i.itemId,
                        name: i.name,
                        price: i.price,
                        quantity: i.quantity,
                        note: i.note,
                        size: i.size?.name,
                        sugar: i.sugar,
                        ice: i.ice,
                        toppings: i.toppings
                    }))
                }
            },
            include: { items: true }
        });

        // Update table status if dine-in
        if (tableId) {
            await prisma.table.update({
                where: { id: tableId },
                data: { status: 'OCCUPIED' }
            });
        }

        res.status(201).json({
            ...order,
            timestamp: order.createdAt.getTime()
        });
    } catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({ error: 'Failed to create order' });
    }
});

// PUT /api/orders/:id/status - Update order status
router.put('/:id/status', async (req, res) => {
    try {
        const { status } = req.body;

        const order = await prisma.order.update({
            where: { id: req.params.id },
            data: { status }
        });

        res.json(order);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update order status' });
    }
});

// PUT /api/orders/:id/items - Update order items
router.put('/:id/items', async (req, res) => {
    try {
        const { items, total, discount } = req.body;

        // Delete existing items
        await prisma.orderItem.deleteMany({ where: { orderId: req.params.id } });

        // Create new items
        const order = await prisma.order.update({
            where: { id: req.params.id },
            data: {
                total,
                discount,
                items: {
                    create: items.map((i: any) => ({
                        menuItemId: i.itemId,
                        name: i.name,
                        price: i.price,
                        quantity: i.quantity,
                        note: i.note,
                        size: i.size?.name,
                        sugar: i.sugar,
                        ice: i.ice,
                        toppings: i.toppings
                    }))
                }
            },
            include: { items: true }
        });

        res.json(order);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update order items' });
    }
});

// PUT /api/orders/:id/checkout - Checkout order
router.put('/:id/checkout', async (req, res) => {
    try {
        const { paymentMethod, amountGiven, change, tip } = req.body;

        const order = await prisma.order.update({
            where: { id: req.params.id },
            data: {
                status: 'COMPLETED',
                paymentMethod,
                amountGiven,
                change,
                tip
            }
        });

        // Free up table if dine-in
        if (order.tableId) {
            await prisma.table.update({
                where: { id: order.tableId },
                data: { status: 'AVAILABLE' }
            });
        }

        res.json(order);
    } catch (error) {
        res.status(500).json({ error: 'Failed to checkout order' });
    }
});

// PUT /api/orders/:id/cancel - Cancel order
router.put('/:id/cancel', async (req, res) => {
    try {
        const { reason } = req.body;

        const order = await prisma.order.update({
            where: { id: req.params.id },
            data: {
                status: 'CANCELLED',
                cancelReason: reason
            }
        });

        // Free up table if dine-in
        if (order.tableId) {
            await prisma.table.update({
                where: { id: order.tableId },
                data: { status: 'AVAILABLE' }
            });
        }

        res.json(order);
    } catch (error) {
        res.status(500).json({ error: 'Failed to cancel order' });
    }
});

export { router as orderRouter };
