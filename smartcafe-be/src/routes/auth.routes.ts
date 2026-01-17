/**
 * Auth Routes - User authentication (phone + password)
 */

import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const router = Router();
const prisma = new PrismaClient();

const JWT_SECRET = process.env.JWT_SECRET || 'smartcafe-secret-key-2025';
const JWT_EXPIRES_IN = '7d';

// Extend Express Request type
declare global {
    namespace Express {
        interface Request {
            user?: {
                id: string;
                name: string;
                phone: string;
                roleId: string;
                permissions: string[];
            };
        }
    }
}

/**
 * POST /api/auth/register
 * Register new user (staff) with phone and password
 */
router.post('/register', async (req: Request, res: Response) => {
    try {
        const { phone, password, name, roleId } = req.body;

        // Check if phone already exists
        const existing = await prisma.staff.findUnique({ where: { phone } });
        if (existing) {
            return res.status(400).json({ error: 'Số điện thoại đã được sử dụng' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create staff with password
        const staff = await prisma.staff.create({
            data: {
                name,
                phone,
                password: hashedPassword,
                roleId: roleId || 'r_waiter', // Default to waiter role
                pinCode: Math.floor(1000 + Math.random() * 9000).toString(), // Generate random PIN
            },
            include: { role: true }
        });

        // Generate JWT token
        const token = jwt.sign(
            {
                id: staff.id,
                name: staff.name,
                phone: staff.phone,
                roleId: staff.roleId,
                permissions: staff.role.permissions as string[]
            },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN }
        );

        res.status(201).json({
            token,
            user: {
                id: staff.id,
                name: staff.name,
                phone: staff.phone,
                roleId: staff.roleId,
                roleName: staff.role.name,
                permissions: staff.role.permissions,
                avatar: staff.avatar
            }
        });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ error: 'Đăng ký thất bại' });
    }
});

/**
 * POST /api/auth/login
 * Login with phone and password
 */
router.post('/login', async (req: Request, res: Response) => {
    try {
        const { phone, password } = req.body;

        // Find staff by phone
        const staff = await prisma.staff.findUnique({
            where: { phone },
            include: { role: true }
        });

        if (!staff) {
            return res.status(401).json({ error: 'Số điện thoại không tồn tại' });
        }

        if (!staff.isActive) {
            return res.status(401).json({ error: 'Tài khoản đã bị khóa' });
        }

        // Check password
        if (!staff.password) {
            // Legacy account without password - allow login with PIN as password
            if (password !== staff.pinCode) {
                return res.status(401).json({ error: 'Mật khẩu không đúng' });
            }
        } else {
            const validPassword = await bcrypt.compare(password, staff.password);
            if (!validPassword) {
                return res.status(401).json({ error: 'Mật khẩu không đúng' });
            }
        }

        // Generate JWT token
        const token = jwt.sign(
            {
                id: staff.id,
                name: staff.name,
                phone: staff.phone,
                roleId: staff.roleId,
                permissions: staff.role.permissions as string[]
            },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN }
        );

        res.json({
            token,
            user: {
                id: staff.id,
                name: staff.name,
                phone: staff.phone,
                roleId: staff.roleId,
                roleName: staff.role.name,
                permissions: staff.role.permissions,
                avatar: staff.avatar
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Đăng nhập thất bại' });
    }
});

/**
 * POST /api/auth/set-password
 * Set or update password for existing staff (first time or change)
 */
router.post('/set-password', async (req: Request, res: Response) => {
    try {
        const { phone, pinCode, newPassword } = req.body;

        // Find staff by phone and verify PIN
        const staff = await prisma.staff.findFirst({
            where: { phone, pinCode }
        });

        if (!staff) {
            return res.status(401).json({ error: 'Số điện thoại hoặc mã PIN không đúng' });
        }

        // Hash and update password
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await prisma.staff.update({
            where: { id: staff.id },
            data: { password: hashedPassword }
        });

        res.json({ success: true, message: 'Đã cập nhật mật khẩu thành công' });
    } catch (error) {
        console.error('Set password error:', error);
        res.status(500).json({ error: 'Cập nhật mật khẩu thất bại' });
    }
});

/**
 * GET /api/auth/me
 * Get current user info from token
 */
router.get('/me', async (req: Request, res: Response) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'Token không hợp lệ' });
        }

        const token = authHeader.substring(7);
        const decoded = jwt.verify(token, JWT_SECRET) as any;

        const staff = await prisma.staff.findUnique({
            where: { id: decoded.id },
            include: { role: true }
        });

        if (!staff) {
            return res.status(404).json({ error: 'Người dùng không tồn tại' });
        }

        res.json({
            id: staff.id,
            name: staff.name,
            phone: staff.phone,
            roleId: staff.roleId,
            roleName: staff.role.name,
            permissions: staff.role.permissions,
            avatar: staff.avatar
        });
    } catch (error) {
        res.status(401).json({ error: 'Token không hợp lệ hoặc đã hết hạn' });
    }
});

/**
 * Middleware: Authenticate JWT token
 */
export const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Yêu cầu đăng nhập' });
    }

    const token = authHeader.substring(7);

    try {
        const decoded = jwt.verify(token, JWT_SECRET) as any;
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ error: 'Token không hợp lệ hoặc đã hết hạn' });
    }
};

/**
 * Middleware: Require specific permissions
 */
export const requirePermission = (...requiredPermissions: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Yêu cầu đăng nhập' });
        }

        const userPermissions = req.user.permissions || [];
        const hasPermission = requiredPermissions.some(p => userPermissions.includes(p));

        if (!hasPermission) {
            return res.status(403).json({ error: 'Bạn không có quyền truy cập chức năng này' });
        }

        next();
    };
};

/**
 * Middleware: Require manager role
 */
export const requireManager = (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
        return res.status(401).json({ error: 'Yêu cầu đăng nhập' });
    }

    // Check if user has manager role or relevant permissions
    const managerPermissions = ['MANAGE_STAFF', 'MANAGE_MENU', 'VIEW_REPORTS', 'SETTINGS_ACCESS'];
    const userPermissions = req.user.permissions || [];
    const isManager = managerPermissions.some(p => userPermissions.includes(p));

    if (!isManager) {
        return res.status(403).json({ error: 'Chỉ Quản lý mới có quyền truy cập' });
    }

    next();
};

export { router as authRouter };
