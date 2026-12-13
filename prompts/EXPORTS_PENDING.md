# Pending Manual AI Conversation Exports

This file tracks AI conversations used during the EventPass project that are **not yet available** locally before the submission deadline.

## 1. Available Exports in `prompts/`
- `antigravity-session-raw.jsonl` — Original raw JSONL transcript (313 records) of the Google Antigravity session (covering Tasks 1–8, DNS/TLS fixes, date-picker fixes, Google Auth, Razorpay, PDF tickets, and assessment endpoint compatibility), with local home paths redacted and zero secrets.
- `claude-code-eventpass-export.jsonl` & `claude-code-eventpass-README.md` — Original raw JSONL transcript (293 records) and export notes for the Claude Code session covering the EventPass UI redesign, `server/scripts/seedSampleEvents.js`, testing, and GitHub contributor investigation.
- `01-project-setup-and-health-check.md` through `08-final-integration-and-verification.md` — Chronological stage-by-stage Markdown records for Tasks 1–8.

## 2. Pending Export: ChatGPT Conversations
- **Status**: **Requested on 13 December 2026 — awaiting delivery from OpenAI** (OpenAI states data exports may take a few days, so the archive has not arrived before the submission deadline).
- **What is covered**: Initial planning, TDD Kata requirement analysis, debugging guidance, and implementation review chats on `chatgpt.com`.
- **Integrity Note**: No ChatGPT conversation records have been fabricated, reconstructed, or synthetically generated.
- **How to add once received**:
  1. Download the archive from the OpenAI export email once delivered.
  2. Save the original exported ChatGPT conversation file(s) (e.g., `chatgpt-export.json` or `chatgpt-*.md`) inside `prompts/` after verifying no secrets are included.
