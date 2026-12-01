# Trinetra Realty Backend API & SQLite Database

Node.js REST API using built-in `node:http`, `node:sqlite`, and `node:crypto`.

## Running the Backend

```bash
cd backend
npm start
```

The server listens on `http://localhost:5000` by default (`PORT` env var supported).

## Database

SQLite database is automatically created and seeded at `backend/data/trinetra.sqlite` with:
- All 5 signature Trinetra Realty projects
- Existing customer testimonials
- Initial Admin account:
  - **Email:** `admin@trinetrarealty.com` (or username `admin`)
  - **Password:** `Trinetra@2026` (override via `ADMIN_EMAIL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` env vars; change password in `/admin/profile` after first login)
