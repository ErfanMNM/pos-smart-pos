# SmartCafe POS Backend

Node.js + Express + Prisma + MySQL backend cho hệ thống quản lý quán cà phê SmartCafe.

## 🚀 Quick Start

```bash
# 1. Cài đặt dependencies
npm install

# 2. Tạo database và bảng
npx prisma db push

# 3. Tạo dữ liệu mẫu
npm run db:seed

# 4. Chạy server (development)
npm run dev
```

Server sẽ chạy tại: http://localhost:3001

## 📋 Scripts

| Script | Mô tả |
|--------|-------|
| `npm run dev` | Chạy server với hot reload |
| `npm run build` | Build production |
| `npm start` | Chạy production |
| `npm run db:push` | Sync schema với database |
| `npm run db:seed` | Tạo dữ liệu mẫu |
| `npm run db:studio` | Mở Prisma Studio (GUI) |

## 🔌 API Endpoints

### Init
- `GET /api/init` - Lấy toàn bộ dữ liệu ban đầu

### Menu
- `GET /api/menu` - Lấy danh sách món
- `POST /api/menu` - Thêm món mới
- `PUT /api/menu/:id` - Cập nhật món
- `DELETE /api/menu/:id` - Xóa món

### Orders
- `GET /api/orders` - Lấy danh sách đơn hàng
- `GET /api/orders/active` - Lấy đơn đang xử lý
- `POST /api/orders` - Tạo đơn mới
- `PUT /api/orders/:id/status` - Cập nhật trạng thái
- `PUT /api/orders/:id/items` - Cập nhật món trong đơn
- `PUT /api/orders/:id/checkout` - Thanh toán
- `PUT /api/orders/:id/cancel` - Hủy đơn

### Tables
- `GET /api/tables` - Lấy danh sách bàn
- `PUT /api/tables/:id/status` - Cập nhật trạng thái bàn
- `POST /api/tables` - Thêm bàn mới
- `DELETE /api/tables/:id` - Xóa bàn

### Staff
- `GET /api/staff` - Lấy danh sách nhân viên
- `POST /api/staff` - Thêm nhân viên
- `PUT /api/staff/:id` - Cập nhật nhân viên
- `DELETE /api/staff/:id` - Xóa nhân viên
- `POST /api/staff/auth` - Xác thực PIN

### Inventory
- `GET /api/inventory` - Lấy nguyên liệu
- `POST /api/inventory` - Thêm nguyên liệu
- `POST /api/inventory/transactions` - Nhập/xuất kho

### Promotions
- `GET /api/promotions` - Lấy khuyến mãi
- `POST /api/promotions` - Tạo khuyến mãi
- `PUT /api/promotions/:id/toggle` - Bật/tắt khuyến mãi

### Customers
- `GET /api/customers` - Lấy khách hàng
- `POST /api/customers` - Thêm khách hàng
- `PUT /api/customers/:id/points` - Cộng điểm

### Reservations
- `GET /api/reservations` - Lấy đặt bàn
- `POST /api/reservations` - Tạo đặt bàn
- `PUT /api/reservations/:id/status` - Cập nhật trạng thái

### Reports
- `GET /api/reports/revenue` - Báo cáo doanh thu
- `GET /api/reports/top-products` - Sản phẩm bán chạy
- `POST /api/reports/shifts` - Chốt ca

### Config
- `GET /api/config` - Lấy cấu hình app
- `PUT /api/config` - Cập nhật cấu hình

## 🗄️ Database Schema

File: `prisma/schema.prisma`

Các bảng chính:
- `MenuItem`, `ItemSize`, `RecipeItem` - Menu
- `Order`, `OrderItem` - Đơn hàng
- `Table`, `Floor` - Bàn & tầng
- `Staff`, `Role`, `WorkShift`, `TimeLog` - Nhân sự
- `Ingredient`, `InventoryTransaction` - Kho
- `Promotion` - Khuyến mãi
- `Customer` - Khách hàng
- `Reservation` - Đặt bàn
- `ShiftReport`, `Expense` - Báo cáo

## 🔧 Environment Variables

File `.env`:

```
DATABASE_URL="mysql://root:12345@localhost:3306/smartcafe"
PORT=3001
```

## 📊 Dữ liệu mẫu

Sau khi chạy seed, database sẽ có:
- 13 món trong menu
- 16 bàn (3 tầng)
- 11 nhân viên
- 4 vai trò
- 916 đơn hàng (30 ngày)
- 5 khách hàng
- 10 nguyên liệu
- 3 chương trình khuyến mãi

## 🔗 Kết nối Frontend

Frontend cần cấu hình API base URL:

```typescript
const API_BASE = 'http://localhost:3001/api';
```

Xem file: `smartcafe-fe/services/mockApi.ts`
