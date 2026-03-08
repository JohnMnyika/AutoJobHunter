# Backend Modules

This backend is organized by domain modules for SaaS scalability.

- `auth`: registration/login/JWT/tenant switching
- `organizations`: organization creation, invites, membership
- `billing`: Stripe subscription upgrades and billing events
- `jobs`: scraping, listing, tenant-scoped job retrieval
- `matching`: scoring and usage-aware matching
- `automation`: Playwright auto-apply orchestration
- `notifications`: delivery and notification persistence
- `workers`: BullMQ handlers

Current runtime files under `src/controllers`, `src/services`, and `src/routes` map directly to these modules.
