# Shop CRM

A lightweight CRM for small shop owners — customer list, purchase history, due tracking, and per-customer notes.

## Stack

- **Backend:** Express + TypeScript + Prisma (MySQL) — port **3004**
- **Frontend:** React + Vite — port **5176**
- **Database:** `client_shop_crm` @ `192.168.0.2:3306`

## Features

- **Customer list** — search, filter by outstanding due
- **Purchase history** — log sales per customer with total, paid, and due date
- **Due tracking** — dashboard + dedicated page for overdue and partial payments
- **Record payments** — partial payments with full payment history
- **Customer notes** — add and manage notes per customer

## Setup

### Backend

```bash
cd backend
npm install
cp .env.example .env
npm run db:generate
npm run db:migrate:deploy
npm run db:seed
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5176

## Seed account

| Email           | Password |
|-----------------|----------|
| owner@shop.com  | shop123  |

Shop name: **Khan General Store** — includes 5 sample customers with purchases, dues, and notes.

## API overview

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/login` | Shop owner login |
| GET | `/api/dashboard/stats` | Sales & due summary |
| GET | `/api/dashboard/dues` | All outstanding balances |
| GET/POST | `/api/customers` | List / create customers |
| GET | `/api/customers/:id` | Customer detail + purchases + notes |
| GET/POST | `/api/purchases` | Purchase history |
| POST | `/api/purchases/:id/payments` | Record payment |
| GET/POST | `/api/notes?customerId=` | Customer notes |
