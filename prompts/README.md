# AI Conversation Exports (`prompts/`)

This directory contains the AI conversation records for the **EventPass (Event Ticket Booking System)** project.

## AI Tools Used
- **Google Antigravity**: Primary coding and testing assistant (project setup, Auth, Middleware, Event Management, Booking, Google Sign-In, Razorpay, PDF Tickets, compatibility endpoints, and deployment prep).
- **ChatGPT**: Planning, understanding requirements, debugging guidance, and implementation review.
- **Claude Code**: UI redesign (`ExploreEventsPage`, `EventDetailsPage`, `CategoryGrid`, `AuthLayout`, `ConfirmDialog`, `EventFormModal`) and sample-events seed script (`server/scripts/seedSampleEvents.js`).

## Folder Contents & Formats
- `antigravity-session-raw.jsonl` — Original unedited JSONL transcript (313 records) of the Google Antigravity session (user prompts + model responses, with local home directory paths redacted).
- `claude-code-eventpass-export.jsonl` — Original unedited JSONL transcript (293 records) of the Claude Code session (`claude-code-eventpass-README.md` documents its scope, format, and security review).
- `01-project-setup-and-health-check.md` … `08-final-integration-and-verification.md` — Chronological stage-by-stage Markdown logs for Tasks 1–8.
- `EXPORTS_PENDING.md` — Tracks the pending ChatGPT export (requested on 13 December 2026; awaiting OpenAI delivery).

## Security Note
- No `.env` contents, MongoDB credentials, JWT secrets, Google Client IDs/secrets, or Razorpay secrets are stored in this directory.
