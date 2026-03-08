# AutoJobHunter

AutoJobHunter is a full-stack AI job hunting system that:
- Finds jobs from multiple sources
- Parses user CVs (PDF/DOCX)
- Matches jobs to CV profiles with weighted scoring
- Generates ATS-optimized resumes and tailored cover letters with OpenAI
- Auto-applies to high-score jobs with Playwright
- Tracks applications, interviews, and rejections in a dashboard

This repository now includes a SaaS-ready multi-tenant architecture. See [SAAS_ARCHITECTURE.md](/home/spike/Desktop/Projects/AutoJobHunter/SAAS_ARCHITECTURE.md).

## Stack
- Frontend: Next.js + React + Tailwind
- Backend: Node.js + Express
- Database: PostgreSQL (Prisma ORM)
- AI: OpenAI API
- Automation: Playwright
- Queue/Cron: Redis + BullMQ
- Deployment: Docker + Docker Compose
- Reverse Proxy: Nginx

## Repository Layout
- `backend`: API, workers, scrapers, CV parsing, matching, auto-apply engine
- `frontend`: Next.js dashboard and admin panel
- `docker-compose.yml`: full local environment

## Core Features Implemented
1. User authentication (register/login/JWT/profile)
2. CV upload (PDF/DOCX), parsing + structured extraction + embeddings
3. Job scraping engine (LinkedIn, Indeed, Glassdoor, RemoteOK, Wellfound)
4. Job matching engine with weighted score:
   - skills 40%
   - experience 20%
   - title similarity 20%
   - location 10%
   - salary 10%
5. AI resume customization + cover letter generation (score > 70)
6. Auto apply bot with Playwright
7. User dashboard for matches/applications/status notifications
8. 6-hour recurring AI agent cycle (scrape -> match -> auto apply)
9. Multi-channel notifications (Email, Telegram, SMS)
10. Admin panel (users, stats, scraper monitoring)

## Database Tables
Prisma models map to required tables:
- `users`
- `cvs`
- `jobs`
- `job_matches`
- `applications`
- `notifications`

## Security
- Password hashing with bcrypt
- JWT-protected endpoints
- Helmet secure headers
- API and scrape route rate limiting
- Environment-based secrets

## Local Setup (Docker)
1. Ensure Docker + Docker Compose installed.
2. Update environment values:
   - `backend/.env`
   - `frontend/.env.local`
3. Start all services:

```bash
docker compose up --build
```

4. Run Prisma migration in backend container:

```bash
docker compose exec backend npx prisma migrate deploy
```

5. (Optional) Seed admin:

```bash
docker compose exec backend npm run seed
```

6. Access:
- Frontend: http://localhost:3000
- Backend API: http://localhost:4000
- Nginx entrypoint: http://localhost
- Health check: http://localhost:4000/health

## Local Setup (without Docker)
### Backend
```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

## SaaS Migration Notes
This project now uses a multi-tenant Prisma schema. If you are upgrading from the old single-user schema in development, run a fresh migration reset:

```bash
docker compose exec backend npx prisma migrate reset --force
docker compose exec backend npm run seed
```

For production, create and apply explicit migration files in CI/CD.

In another terminal for worker:
```bash
cd backend
npm run worker
```

### Frontend
```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```

## Required Environment Variables
### backend/.env
- `DATABASE_URL`
- `JWT_SECRET`
- `OPENAI_API_KEY`
- `REDIS_URL`
- `FRONTEND_URL`
- `JOB_SEARCH_QUERY` (example: `software engineer`)
- `JOB_SEARCH_LOCATION` (example: `Nairobi`)
- `JOB_SEARCH_COUNTRY` (example: `Kenya`)
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRO_PRICE_ID`
- `APP_BASE_URL`
- SMTP/Twilio/Telegram values for notifications

### frontend/.env.local
- `NEXT_PUBLIC_API_URL`

## API Summary
### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `PATCH /api/auth/me`

### CV
- `POST /api/cv/upload` (multipart, field `cv`)
- `GET /api/cv`

### Jobs
- `GET /api/jobs/matches`
- `GET /api/jobs/applications`
- `POST /api/jobs/scrape`
- `POST /api/jobs/match`
- `PATCH /api/jobs/applications/:id`

### Notifications
- `GET /api/notifications`

### Organizations
- `POST /api/org/create`
- `POST /api/org/invite`
- `GET /api/org/users`

### Subscription & Usage
- `GET /api/subscription`
- `POST /api/subscription/upgrade`
- `POST /api/subscription/webhook`
- `GET /api/usage`

### Admin
- `GET /api/admin/users`
- `GET /api/admin/stats`
- `GET /api/admin/scrapers`

## Production Notes
- Replace default secrets before deployment.
- Run database migrations during CI/CD release.
- Configure SMTP/Telegram/Twilio credentials for notifications.
- Configure Playwright browser dependencies in production runtime images if needed.
- Respect website terms of service and legal limits for scraping and auto-applying.

## Deployment
Use `docker compose up --build -d` on a server with valid env files. Place a reverse proxy (Nginx/Traefik) in front of frontend/backend with TLS.
