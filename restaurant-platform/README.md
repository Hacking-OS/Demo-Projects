# Restaurant Platform

Full-stack restaurant promotion site with public menu, guest checkout, discounts, optional login, admin portal, and EmailJS contact form.

## Stack

- **Backend:** Express + TypeScript + Prisma (MySQL) — port **3003**
- **Frontend:** React + Vite — port **5175**
- **Database:** `client_restaurant_platform` @ `192.168.0.2:3306`

## Features

### Public (no login required)
- Browse menu by category, search dishes
- Add to cart and checkout as guest (name + phone)
- Apply discount codes at checkout
- Track orders by order ID (+ phone for guests)
- View current offers
- **Contact form** via EmailJS with query types (general, reservation, catering, feedback, order issue)

### Optional user account
- Register / sign in for order history
- Still optional — guests can order without an account

### Admin portal (`/admin`)
- Dashboard stats
- Manage menu items (CRUD)
- Manage orders & update status
- Manage discount codes
- View registered users

## Setup

### Backend

```bash
cd backend
npm install
cp .env.example .env   # edit DATABASE_URL if needed
npm run db:generate
npm run db:migrate:deploy
npm run db:seed
npm run dev
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env   # add EmailJS keys
npm run dev
```

Open http://localhost:5175

## Seed accounts

| Role  | Email                 | Password  |
|-------|-----------------------|-----------|
| Admin | admin@restaurant.com  | admin123  |
| User  | guest@restaurant.com  | guest123  |

## Discount codes (seed)

- `WELCOME10` — 10% off, min $15
- `SAVE5` — $5 off, min $30
- `WEEKEND20` — 20% off, min $25

## EmailJS configuration

1. Create a free account at [emailjs.com](https://www.emailjs.com/)
2. Add an email service and create a template
3. Use these template variables (sent from the contact form):

| Variable | Description |
|----------|-------------|
| `from_name` | Sender name |
| `from_email` | Sender email |
| `reply_to` | Reply-to address |
| `phone` | Sender phone |
| `query_type` | `general`, `reservation`, `catering`, `feedback`, `order_issue` |
| `query_label` | Human-readable query type |
| `subject` | Email subject |
| `message` | Message body |
| `to_name` | Restaurant name |
| `to_email` | Restaurant inbox |
| `restaurant_name` | From env |
| `restaurant_phone` | From env |
| `submitted_at` | Timestamp |

Example template body:

```
New {{query_label}} from {{from_name}}

Email: {{from_email}}
Phone: {{phone}}
Subject: {{subject}}

{{message}}

— Sent via {{restaurant_name}} contact form at {{submitted_at}}
```

4. Copy service ID, template ID, and public key into `frontend/.env`

## API overview

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/menu` | — | Full menu with categories |
| GET | `/api/menu/featured` | — | Featured dishes |
| GET | `/api/discounts` | — | Active offers |
| POST | `/api/discounts/validate` | — | Validate code |
| POST | `/api/orders` | Optional | Place order (guest or user) |
| GET | `/api/orders/track/:id` | — | Track order |
| GET | `/api/orders/my` | User | Order history |
| POST | `/api/auth/register` | — | Create account |
| POST | `/api/auth/login` | — | Sign in |
| GET | `/api/admin/*` | Admin | Admin CRUD |
