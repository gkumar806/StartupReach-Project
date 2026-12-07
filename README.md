# StartupReach (MERN + Google Gemini AI)

A production-ready Indian-startup founder discovery and personalized cold-outreach platform built on **MongoDB Atlas, Express, React, and Node.js (MERN)** with **Google Gemini API** integration.

## Features

- **Dual-Role MongoDB Authentication**: Sign up or sign in as a **Client** (candidate/builder) or **Founder** using email + password (`crypto.scryptSync` + HTTP-only JWT cookies), with all user records, workspaces, founder profiles, and outbox history persisted in MongoDB.
- **Founder Portal**: Founder accounts can publish and update their startup listing directly in MongoDB (`Founder` collection) and view incoming outreach inquiries.
- **Gemini Resume Parsing**: Upload PDF/DOCX resumes (`<= 5 MB`) for in-memory text extraction (`pdf-parse`, `mammoth`) and structured fact extraction via Gemini (`gemini-3.5-flash-lite`), with user confirmation before matching.
- **Gemini Semantic Discovery**: Filter curated Indian startup founders by sector, location, and role, and rank matches using 768-dimensional `gemini-embedding-001` cosine similarity.
- **Gemini Email Drafting & Live SMTP Outbox**: Generate tone-controlled cold emails (`Natural`, `Curious`, `Friendly`, `Professional`, `Confident`), edit/save/approve drafts, export `.eml`, or send via SMTP (`POST /api/send`) with full MongoDB Outbox logging (`GET /api/outbox`).
- **Outreach Pipeline & Theme Support**: Drag-and-drop Kanban pipeline, Action Tracker with overdue alerts, and synchronized Light/Dark mode.

## Setup & Run

Requires Node.js 18+, npm, a MongoDB URI, and a Google Gemini API key.

1. Install dependencies and build the React client:
   ```sh
   npm install
   npm --prefix client install
   npm run build
   ```
2. Configure `.env` (copy `.env.example` to `.env`):
   ```env
   GEMINI_API_KEY=your_actual_key
   GEMINI_MODEL=gemini-3.5-flash-lite
   MONGODB_URI=mongodb+srv://...
   MONGODB_DATABASE=startupreach
   JWT_SECRET=your_long_random_secret
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_email@gmail.com
   SMTP_PASS=your_app_password
   SMTP_FROM=your_email@gmail.com
   ```
3. Seed the curated Indian startup dataset and start the server:
   ```sh
   npm run seed
   npm start
   ```

### Scripts

- `npm start` — Run production Express server + built React frontend on `PORT` (default `3000`)
- `npm run dev:server` / `npm run dev:client` — Run Express + Vite dev servers
- `npm run build` — Build React production bundle (`client/dist`)
- `npm run seed` — Seed `server/founders.json` into MongoDB
- `npm test` — Run automated API, auth, Gemini, and dataset tests
