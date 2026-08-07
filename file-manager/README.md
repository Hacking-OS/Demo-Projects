# Enterprise File Manager

A production-oriented enterprise document management system built with React, Express, Prisma, and MySQL.

## Features (Phase 1 MVP)

- JWT authentication with refresh tokens and account lockout
- RBAC (Admin, Manager, User) with permission-based access
- Nested folder hierarchy with breadcrumbs and tree view
- File upload (multi-file, drag & drop, progress), download, rename, move, copy, duplicate
- Chunked upload API for large files
- Soft delete with recycle bin restore and admin permanent delete
- Audit logging for key actions
- Admin dashboard (users, storage stats, audit logs)
- Search API (filename, extension, owner, date filters)
- File version history schema and API
- Favorites API
- Dark/light theme
- Swagger docs at `/api/docs`
- Legacy local/Google Drive shim at `/api/files/legacy/*`

## Project Structure

```
file-manager/
├── backend/          Express API + Prisma + MySQL
│   ├── prisma/       Schema, migrations, seed
│   └── src/
│       ├── api/      Routes, middleware, validators
│       ├── application/  Services (auth, files, folders, audit)
│       ├── infrastructure/  Prisma, storage providers, auth
│       └── shared/   Errors, response helpers
└── frontend/         React + Vite + React Query
```

## Prerequisites

- Node.js 20+
- MySQL 8+

## Backend Setup

```bash
cd backend
copy .env.example .env   # Windows
npm install
npm run db:push          # create tables
npm run db:seed          # demo data
npm run dev
```

### Demo credentials (after seed)

- Admin: `admin@filemanager.local` / `Admin@12345`
- Manager: `alice.manager@filemanager.local` / `Manager@12345`
- User: `charlie@filemanager.local` / `Employee@12345`

## Frontend Setup

```bash
cd frontend
copy .env.example .env
npm install
npm run dev
```

Open http://localhost:5173

## API Overview

| Area | Endpoints |
|------|-----------|
| Auth | `POST /api/auth/login`, `register`, `refresh`, `logout`, `GET /me` |
| Folders | `GET /tree`, `GET /:id/children`, `POST /`, `PATCH /:id`, `DELETE /:id` |
| Files | `POST /upload`, `GET /:id/download`, `PATCH /:id`, move/copy/duplicate/bulk |
| Recycle bin | `GET /`, `POST /restore`, `DELETE /:type/:id` |
| Search | `GET /api/search?q=&extension=&ownerId=` |
| Admin | `GET /api/admin/dashboard`, `/users`, `/audit-logs` |

## Tests

```bash
cd backend && npm test
cd frontend && npm test
```

## Phase 2+ Roadmap

Sharing/ACL, 2FA, notifications, preview generation, background jobs (BullMQ), cloud storage providers (S3, Azure, GCS), reports export, backup scheduler.
