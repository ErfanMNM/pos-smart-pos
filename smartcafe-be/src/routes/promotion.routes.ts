/**
 * Promotion Routes - CRUD operations for promotions
 */

import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// GET /api/promotions - Get all promotions
router.get('/', async (req, res) => {
    try {
        const promotions = await prisma.promotion.findMany();
        res.json(promotions.map(p => ({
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
        })));
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch promotions' });
    }
});

// GET /api/promotions/active - Get active promotions
router.get('/active', async (req, res) => {
    try {
        const promotions = await prisma.promotion.findMany({
            where: { isActive: true }
        });
        res.json(promotions);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch active promotions' });
    }
});

// POST /api/promotions - Create promotion
router.post('/', async (req, res) => {
    try {
        const data = req.body;
        const promotion = await prisma.promotion.create({ data });
        res.status(201).json(promotion);
    } catch (error) {
        console.error('Error creating promotion:', error);
        res.status(500).json({ error: 'Failed to create promotion' });
    }
});

// PUT /api/promotions/:id - Update promotion
router.put('/:id', async (req, res) => {
    try {
        const data = req.body;
        delete data.id; // Don't update ID
        const promotion = await prisma.promotion.update({
            where: { id: req.params.id },
            data
        });
        res.json(promotion);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update promotion' });
    }
});

// PUT /api/promotions/:id/toggle - Toggle promotion active status
router.patch('/:id/toggle', async (req, res) => {
    try {
        const promotion = await prisma.promotion.findUnique({ where: { id: req.params.id } });
        if (!promotion) return res.status(404).json({ error: 'Promotion not found' });

        const updated = await prisma.promotion.update({
            where: { id: req.params.id },
            data: { isActive: !promotion.isActive }
        });
        res.json(updated);
    } catch (error) {
        res.status(500).json({ error: 'Failed to toggle promotion' });
    }
});

// DELETE /api/promotions/:id - Delete promotion
router.delete('/:id', async (req, res) => {
    try {
        await prisma.promotion.delete({ where: { id: req.params.id } });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete promotion' });
    }
});

// PUT /api/promotions/:id/stats - Update promotion stats
router.put('/:id/stats', async (req, res) => {
    try {
        const { stats } = req.body;
        const promotion = await prisma.promotion.update({
            where: { id: req.params.id },
            data: { stats }
        });
        res.json(promotion);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update promotion stats' });
    }
});

export { router as promotionRouter };
