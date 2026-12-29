# Trinetra Realty Backend API & MongoDB (`trinetra` Database)

Node.js REST API powered by `node:http`, `node:crypto`, and the official `mongodb` driver, designed to run seamlessly on **Render**, **Vercel**, and local Node.js environments.

## Database (`trinetra`)

Set `MONGODB_URI` (and optionally `MONGODB_DB_NAME=trinetra`). On first connection, the API automatically creates indexes and seeds the `trinetra` database with:
- `properties`: All 5 signature Trinetra Realty projects
- `testimonials`: Client testimonials
- `admins`: Initial admin account (`ADMIN_EMAIL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`)
- `enquiries`, `newsletter_subscribers`, `uploads`, and `counters` collections

## Running Locally

```bash
cd backend
cp .env.example .env   # Fill in MONGODB_URI
npm install
npm start
```

The server listens on `http://localhost:5000` by default (`PORT` env var supported).
