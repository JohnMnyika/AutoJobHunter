# AutoJobHunter SaaS Architecture

## 1. Multi-Tenant Model
- Tenant primitive: `Organization`
- Membership model: `OrganizationUser` + `Role`
- Every business object is tenant-scoped with `organizationId`:
  - `Cv`, `Job`, `JobMatch`, `Application`, `Notification`

## 2. Authentication and RBAC
- JWT payload now includes:
  - `sub` (user id)
  - `tenantId`
  - `role` (`owner`, `admin`, `member`)
  - `isPlatformAdmin`
- Middleware:
  - `authRequired` -> validates JWT, sets `req.userId`
  - `tenantRequired` -> validates org membership, sets `req.tenantId`, `req.userRole`
  - `requireRole([...])` -> RBAC guard
  - `platformAdminRequired` -> SaaS operator endpoints

## 3. SaaS Onboarding Flow
1. User registers (`POST /api/auth/register`)
2. Organization is created automatically
3. Membership created with `owner` role
4. Free subscription created
5. Usage row created for current week
6. JWT issued with tenant context
7. User uploads CV and runs agent

## 4. Billing (Stripe)
- Plans: `FREE`, `PRO`
- Billing models:
  - `Plan`
  - `Subscription`
  - `BillingEvent`
  - `UsageLimit`
- Endpoints:
  - `POST /api/subscription/upgrade`
  - `GET /api/subscription`
  - `POST /api/subscription/webhook`
- Pro checkout session is created via Stripe (`STRIPE_PRO_PRICE_ID`)

## 5. Usage Limits
- Weekly usage tracked in `UsageLimit`:
  - `jobMatchesCount`
  - `autoApplyCount`
  - `aiRequestsCount`
- Enforcement service: `src/services/usageService.js`
- Feature gates:
  - Free: match + AI limits, auto-apply disabled
  - Pro: unlimited by null limits and `autoApplyEnabled=true`

## 6. Tenant-Isolated Workers
- Queue payloads include tenant scope:
  - `scrape-tenant-jobs` -> `{ tenantId }`
  - `match-user-jobs` -> `{ tenantId, userId }`
  - `auto-apply-job` -> `{ tenantId, userId, jobId, cvId }`
  - notifications -> `{ tenantId, userId, ... }`
- Scheduler enqueues scrape jobs for each organization every 6 hours.

## 7. SaaS APIs Added
- Organization APIs:
  - `POST /api/org/create`
  - `POST /api/org/invite`
  - `GET /api/org/users`
- Subscription and usage APIs:
  - `POST /api/subscription/upgrade`
  - `GET /api/subscription`
  - `GET /api/usage`

## 8. Global Admin Dashboard Backend
- Existing admin endpoints now operator-level (`platform admin`):
  - `GET /api/admin/users`
  - `GET /api/admin/stats`
  - `GET /api/admin/scrapers`
- Includes org counts, subscription counts, usage records, queue metrics.

## 9. Observability
- Queue job failures/completions persisted to `BillingEvent`.
- Scraper failures persisted to `BillingEvent`.
- Notification send events persisted to `BillingEvent`.
- Metrics and queue states exposed via admin APIs.

## 10. Production Deployment
- Docker Compose services:
  - `frontend`, `backend`, `worker`, `postgres`, `redis`, `nginx`
- Nginx reverse proxy (`deploy/nginx/nginx.conf`):
  - `/api/*` -> backend
  - `/*` -> frontend

## 11. Backend Module Layout
The code maps to this module architecture:
- `auth`: `controllers/authController.js`, `services/authService.js`, `routes/authRoutes.js`
- `organizations`: `controllers/organizationController.js`, `routes/organizationRoutes.js`
- `billing`: `controllers/billingController.js`, `services/billingService.js`, `routes/billingRoutes.js`
- `jobs`: `controllers/jobController.js`, `services/scrapeService.js`
- `matching`: `services/matchingService.js`
- `automation`: `services/applyService.js`
- `notifications`: `controllers/notificationController.js`, `services/notificationService.js`
- `workers`: `workers/worker.js`

## 12. Required Migration Steps
1. Regenerate Prisma client and apply migration.
2. Seed roles/plans/admin user.
3. Rebuild backend and worker containers.
4. Ensure frontend stores refreshed token after login/register/switch tenant.
