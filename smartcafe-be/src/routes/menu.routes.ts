/**
 * Menu Routes - CRUD operations for menu items
 */

import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// GET /api/menu - Get all menu items
router.get('/', async (req, res) => {
    try {
        const menuItems = await prisma.menuItem.findMany({
            include: { sizes: true, recipe: true }
        });
        res.json(menuItems);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch menu items' });
    }
});

// GET /api/menu/:id - Get single menu item
router.get('/:id', async (req, res) => {
    try {
        const item = await prisma.menuItem.findUnique({
            where: { id: req.params.id },
            include: { sizes: true, recipe: true }
        });
        if (!item) return res.status(404).json({ error: 'Menu item not found' });
        res.json(item);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch menu item' });
    }
});

// POST /api/menu - Create menu item
router.post('/', async (req, res) => {
    try {
        const { id, name, category, price, description, image, sizes, recipe } = req.body;

        const item = await prisma.menuItem.create({
            data: {
                id,
                name,
                category,
                price,
                description,
                image,
                sizes: sizes ? { create: sizes } : undefined,
                recipe: recipe ? { create: recipe } : undefined
            },
            include: { sizes: true, recipe: true }
        });

        res.status(201).json(item);
    } catch (error) {
        console.error('Error creating menu item:', error);
        res.status(500).json({ error: 'Failed to create menu item' });
    }
});

// PUT /api/menu/:id - Update menu item
router.put('/:id', async (req, res) => {
    try {
        const { name, category, price, description, image, sizes, recipe } = req.body;

        // Delete existing sizes and recipes first
        await prisma.itemSize.deleteMany({ where: { menuItemId: req.params.id } });
        await prisma.recipeItem.deleteMany({ where: { menuItemId: req.params.id } });

        const item = await prisma.menuItem.update({
            where: { id: req.params.id },
            data: {
                name,
                category,
                price,
                description,
                image,
                sizes: sizes ? { create: sizes } : undefined,
                recipe: recipe ? { create: recipe } : undefined
            },
            include: { sizes: true, recipe: true }
        });

        res.json(item);
    } catch (error) {
        console.error('Error updating menu item:', error);
        res.status(500).json({ error: 'Failed to update menu item' });
    }
});

// DELETE /api/menu/:id - Delete menu item
router.delete('/:id', async (req, res) => {
    try {
        await prisma.menuItem.delete({ where: { id: req.params.id } });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete menu item' });
    }
});

// GET /api/menu/toppings - Get all toppings
router.get('/extras/toppings', async (req, res) => {
    try {
        const toppings = await prisma.topping.findMany();
        res.json(toppings);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch toppings' });
    }
});

export { router as menuRouter };
