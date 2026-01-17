/**
 * SmartCafe POS - Express Server Entry Point
 * 
 * Main server file that initializes Express, middleware, and routes.
 * API Base: http://localhost:3001/api
 */

import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';

// Import routes
import { menuRouter } from './routes/menu.routes';
import { orderRouter } from './routes/order.routes';
import { tableRouter } from './routes/table.routes';
import { staffRouter } from './routes/staff.routes';
import { inventoryRouter } from './routes/inventory.routes';
import { promotionRouter } from './routes/promotion.routes';
import { customerRouter } from './routes/customer.routes';
import { reservationRouter } from './routes/reservation.routes';
import { reportRouter } from './routes/report.routes';
import { initRouter } from './routes/init.routes';
import { configRouter } from './routes/config.routes';
import { authRouter } from './routes/auth.routes';
import branchRouter from './routes/branch.routes';

// Initialize
const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});

// Export prisma for use in routes
export { prisma };

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Mount routes
app.use('/api/auth', authRouter);
app.use('/api/branches', branchRouter);
app.use('/api/init', initRouter);
app.use('/api/menu', menuRouter);
app.use('/api/orders', orderRouter);
app.use('/api/tables', tableRouter);
app.use('/api/staff', staffRouter);
app.use('/api/inventory', inventoryRouter);
app.use('/api/promotions', promotionRouter);
app.use('/api/customers', customerRouter);
app.use('/api/reservations', reservationRouter);
app.use('/api/reports', reportRouter);
app.use('/api/config', configRouter);

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Error:', err);
    res.status(500).json({ error: err.message || 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
    console.log(`
  🚀 SmartCafe POS Backend
  ========================
  Server:    http://localhost:${PORT}
  API Base:  http://localhost:${PORT}/api
  Health:    http://localhost:${PORT}/api/health
  
  Available endpoints:
  - GET  /api/init          - Get all initial data
  - CRUD /api/menu          - Menu items
  - CRUD /api/orders        - Orders
  - CRUD /api/tables        - Tables
  - CRUD /api/staff         - Staff
  - CRUD /api/inventory     - Ingredients
  - CRUD /api/promotions    - Promotions
  - CRUD /api/customers     - Customers
  - CRUD /api/reservations  - Reservations
  - GET  /api/reports       - Reports
  - CRUD /api/config        - App config
  `);
});

// Graceful shutdown
process.on('SIGINT', async () => {
    await prisma.$disconnect();
    process.exit(0);
});
