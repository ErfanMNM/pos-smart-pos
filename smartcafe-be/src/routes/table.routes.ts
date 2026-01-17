/**
 * Table Routes - Table and floor management
 */

import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// GET /api/tables - Get all tables with floors
router.get('/', async (req, res) => {
    try {
        const tables = await prisma.table.findMany({
            include: { floor: true }
        });

        const transformed = tables.map(t => ({
            id: t.id,
            name: t.name,
            floor: t.floor.name,
            status: t.status
        }));

        res.json(transformed);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch tables' });
    }
});

// GET /api/tables/floors - Get all floors
router.get('/floors', async (req, res) => {
    try {
        const floors = await prisma.floor.findMany();
        res.json(floors.map(f => f.name));
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch floors' });
    }
});

// PUT /api/tables/:id/status - Update table status
router.put('/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        const table = await prisma.table.update({
            where: { id: req.params.id },
            data: { status }
        });
        res.json(table);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update table status' });
    }
});

// POST /api/tables - Create table
router.post('/', async (req, res) => {
    try {
        const { id, name, floorName } = req.body;

        // Get or create floor
        let floor = await prisma.floor.findUnique({ where: { name: floorName } });
        if (!floor) {
            floor = await prisma.floor.create({ data: { name: floorName } });
        }

        const table = await prisma.table.create({
            data: { id, name, floorId: floor.id, status: 'AVAILABLE' },
            include: { floor: true }
        });

        res.status(201).json({
            id: table.id,
            name: table.name,
            floor: table.floor.name,
            status: table.status
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to create table' });
    }
});

// DELETE /api/tables/:id - Delete table
router.delete('/:id', async (req, res) => {
    try {
        await prisma.table.delete({ where: { id: req.params.id } });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete table' });
    }
});

// POST /api/tables/floors - Create floor
router.post('/floors', async (req, res) => {
    try {
        const { name } = req.body;
        const floor = await prisma.floor.create({ data: { name } });
        res.status(201).json(floor);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create floor' });
    }
});

// DELETE /api/tables/floors/:name - Delete floor
router.delete('/floors/:name', async (req, res) => {
    try {
        await prisma.floor.delete({ where: { name: req.params.name } });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete floor' });
    }
});

export { router as tableRouter };
