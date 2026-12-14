# ContactFlow — Production Deployment & DevOps Guide

## 1. Hosting Architecture
ContactFlow uses a decoupled 3-tier cloud architecture:
- **Frontend (Vercel):** Hosts the compiled React 18 + Vite Single Page Application (`client/`) on a global CDN. `client/vercel.json` rewrites all deep-link paths (`/(.*) -> /index.html`) so refreshing nested routes (`/contacts/:id`, `/follow-ups`, `/login`) never triggers a 404.
- **Backend (Render Web Service):** Hosts the Node.js + Express REST API (`server/`), serving `/api/*` endpoints and streaming uploaded contact profile avatars.
- **Database & Persistent File Storage (MongoDB Atlas):** Stores `users`, `contacts` (with embedded `address` & `socialLinks`), `notes`, and `reminders` collections, plus persistent profile avatars in **MongoDB GridFS** (`avatars` bucket). Using GridFS ensures uploaded profile pictures survive ephemeral container restarts and redeploys on Render's free tier without requiring a separate paid disk or third-party media account.
- **Optional Cache (Redis):** `server/src/config/redis.js` caches per-user dashboard aggregation results (`dashboard:stats:<userId>`, 60s TTL) when `REDIS_URL` is configured and invalidates the cache on any contact or reminder write. If Redis is not configured or unavailable, the server gracefully falls back to direct MongoDB queries.

```
[Browser / User]
      │
      ├──► Vercel CDN (React SPA + client/vercel.json SPA rewrites)
      │         │ (HTTPS + JWT Bearer Token + VITE_API_BASE_URL)
      │         ▼
      └──► Render Web Service (Express API + Morgan/Winston Logs + Multer)
                ├──► Optional Redis Cache (X-Cache: HIT/MISS)
                └──► MongoDB Atlas (Collections + Aggregation + GridFS Avatars)
```

---

## 2. Environment Variables (Names Only — Never Commit Secrets)

### Backend (`server/.env` / Render Environment)
| Variable | Purpose |
| :--- | :--- |
| `NODE_ENV` | Set to `production` in cloud hosting |
| `PORT` | HTTP port (`5000` locally; Render assigns dynamically or uses `5000`) |
| `MONGODB_URI` | MongoDB Atlas connection string (`mongodb+srv://...`) |
| `JWT_SECRET` | Cryptographic secret used to sign & verify JWT tokens |
| `CLIENT_URL` | Comma-separated allowed CORS frontend origins (e.g. `https://<app>.vercel.app,http://localhost:5173`) |
| `REDIS_URL` | Optional Redis connection URL (`redis://...`) |
| `LOG_LEVEL` | Winston log threshold (`http` in dev, `info` in production) |

### Frontend (`client/.env` / Vercel Environment)
| Variable | Purpose |
| :--- | :--- |
| `VITE_API_BASE_URL` | Public backend API URL ending in `/api` (e.g. `https://<service>.onrender.com/api`) |

---

## 3. Logging, CI/CD & Containerization (Unit 8)
- **Logging (`server/src/utils/logger.js`):** `morgan` captures HTTP access logs and pipes them into `winston` (`http`, `info`, `warn`, `error`) with timestamps, JSON log files (`server/logs/combined.log`, `error.log`), and automatic `redactSensitive()` filtering so passwords, tokens, and secrets are never logged.
- **CI/CD (`.github/workflows/ci.yml`):** Automatically runs on every push/PR to `main` or `master` to execute backend tests (`npm test`), frontend linting (`npm run lint`), and Vite production builds (`npm run build`).
- **Docker (`docker-compose.yml`):** Containerizes Redis (`redis:7-alpine`), Express backend (`server/Dockerfile`), and Nginx-served React frontend (`client/Dockerfile` + `client/nginx.conf`).

---

## 4. Deployment Workflow Summary
1. **Git Push:** Commit verified code (excluding `.env`, `node_modules`, `logs`, and generated `uploads`) and push to GitHub (`origin/main`).
2. **Backend Deploy (Render):** Create a Web Service connected to GitHub with Root Directory `server`, Build Command `npm install`, Start Command `npm start`, Health Check `/api/health`, and configure `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `NODE_ENV=production`.
3. **Frontend Deploy (Vercel):** Import the same GitHub repository on Vercel with Root Directory `client`, Framework Preset `Vite`, Build Command `npm run build`, Output Directory `dist`, and environment variable `VITE_API_BASE_URL=https://<render-app>.onrender.com/api`.
4. **CORS Finalization:** Ensure `CLIENT_URL` on Render includes the final `https://<vercel-app>.vercel.app` URL and verify `/api/health` + end-to-end flows on the live public URL.
