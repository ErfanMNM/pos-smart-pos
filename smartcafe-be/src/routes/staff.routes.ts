/**
 * Staff Routes - Staff, roles, shifts, and time tracking
 */

import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// ===== STAFF CRUD =====

// GET /api/staff - Get all staff
router.get('/', async (req, res) => {
    try {
        const staff = await prisma.staff.findMany({
            include: { role: true }
        });
        res.json(staff.map(s => ({
            ...s,
            pinCode: s.pinCode // Include for frontend auth
        })));
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch staff' });
    }
});

// POST /api/staff - Create staff
router.post('/', async (req, res) => {
    try {
        const { id, name, phone, roleId, hourlyRate, pinCode, isActive, preferences } = req.body;
        const staff = await prisma.staff.create({
            data: { id, name, phone, roleId, hourlyRate, pinCode, isActive, preferences }
        });
        res.status(201).json(staff);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create staff' });
    }
});

// PUT /api/staff/:id - Update staff
router.put('/:id', async (req, res) => {
    try {
        const { name, phone, roleId, hourlyRate, pinCode, isActive, preferences } = req.body;
        const staff = await prisma.staff.update({
            where: { id: req.params.id },
            data: { name, phone, roleId, hourlyRate, pinCode, isActive, preferences }
        });
        res.json(staff);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update staff' });
    }
});

// DELETE /api/staff/:id - Delete staff
router.delete('/:id', async (req, res) => {
    try {
        await prisma.staff.delete({ where: { id: req.params.id } });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete staff' });
    }
});

// POST /api/staff/auth - Authenticate by PIN
router.post('/auth', async (req, res) => {
    try {
        const { pinCode } = req.body;
        const staff = await prisma.staff.findFirst({
            where: { pinCode, isActive: true },
            include: { role: true }
        });

        if (!staff) {
            return res.status(401).json({ error: 'Invalid PIN' });
        }

        res.json(staff);
    } catch (error) {
        res.status(500).json({ error: 'Authentication failed' });
    }
});

// ===== ROLES =====

// GET /api/staff/roles - Get all roles
router.get('/roles', async (req, res) => {
    try {
        const roles = await prisma.role.findMany();
        res.json(roles);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch roles' });
    }
});

// POST /api/staff/roles - Create role
router.post('/roles', async (req, res) => {
    try {
        const { id, name, description, permissions, color } = req.body;
        const role = await prisma.role.create({
            data: { id, name, description, permissions, color }
        });
        res.status(201).json(role);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create role' });
    }
});

// PUT /api/staff/roles/:id - Update role
router.put('/roles/:id', async (req, res) => {
    try {
        const { name, description, permissions, color } = req.body;
        const role = await prisma.role.update({
            where: { id: req.params.id },
            data: { name, description, permissions, color }
        });
        res.json(role);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update role' });
    }
});

// DELETE /api/staff/roles/:id - Delete role
router.delete('/roles/:id', async (req, res) => {
    try {
        const role = await prisma.role.findUnique({ where: { id: req.params.id } });
        if (role?.isSystem) {
            return res.status(400).json({ error: 'Cannot delete system role' });
        }
        await prisma.role.delete({ where: { id: req.params.id } });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete role' });
    }
});

// ===== WORK SHIFTS =====

// GET /api/staff/shifts - Get work shifts
router.get('/shifts', async (req, res) => {
    try {
        const { month, year } = req.query;
        const startDate = month && year
            ? new Date(parseInt(year as string), parseInt(month as string) - 1, 1)
            : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
        const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);

        const shifts = await prisma.workShift.findMany({
            where: { date: { gte: startDate, lte: endDate } }
        });

        res.json(shifts.map(s => ({
            ...s,
            date: s.date.getTime()
        })));
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch shifts' });
    }
});

// POST /api/staff/shifts - Create work shift
router.post('/shifts', async (req, res) => {
    try {
        const { id, staffId, date, startTime, endTime, templateId, note, roleId, isOvertime } = req.body;
        const shift = await prisma.workShift.create({
            data: { id, staffId, date: new Date(date), startTime, endTime, templateId, note, roleId, isOvertime }
        });
        res.status(201).json({ ...shift, date: shift.date.getTime() });
    } catch (error) {
        res.status(500).json({ error: 'Failed to create shift' });
    }
});

// POST /api/staff/shifts/bulk - Create multiple shifts
router.post('/shifts/bulk', async (req, res) => {
    try {
        const { shifts } = req.body;

        // Delete existing shifts with same IDs
        const ids = shifts.map((s: any) => s.id);
        await prisma.workShift.deleteMany({ where: { id: { in: ids } } });

        // Create new shifts
        await prisma.workShift.createMany({
            data: shifts.map((s: any) => ({
                ...s,
                date: new Date(s.date)
            }))
        });

        res.json({ success: true, count: shifts.length });
    } catch (error) {
        res.status(500).json({ error: 'Failed to create shifts' });
    }
});

// DELETE /api/staff/shifts/:id - Delete work shift
router.delete('/shifts/:id', async (req, res) => {
    try {
        await prisma.workShift.delete({ where: { id: req.params.id } });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete shift' });
    }
});

// ===== TIME LOGS =====

// GET /api/staff/timelogs - Get time logs
router.get('/timelogs', async (req, res) => {
    try {
        const { staffId, days } = req.query;
        const where: any = {};

        if (staffId) where.staffId = staffId;
        if (days) {
            where.date = { gte: new Date(Date.now() - parseInt(days as string) * 24 * 60 * 60 * 1000) };
        }

        const logs = await prisma.timeLog.findMany({
            where,
            orderBy: { date: 'desc' }
        });

        res.json(logs.map(l => ({
            ...l,
            date: l.date.getTime(),
            checkIn: l.checkIn.getTime(),
            checkOut: l.checkOut?.getTime()
        })));
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch time logs' });
    }
});

// POST /api/staff/timelogs - Create time log (check in)
router.post('/timelogs', async (req, res) => {
    try {
        const { staffId, latitude, longitude, address } = req.body;
        const now = new Date();
        const today = new Date(now);
        today.setHours(0, 0, 0, 0);

        const log = await prisma.timeLog.create({
            data: {
                staffId,
                date: today,
                checkIn: now,
                locationVerified: true,
                latitude,
                longitude,
                address
            }
        });

        res.status(201).json({
            ...log,
            date: log.date.getTime(),
            checkIn: log.checkIn.getTime()
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to create time log' });
    }
});

// PUT /api/staff/timelogs/:id - Update time log (check out)
router.put('/timelogs/:id', async (req, res) => {
    try {
        const { checkOut, note, adjustment } = req.body;
        const log = await prisma.timeLog.update({
            where: { id: req.params.id },
            data: {
                checkOut: checkOut ? new Date(checkOut) : new Date(),
                note,
                adjustment
            }
        });

        res.json({
            ...log,
            date: log.date.getTime(),
            checkIn: log.checkIn.getTime(),
            checkOut: log.checkOut?.getTime()
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update time log' });
    }
});

// ===== SHIFT TEMPLATES =====

// GET /api/staff/templates - Get shift templates
router.get('/templates', async (req, res) => {
    try {
        const templates = await prisma.shiftTemplate.findMany();
        res.json(templates);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch templates' });
    }
});

// POST /api/staff/templates - Create shift template
router.post('/templates', async (req, res) => {
    try {
        const { id, name, startTime, endTime, color } = req.body;
        const template = await prisma.shiftTemplate.create({
            data: { id, name, startTime, endTime, color }
        });
        res.status(201).json(template);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create template' });
    }
});

// DELETE /api/staff/templates/:id - Delete shift template
router.delete('/templates/:id', async (req, res) => {
    try {
        await prisma.shiftTemplate.delete({ where: { id: req.params.id } });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete template' });
    }
});

// ===== TIME OFF REQUESTS =====

// GET /api/staff/timeoff - Get time off requests
router.get('/timeoff', async (req, res) => {
    try {
        const requests = await prisma.timeOffRequest.findMany({
            orderBy: { requestDate: 'desc' }
        });
        res.json(requests.map(r => ({
            ...r,
            startDate: r.startDate.getTime(),
            endDate: r.endDate.getTime(),
            requestDate: r.requestDate.getTime()
        })));
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch time off requests' });
    }
});

// POST /api/staff/timeoff - Create time off request
router.post('/timeoff', async (req, res) => {
    try {
        const { id, staffId, startDate, endDate, type, reason } = req.body;
        const request = await prisma.timeOffRequest.create({
            data: {
                id,
                staffId,
                startDate: new Date(startDate),
                endDate: new Date(endDate),
                type,
                reason,
                status: 'PENDING'
            }
        });
        res.status(201).json({
            ...request,
            startDate: request.startDate.getTime(),
            endDate: request.endDate.getTime(),
            requestDate: request.requestDate.getTime()
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to create request' });
    }
});

// PUT /api/staff/timeoff/:id/status - Update time off status
router.put('/timeoff/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        const request = await prisma.timeOffRequest.update({
            where: { id: req.params.id },
            data: { status }
        });
        res.json(request);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update request' });
    }
});

export { router as staffRouter };
