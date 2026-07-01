# File Manager (React + Express + TypeScript)

A full-stack file manager with two storage providers:
- Local filesystem uploads/downloads
- Google Drive uploads/downloads (optional)

## Project Structure

- `frontend/`: React + Vite UI
- `backend/`: Express API in TypeScript

## Features

- Upload and download files locally
- Upload and download files from Google Drive
- File list with size and last-updated timestamp
- Provider switcher between `local` and `google`

## Backend Setup

1. Go to backend:
   - `cd backend`
2. Copy env template:
   - `copy .env.example .env` (Windows)
3. Fill `.env` values.
4. Start backend:
   - `npm run dev`

### Google Drive Setup (optional)

Use a Google Cloud service account with Drive API enabled.

Set these backend env vars:
- `GOOGLE_CLIENT_EMAIL`
- `GOOGLE_PRIVATE_KEY` (preserve newlines as `\n`)
- `GOOGLE_DRIVE_FOLDER_ID`

Share the target Google Drive folder with your service account email.

## Frontend Setup

1. Go to frontend:
   - `cd frontend`
2. Copy env template:
   - `copy .env.example .env` (Windows)
3. Start frontend:
   - `npm run dev`

## API Endpoints

- `GET /api/health`
- `GET /api/files/local`
- `POST /api/files/local/upload` (multipart `file`)
- `GET /api/files/local/download/:name`
- `GET /api/files/google`
- `POST /api/files/google/upload` (multipart `file`)
- `GET /api/files/google/download/:id`
