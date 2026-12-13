# AI Conversation Exports (`prompts/`)

This directory contains the genuine, chronological conversation exports between the developer and **Google Antigravity** throughout the development of the **EventPass (Event Ticket Booking System)** project.

## Organization

Each file corresponds to a major development stage and preserves the original user prompts (including follow-ups, corrections, and debugging requests) and the assistant's final responses:

1. `01-project-setup-and-health-check.md` — Initial project foundation, Express/React/Vite/Tailwind setup, Jest/Vitest configuration, and `GET /api/health` TDD cycle.
2. `02-user-registration-and-dns-fix.md` — `POST /api/auth/register` strict TDD implementation and MongoDB Atlas SRV DNS resolution fix (`dns.setServers`).
3. `03-user-login-and-jwt-auth.md` — `POST /api/auth/login` strict TDD implementation with `bcrypt` verification, JWT signing, and invalid email test verification.
4. `04-jwt-middleware-and-github-push.md` — `authMiddleware` and `authorizeRoles` strict TDD implementation, Git workflow updates, OpenSSL TLS fix, and pushing to `origin/main`.
5. `05-event-management-api.md` — `Event` model and all 6 Event Management endpoints (`POST`, `GET` with search/filter, `PUT`, `DELETE`, `PATCH /seats`) using strict TDD.
6. `06-booking-api.md` — `Booking` model, atomic concurrency-safe seat reservation, `GET /api/bookings/my-bookings`, and atomic `PATCH /api/bookings/:id/cancel` using strict TDD.
7. `07-frontend-development.md` — Complete React + Vite + Tailwind CSS frontend (`AuthContext`, `HomePage`, `EventModal`, `MyBookingsPage`, `AdminDashboardPage`, and Vitest + RTL tests).
8. `08-final-integration-and-verification.md` — Final integration checks, full backend/frontend test runs, production build, security checks, and `README.md` updates.

## Notes
- Duplicate/accidental re-pasted turns were omitted to keep the log clean.
- No `.env` contents, MongoDB credentials, or JWT secrets are included in any export.
