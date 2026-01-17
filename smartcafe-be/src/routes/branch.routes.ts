/**
 * Branch Management Routes
 * Super Admin can manage all branches
 * Branch managers can view their own branch
 */

import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, requirePermission } from './auth.routes';

const router = Router();
const prisma = new PrismaClient();

// Get all branches (Super Admin or Manager)
router.get('/', authenticateToken, async (req: Request, res: Response) => {
    try {
        const branches = await prisma.branch.findMany({
            where: { isActive: true },
            orderBy: { isMain: 'desc' }
        });
        res.json(branches);
    } catch (error) {
        console.error('Error getting branches:', error);
        res.status(500).json({ error: 'Failed to get branches' });
    }
});

// Get single branch
router.get('/:id', authenticateToken, async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        const branch = await prisma.branch.findUnique({
            where: { id },
            include: {
                floors: { include: { tables: true } },
                staff: { select: { id: true, name: true, phone: true, roleId: true } },
                _count: {
                    select: {
                        orders: true,
                        staff: true,
                        floors: true
                    }
                }
            }
        });

        if (!branch) {
            return res.status(404).json({ error: 'Branch not found' });
        }

        res.json(branch);
    } catch (error) {
        console.error('Error getting branch:', error);
        res.status(500).json({ error: 'Failed to get branch' });
    }
});

// Create new branch (Super Admin only)
router.post('/', authenticateToken, requirePermission('manage_branches'), async (req: Request, res: Response) => {
    try {
        const { name, address, phone, isMain } = req.body;

        const branch = await prisma.branch.create({
            data: {
                name,
                address,
                phone,
                isMain: isMain || false
            }
        });

        res.status(201).json(branch);
    } catch (error: any) {
        if (error.code === 'P2002') {
            return res.status(400).json({ error: 'Tên chi nhánh đã tồn tại' });
        }
        console.error('Error creating branch:', error);
        res.status(500).json({ error: 'Failed to create branch' });
    }
});

// Update branch
router.put('/:id', authenticateToken, requirePermission('manage_branches'), async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        const { name, address, phone, isActive, isMain } = req.body;

        const branch = await prisma.branch.update({
            where: { id },
            data: {
                ...(name !== undefined && { name }),
                ...(address !== undefined && { address }),
                ...(phone !== undefined && { phone }),
                ...(isActive !== undefined && { isActive }),
                ...(isMain !== undefined && { isMain })
            }
        });

        res.json(branch);
    } catch (error: any) {
        if (error.code === 'P2025') {
            return res.status(404).json({ error: 'Branch not found' });
        }
        console.error('Error updating branch:', error);
        res.status(500).json({ error: 'Failed to update branch' });
    }
});

// Delete (deactivate) branch
router.delete('/:id', authenticateToken, requirePermission('manage_branches'), async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        // Don't actually delete, just deactivate
        const branch = await prisma.branch.update({
            where: { id },
            data: { isActive: false }
        });

        res.json({ message: 'Branch deactivated', branch });
    } catch (error: any) {
        if (error.code === 'P2025') {
            return res.status(404).json({ error: 'Branch not found' });
        }
        console.error('Error deactivating branch:', error);
        res.status(500).json({ error: 'Failed to deactivate branch' });
    }
});

// Get branch statistics
router.get('/:id/stats', authenticateToken, async (req: Request, res: Response) => {
    try {
        const branchId = req.params.id as string;
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const [ordersToday, revenueResult, staffCount, tableCount] = await Promise.all([
            prisma.order.count({
                where: {
                    branchId,
                    createdAt: { gte: today }
                }
            }),
            prisma.order.aggregate({
                where: {
                    branchId,
                    status: 'COMPLETED',
                    createdAt: { gte: today }
                },
                _sum: { total: true }
            }),
            prisma.staff.count({
                where: { branchId, isActive: true }
            }),
            prisma.table.count({
                where: { floor: { branchId } }
            })
        ]);

        res.json({
            ordersToday,
            revenueToday: revenueResult._sum?.total || 0,
            staffCount,
            tableCount
        });
    } catch (error) {
        console.error('Error getting branch stats:', error);
        res.status(500).json({ error: 'Failed to get branch stats' });
    }
});

export default router;

