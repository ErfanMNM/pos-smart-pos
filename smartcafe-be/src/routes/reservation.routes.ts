/**
 * Reservation Routes - Table reservations
 */

import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// GET /api/reservations - Get reservations
router.get('/', async (req, res) => {
    try {
        const { date, status } = req.query;
        const where: any = {};

        if (status) where.status = status;
        if (date) {
            const startOfDay = new Date(date as string);
            startOfDay.setHours(0, 0, 0, 0);
            const endOfDay = new Date(date as string);
            endOfDay.setHours(23, 59, 59, 999);
            where.time = { gte: startOfDay, lte: endOfDay };
        }

        const reservations = await prisma.reservation.findMany({
            where,
            orderBy: { time: 'asc' }
        });

        res.json(reservations.map(r => ({
            id: r.id,
            customerName: r.customerName,
            phone: r.phone,
            peopleCount: r.peopleCount,
            time: r.time.getTime(),
            status: r.status,
            note: r.note,
            tableId: r.tableId
        })));
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch reservations' });
    }
});

// GET /api/reservations/upcoming - Get upcoming reservations
router.get('/upcoming', async (req, res) => {
    try {
        const reservations = await prisma.reservation.findMany({
            where: {
                time: { gte: new Date() },
                status: { in: ['PENDING', 'CONFIRMED'] }
            },
            orderBy: { time: 'asc' },
            take: 10
        });

        res.json(reservations.map(r => ({
            id: r.id,
            customerName: r.customerName,
            phone: r.phone,
            peopleCount: r.peopleCount,
            time: r.time.getTime(),
            status: r.status,
            note: r.note,
            tableId: r.tableId
        })));
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch upcoming reservations' });
    }
});

// POST /api/reservations - Create reservation
router.post('/', async (req, res) => {
    try {
        const { id, customerName, phone, peopleCount, time, tableId, note } = req.body;
        const reservation = await prisma.reservation.create({
            data: {
                id,
                customerName,
                phone,
                peopleCount,
                time: new Date(time),
                tableId,
                note,
                status: 'PENDING'
            }
        });

        res.status(201).json({
            ...reservation,
            time: reservation.time.getTime()
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to create reservation' });
    }
});

// PUT /api/reservations/:id - Update reservation
router.put('/:id', async (req, res) => {
    try {
        const { customerName, phone, peopleCount, time, tableId, note, status } = req.body;
        const reservation = await prisma.reservation.update({
            where: { id: req.params.id },
            data: {
                customerName,
                phone,
                peopleCount,
                time: time ? new Date(time) : undefined,
                tableId,
                note,
                status
            }
        });

        res.json({
            ...reservation,
            time: reservation.time.getTime()
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update reservation' });
    }
});

// PUT /api/reservations/:id/status - Update reservation status
router.put('/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        const reservation = await prisma.reservation.update({
            where: { id: req.params.id },
            data: { status }
        });

        // If arrived, mark table as occupied
        if (status === 'ARRIVED' && reservation.tableId) {
            await prisma.table.update({
                where: { id: reservation.tableId },
                data: { status: 'OCCUPIED' }
            });
        }

        // If cancelled, free up table if reserved
        if (status === 'CANCELLED' && reservation.tableId) {
            await prisma.table.update({
                where: { id: reservation.tableId },
                data: { status: 'AVAILABLE' }
            });
        }

        res.json(reservation);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update reservation status' });
    }
});

// DELETE /api/reservations/:id - Delete reservation
router.delete('/:id', async (req, res) => {
    try {
        await prisma.reservation.delete({ where: { id: req.params.id } });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete reservation' });
    }
});

export { router as reservationRouter };
