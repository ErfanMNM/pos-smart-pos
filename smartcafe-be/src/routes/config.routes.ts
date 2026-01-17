/**
 * Config Routes - App configuration management
 */

import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// GET /api/config - Get app config
router.get('/', async (req, res) => {
    try {
        const config = await prisma.appConfig.findFirst();
        if (!config) {
            return res.json({
                appName: 'SmartCafe POS',
                theme: 'espresso',
                fontFamily: 'Roboto',
                borderRadius: '1rem',
                customerScreen: {
                    welcomeMessage: 'Xin chào quý khách!',
                    backgroundImage: 'https://images.unsplash.com/photo-1497935586351-b67a49e012bf?auto=format&fit=crop&q=80',
                    showPromotion: true
                },
                payroll: {
                    overtimeMultiplier: 1.5,
                    latePenaltyPerMinute: 2000,
                    standardWorkHours: 8
                }
            });
        }

        res.json({
            appName: config.appName,
            theme: config.theme,
            customColor: config.customColor,
            fontFamily: config.fontFamily,
            borderRadius: config.borderRadius,
            customerScreen: config.customerScreen,
            payroll: config.payroll
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch config' });
    }
});

// PUT /api/config - Update app config
router.put('/', async (req, res) => {
    try {
        const { appName, theme, customColor, fontFamily, borderRadius, customerScreen, payroll } = req.body;

        const config = await prisma.appConfig.upsert({
            where: { id: 'default' },
            update: { appName, theme, customColor, fontFamily, borderRadius, customerScreen, payroll },
            create: {
                id: 'default',
                appName: appName || 'SmartCafe POS',
                theme: theme || 'espresso',
                customColor,
                fontFamily: fontFamily || 'Roboto',
                borderRadius: borderRadius || '1rem',
                customerScreen: customerScreen || {},
                payroll: payroll || {}
            }
        });

        res.json(config);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update config' });
    }
});

// PUT /api/config/customer-screen - Update customer screen config
router.put('/customer-screen', async (req, res) => {
    try {
        const customerScreen = req.body;

        const config = await prisma.appConfig.update({
            where: { id: 'default' },
            data: { customerScreen }
        });

        res.json(config);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update customer screen config' });
    }
});

// PUT /api/config/payroll - Update payroll config
router.put('/payroll', async (req, res) => {
    try {
        const payroll = req.body;

        const config = await prisma.appConfig.update({
            where: { id: 'default' },
            data: { payroll }
        });

        res.json(config);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update payroll config' });
    }
});

export { router as configRouter };
