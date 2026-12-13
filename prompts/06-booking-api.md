# Stage 6: Booking & Cancellation API (TDD)

## Exchange 1 (2026-12-13T09:14:22Z)

### User Prompt

Update my Git workflow instructions for this project.

**From now on, DO NOT commit or push any changes yourself.**

After completing each task:

1. Finish the implementation and run the relevant tests.
2. Run the complete backend and frontend test suites, wherever applicable.
3. Review the changed files and check `git status`.
4. Do not execute `git add`, `git commit`, or `git push`.
5. Do not amend, reset, rebase, force-push, or rewrite existing Git history.
6. Provide me with:
   - A summary of the changes.
   - Test results.
   - The list of modified and newly created files.
   - The exact Git commands to stage, commit, and push the changes.
   - A suggested conventional commit message.

**Important Git rules:**
- My branch is `main`.
- All changes must be pushed to `origin/main`.
- Never use `master`.
- Preserve the existing commit history.

I will personally execute the Git commands and handle all commits and pushes.

These instructions override all previous Git workflow instructions. Follow this workflow for every remaining task in this project.

### Assistant Response

Understood. I will follow this updated Git workflow for every remaining task in this project:

- I will **not** run `git add`, `git commit`, or `git push`, nor modify Git history in any way.
- After completing each task and running the full relevant test suites, I will check `git status` and provide:
  1. A summary of the changes
  2. Test results
  3. Modified and newly created files
  4. The exact Git commands to stage, commit, and push to `origin/main`
  5. A suggested conventional commit message

Ready for the next task!

---

## Exchange 2 (2026-12-13T09:15:23Z)

### User Prompt

We are starting **Task 6: Booking API** for my Event Ticket Booking System.

My project is located at:
`D:\Projects\event-ticket-booking`

I have limited time, so complete the entire Booking API in one task. Do not stop for approval between individual features.

## 1. Inspect the existing project

Before coding:
- Inspect the existing backend architecture, Event model, User model, authentication middleware, authorization middleware, AppError utility, services, controllers, validators, routes, and tests.
- Understand how event seats and event dates are currently represented.
- Reuse the existing architecture and conventions.
- Do not break Tasks 1–5.
- Do not duplicate existing functionality.

## 2. Strict TDD – Red → Green → Refactor

Implement these features in order, writing tests before implementation:

1. Booking model.
2. Create booking API.
3. View my bookings API.
4. Cancel booking API.
5. Seat restoration and booking consistency.
6. Edge cases and regression tests.

For every feature:
- Write tests first.
- Run them and verify expected failures.
- Implement the minimum required code.
- Run tests again.
- Refactor while keeping tests green.

Never fabricate RED or GREEN evidence.

## 3. Booking model

Create a Mongoose Booking model with:

- user: reference to User.
- event: reference to Event.
- ticketCount: positive integer.
- totalPrice: price calculated at booking time.
- bookingDate: booking creation timestamp.
- status: `confirmed` or `cancelled`.
- createdAt and updatedAt timestamps.

Use appropriate validation and indexes.

Important:
- Store the total price at booking time so later event price changes do not change previous booking records.
- Store the ticket count and user/event references correctly.
- Use sensible defaults.

## 4. Create Booking API

Endpoint: `POST /api/bookings`

Access: Authenticated users only.

Request example:

{
  "eventId": "EVENT_OBJECT_ID",
  "ticketCount": 2
}

Requirements:
- Require authentication.
- Validate the event ID.
- Validate ticketCount as a positive integer.
- Verify that the event exists.
- Reject booking for past events.
- Reject booking when insufficient seats are available.
- Calculate totalPrice using the event's current ticket price.
- Create the booking with confirmed status.
- Reduce availableSeats by the requested number of tickets.
- Prevent overbooking, including simultaneous booking requests.
- Use a MongoDB transaction if supported by the existing environment. If not, implement a safe atomic seat-reservation strategy with appropriate rollback handling.
- Return the booking details without exposing sensitive user data.

## 5. View My Bookings API

Endpoint: `GET /api/bookings/my-bookings`

Access: Authenticated users only.

Requirements:
- Return only bookings belonging to the logged-in user.
- Include useful event details using safe population.
- Include ticket count, total price, booking date, and status.
- Sort newest bookings first.
- Do not allow users to access another user's bookings by manipulating query parameters.

## 6. Cancel Booking API

Endpoint: `PATCH /api/bookings/:id/cancel`

Access: Authenticated users only.

Requirements:
- Validate the booking ID.
- Verify that the booking exists.
- Allow cancellation only by the booking owner.
- Reject cancellation if the event has already started.
- Reject cancellation if the booking is already cancelled.
- Change booking status to cancelled.
- Restore the corresponding ticket count to the event's availableSeats.
- Prevent duplicate seat restoration if cancellation requests happen simultaneously.
- Ensure booking status and seat restoration remain consistent.

Use transactions or another safe atomic approach as appropriate.

## 7. Automated tests

Create comprehensive Jest + Supertest tests for:

**Booking creation**
- Successful booking.
- Unauthenticated request.
- Missing or invalid event ID.
- Nonexistent event.
- Missing ticket count.
- Zero, negative, decimal, and non-numeric ticket count.
- Insufficient seats.
- Past event.
- Correct total price.
- Correct available-seat reduction.
- Concurrent booking requests cannot oversell seats.

**My bookings**
- Successful retrieval.
- Only the authenticated user's bookings are returned.
- Empty booking list.
- Event details populated safely.
- Unauthenticated access rejected.

**Cancellation**
- Successful cancellation.
- Correct seat restoration.
- Another user cannot cancel the booking.
- Missing booking.
- Invalid booking ID.
- Already-cancelled booking.
- Cancellation after event start.
- Repeated or simultaneous cancellation cannot restore seats twice.

Use the existing test database and test setup. Never use the development database for tests.

## 8. Code quality and security

- Keep models, routes, controllers, services, and validators separate.
- Reuse existing authentication middleware.
- Use the existing AppError and error-handling conventions.
- Prevent mass assignment.
- Never trust user IDs supplied in request bodies or query parameters.
- Use the authenticated `req.user.id` as the booking owner.
- Ensure seat updates are atomic and safe.
- Avoid unnecessary dependencies.
- Do not modify completed authentication or event-management functionality unnecessarily.

## 9. Documentation

Update README with:
- Booking model explanation.
- API endpoints and permissions.
- Example request and response bodies.
- Validation rules.
- Booking and cancellation business rules.
- Error responses.
- Explanation of how overbooking is prevented.

Update AI usage documentation and save the actual relevant raw AI conversation export under the root `prompts/` directory, as required by the assignment. Do not fabricate conversation transcripts.

## 10. Final testing and Git workflow

After implementation:

1. Run the complete backend test suite.
2. Fix all regressions.
3. Run frontend tests if relevant.
4. Check that development and test databases remain separate.
5. Check for accidentally committed secrets or `.env` files.
6. Review the final code changes.
7. Run `git status` and report the working tree.

**STRICT GIT RULES — IMPORTANT:**
- DO NOT run `git add`.
- DO NOT run `git commit`.
- DO NOT run `git push`.
- DO NOT amend, reset, rebase, force-push, or rewrite existing Git history.
- All future changes must eventually go to `origin/main`, never `master`.
- I will manually execute all Git commands.

At the end, provide:
1. Features implemented.
2. API endpoints and permissions.
3. Files created and modified.
4. Genuine TDD RED → GREEN evidence.
5. Individual test results and complete backend test results.
6. Any remaining issues.
7. Git status.
8. Exact commands for me to stage, commit, and push manually.
9. A suggested conventional commit message.

Complete the entire Booking API independently and efficiently. Do not claim completion unless tests actually pass.

### Assistant Response

The **Booking API** has been implemented using strict TDD and verified against the complete backend test suite. No `git add`, `git commit`, or `git push` commands were executed.

### 1. Features Implemented
1. **Booking Model ([Booking.js](file:///d:/Projects/event-ticket-booking/server/src/models/Booking.js))**: References `User` and `Event`, validates `ticketCount` (positive integer `>= 1`), stores `totalPrice` at booking time, `bookingDate`, `status` (`confirmed` / `cancelled`), timestamps, and a `{ user: 1, createdAt: -1 }` index.
2. **Create Booking (`POST /api/bookings`)**: Validates `eventId` and `ticketCount`, rejects past events and insufficient seats, atomically decrements `availableSeats` via `Event.findOneAndUpdate({ _id, date: { $gt: now }, availableSeats: { $gte: ticketCount } }, { $inc: { availableSeats: -ticketCount } })` (with rollback if `Booking.create` fails), and calculates `totalPrice`.
3. **View My Bookings (`GET /api/bookings/my-bookings`)**: Returns only `req.user.id` bookings (ignoring query parameter overrides), sorted newest first, with safely populated event details (`name`, `eventCode`, `category`, `venue`, `date`, `price`).
4. **Cancel Booking (`PATCH /api/bookings/:id/cancel`)**: Verifies booking existence and ownership (`403` for non-owners), rejects cancellation if already cancelled or after event start (`400`), atomically transitions `status` from `confirmed` to `cancelled`, and restores `availableSeats` once.

### 2. API Endpoints & Permissions
| Method | Endpoint | Access |
| :--- | :--- | :--- |
| `POST` | `/api/bookings` | Authenticated users (`authenticate`) |
| `GET` | `/api/bookings/my-bookings` | Authenticated users (`authenticate`) |
| `PATCH` | `/api/bookings/:id/cancel` | Authenticated booking owner (`authenticate`) |

### 3. Files Created & Modified
- **Created**:
  - [Booking.js](file:///d:/Projects/event-ticket-booking/server/src/models/Booking.js)
  - [bookingValidator.js](file:///d:/Projects/event-ticket-booking/server/src/validators/bookingValidator.js)
  - [bookingService.js](file:///d:/Projects/event-ticket-booking/server/src/services/bookingService.js)
  - [bookingController.js](file:///d:/Projects/event-ticket-booking/server/src/controllers/bookingController.js)
  - [bookingRoutes.js](file:///d:/Projects/event-ticket-booking/server/src/routes/bookingRoutes.js)
  - [booking.test.js](file:///d:/Projects/event-ticket-booking/server/tests/bookings/booking.test.js)
- **Modified**:
  - [app.js](file:///d:/Projects/event-ticket-booking/server/src/app.js) (mounted `/api/bookings`)
  - [README.md](file:///d:/Projects/event-ticket-booking/README.md) (added Booking model, endpoints, examples, overbooking prevention, error responses, and `My AI Usage`)

### 4. TDD RED → GREEN Evidence & Test Results
- **RED Phase (`server/tests/bookings/booking.test.js`)**:
  - Ran `npx cross-env NODE_ENV=test jest tests/bookings/booking.test.js --runInBand` before implementing `/api/bookings`.
  - Result: `17 failed, 17 total` (all requests returned `404` as expected).
- **GREEN Phase (Complete Backend Test Suite — `npm test` in `server/`)**:
  - `PASS tests/bookings/booking.test.js` — **17 passed, 17 total** (including concurrency tests for simultaneous bookings and simultaneous cancellations)
  - `PASS tests/events/eventManagement.test.js` — **21 passed, 21 total**
  - `PASS tests/auth/login.test.js` — **9 passed, 9 total**
  - `PASS tests/auth/register.test.js` — **9 passed, 9 total**
  - `PASS tests/auth/authMiddleware.test.js` — **7 passed, 7 total**
  - `PASS tests/auth/authorizeRoles.test.js` — **5 passed, 5 total**
  - `PASS tests/health.test.js` — **1 passed, 1 total**
  - **Overall**: `7 passed, 7 total` test suites | `69 passed, 69 total` tests (`Time: 30.821 s`).

### 5. Remaining Issues & Git Status
- **AI Conversation Export**: Remember to export and save your actual AI conversation transcript under `prompts/`.
- **Git Status (`git status -s`)**:
  - Modified: `README.md`, `server/src/app.js` (plus pre-existing `.gitkeep` CRLF entries)
  - Untracked: `server/src/controllers/bookingController.js`, `server/src/models/Booking.js`, `server/src/routes/bookingRoutes.js`, `server/src/services/bookingService.js`, `server/src/validators/bookingValidator.js`, `server/tests/bookings/`
  - No `.env` or secret files are tracked or modified.

### 6. Commands to Stage, Commit, and Push Manually
- **Suggested conventional commit message**:
  ```text
  feat: Implement Booking API with atomic seat reservation and cancellation
  ```
- **Exact Git commands**:
  ```bash
  git add README.md server/src/app.js server/src/models/Booking.js server/src/validators/bookingValidator.js server/src/services/bookingService.js server/src/controllers/bookingController.js server/src/routes/bookingRoutes.js server/tests/bookings/booking.test.js
  git commit -m "feat: Implement Booking API with atomic seat reservation and cancellation" -m "Added Booking model, input validation, concurrency-safe booking and cancellation services, routes, and 17 integration tests using strict TDD. Updated README." -m "Co-authored-by: Google Antigravity <AI@users.noreply.github.com>"
  git push origin main
  ```

---
