# Order Management System

Basic order management with separate **User** and **Admin** portals.

## Portals

### User End (`/shop`)
- Browse **78 demo products** with images (URL-based, no file upload)
- Filter by category, subcategory, price range, and search
- Place orders, cancel pending orders, write reviews

### Admin End (`/admin`)
- Add/edit products with **image URL**, category, subcategory, stock
- Same filtering on product list
- Dashboard, order management, user list

## Default Accounts

After running seed:

| Role  | Email             | Password  | Portal  |
|-------|-------------------|-----------|---------|
| Admin | admin@order.com   | admin123  | `/admin` |
| User  | user@order.com    | user123   | `/shop`  |

## Stack

- **Backend:** Express + TypeScript + Prisma (MySQL)
- **Frontend:** React + TSX + Vite

## Database Setup

```sql
CREATE DATABASE client_order_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

```powershell
cd backend
npm install
npm run db:generate
npm run db:migrate:deploy
npm run db:seed
```

## Run

**Backend (port 3002):**

```powershell
cd backend
npm run dev
```

**Frontend (port 5174):**

```powershell
cd frontend
npm install
npm run dev
```

## API Routes

| Area | Endpoint | Access |
|------|----------|--------|
| Auth | `/api/auth/register` | Public (creates USER) |
| Auth | `/api/auth/login` | Public |
| Products | `GET /api/products?categoryId=&subCategoryId=&minPrice=&maxPrice=&search=` | Authenticated |
| Categories | `GET /api/categories` | Authenticated |
| Orders | `/api/orders` | USER only |
| Reviews | `/api/reviews` | USER only |
| Admin | `/api/admin/products` | ADMIN only |
| Admin | `/api/admin/orders` | ADMIN only |
| Admin | `/api/admin/stats` | ADMIN only |
| Admin | `/api/admin/users` | ADMIN only |

## Migrations

- `20250628100000_init` — initial schema
- `20250628120000_add_user_role` — adds USER/ADMIN roles
- `20250628140000_add_categories_and_images` — categories, subcategories, image URLs, filters
