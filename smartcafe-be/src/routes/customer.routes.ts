/**
 * Customer Routes - Customer management
 */

import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// GET /api/customers - Get all customers
router.get('/', async (req, res) => {
    try {
        const customers = await prisma.customer.findMany({
            orderBy: { lastVisit: 'desc' }
        });
        res.json(customers.map(c => ({
            id: c.id,
            name: c.name,
            phone: c.phone,
            points: c.points,
            type: c.type,
            lastVisit: c.lastVisit.getTime()
        })));
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch customers' });
    }
});

// GET /api/customers/search - Search customers by phone
router.get('/search', async (req, res) => {
    try {
        const { phone } = req.query;
        const customer = await prisma.customer.findFirst({
            where: { phone: { contains: phone as string } }
        });
        if (!customer) return res.status(404).json({ error: 'Customer not found' });
        res.json({
            id: customer.id,
            name: customer.name,
            phone: customer.phone,
            points: customer.points,
            type: customer.type,
            lastVisit: customer.lastVisit.getTime()
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to search customer' });
    }
});

// POST /api/customers - Create customer
router.post('/', async (req, res) => {
    try {
        const { id, name, phone, points, type } = req.body;
        const customer = await prisma.customer.create({
            data: { id, name, phone, points: points || 0, type: type || 'NORMAL' }
        });
        res.status(201).json({
            ...customer,
            lastVisit: customer.lastVisit.getTime()
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to create customer' });
    }
});

// PUT /api/customers/:id - Update customer
router.put('/:id', async (req, res) => {
    try {
        const { name, phone, points, type } = req.body;
        const customer = await prisma.customer.update({
            where: { id: req.params.id },
            data: { name, phone, points, type, lastVisit: new Date() }
        });
        res.json({
            ...customer,
            lastVisit: customer.lastVisit.getTime()
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update customer' });
    }
});

// PUT /api/customers/:id/points - Add points to customer
router.put('/:id/points', async (req, res) => {
    try {
        const { points } = req.body;
        const customer = await prisma.customer.update({
            where: { id: req.params.id },
            data: {
                points: { increment: points },
                lastVisit: new Date()
            }
        });
        res.json(customer);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update points' });
    }
});

// DELETE /api/customers/:id - Delete customer
router.delete('/:id', async (req, res) => {
    try {
        await prisma.customer.delete({ where: { id: req.params.id } });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete customer' });
    }
});

export { router as customerRouter };
