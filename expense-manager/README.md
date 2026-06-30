# Expense Manager

Full-stack expense management system with Express (TypeScript), Prisma ORM (MySQL), and React (TSX).

## Project Structure

```
expense-manager/
├── backend/          # Express + Prisma API
└── frontend/         # React + Vite UI
```

## Features

- User registration and login (JWT)
- Add **Credit** (income) and **Debit** (expense) transactions
- Default categories: Income, Salary, Bills, Internet, Finance, Food, etc.
- Create and delete custom categories
- Balance summary and transaction history

## Database Setup

1. Create a MySQL database on `192.168.0.2:3306`:

```sql
CREATE DATABASE expense_manager CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. Copy environment file and set your credentials:

```bash
cd backend
cp .env.example .env
```

Edit `.env`:

```
DATABASE_URL="mysql://YOUR_USER:YOUR_PASSWORD@192.168.0.2:3306/expense_manager"
JWT_SECRET="your-secure-secret"
PORT=3001
```

3. Run migrations:

```bash
npm install
npm run db:generate
npm run db:migrate:deploy
```

Or for development (creates DB if needed):

```bash
npm run db:migrate
```

## Backend

```bash
cd backend
npm install
npm run dev
```

API runs at `http://localhost:3001`

### API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |
| GET | `/api/categories` | List categories |
| POST | `/api/categories` | Create custom category |
| DELETE | `/api/categories/:id` | Delete custom category |
| GET | `/api/transactions` | List transactions |
| GET | `/api/transactions/summary` | Balance summary |
| POST | `/api/transactions` | Add credit/debit |
| DELETE | `/api/transactions/:id` | Delete transaction |

## Frontend

```bash
cd frontend
npm install
npm run dev
```

UI runs at `http://localhost:5173` (proxies API to backend).

## Migrations

Initial migration is at `backend/prisma/migrations/20250628000000_init/` and includes:

- `users`, `categories`, `transactions` tables
- Default category seed data (Income, Internet, Finance, Bills, etc.)

To create new migrations after schema changes:

```bash
cd backend
npm run db:migrate
```
