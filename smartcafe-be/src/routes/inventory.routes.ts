/**
 * Inventory Routes - Ingredients and transactions
 */

import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// ===== INGREDIENTS =====

// GET /api/inventory - Get all ingredients
router.get('/', async (req, res) => {
    try {
        const ingredients = await prisma.ingredient.findMany();
        res.json(ingredients);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch ingredients' });
    }
});

// POST /api/inventory - Create ingredient
router.post('/', async (req, res) => {
    try {
        const { id, name, unit, currentStock, minStock, costPerUnit } = req.body;
        const ingredient = await prisma.ingredient.create({
            data: { id, name, unit, currentStock, minStock, costPerUnit }
        });
        res.status(201).json(ingredient);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create ingredient' });
    }
});

// PUT /api/inventory/:id - Update ingredient
router.put('/:id', async (req, res) => {
    try {
        const { name, unit, currentStock, minStock, costPerUnit } = req.body;
        const ingredient = await prisma.ingredient.update({
            where: { id: req.params.id },
            data: { name, unit, currentStock, minStock, costPerUnit }
        });
        res.json(ingredient);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update ingredient' });
    }
});

// DELETE /api/inventory/:id - Delete ingredient
router.delete('/:id', async (req, res) => {
    try {
        await prisma.ingredient.delete({ where: { id: req.params.id } });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete ingredient' });
    }
});

// ===== TRANSACTIONS =====

// GET /api/inventory/transactions - Get transactions
router.get('/transactions', async (req, res) => {
    try {
        const { ingredientId, days } = req.query;
        const where: any = {};

        if (ingredientId) where.ingredientId = ingredientId;
        if (days) {
            where.createdAt = { gte: new Date(Date.now() - parseInt(days as string) * 24 * 60 * 60 * 1000) };
        }

        const transactions = await prisma.inventoryTransaction.findMany({
            where,
            orderBy: { createdAt: 'desc' }
        });

        res.json(transactions.map(t => ({
            id: t.id,
            ingredientId: t.ingredientId,
            type: t.type,
            quantity: t.quantity,
            cost: t.cost,
            date: t.createdAt.getTime(),
            reason: t.reason,
            staffId: t.staffId
        })));
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch transactions' });
    }
});

// POST /api/inventory/transactions - Create transaction
router.post('/transactions', async (req, res) => {
    try {
        const { id, ingredientId, type, quantity, cost, reason, staffId } = req.body;

        // Create transaction
        const transaction = await prisma.inventoryTransaction.create({
            data: { id, ingredientId, type, quantity, cost, reason, staffId }
        });

        // Update ingredient stock
        const ingredient = await prisma.ingredient.findUnique({ where: { id: ingredientId } });
        if (ingredient) {
            let newStock = ingredient.currentStock;
            let newCost = ingredient.costPerUnit;

            if (type === 'IMPORT') {
                // Weighted average cost calculation
                const totalValue = (ingredient.currentStock * ingredient.costPerUnit) + (quantity * (cost || 0));
                const totalQty = ingredient.currentStock + quantity;
                newStock += quantity;
                newCost = totalQty > 0 ? totalValue / totalQty : (cost || 0);
            } else if (type === 'EXPORT') {
                newStock -= quantity;
            } else if (type === 'ADJUSTMENT') {
                newStock = quantity; // Direct set for adjustments
            }

            await prisma.ingredient.update({
                where: { id: ingredientId },
                data: { currentStock: newStock, costPerUnit: newCost }
            });
        }

        res.status(201).json({
            ...transaction,
            date: transaction.createdAt.getTime()
        });
    } catch (error) {
        console.error('Error creating transaction:', error);
        res.status(500).json({ error: 'Failed to create transaction' });
    }
});

// GET /api/inventory/low-stock - Get low stock items
router.get('/low-stock', async (req, res) => {
    try {
        const ingredients = await prisma.ingredient.findMany();
        const lowStock = ingredients.filter(i => i.currentStock <= i.minStock);
        res.json(lowStock);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch low stock items' });
    }
});

export { router as inventoryRouter };
