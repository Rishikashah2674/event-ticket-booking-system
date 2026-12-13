# Stage 3: User Login API with JWT Authentication (TDD)

## Exchange 1 (2026-12-13T08:46:00Z)

### User Prompt

Update your Git workflow instructions for this project:

1. You are responsible for managing Git commits yourself.
2. After completing a task and verifying its tests, inspect the changed files and prepare an appropriate commit message.
3. Before creating ANY commit, ask me for explicit approval.
4. Show me:
   - Files to be committed.
   - Proposed commit message.
   - Brief explanation of the changes.
5. Wait for my response. Do not commit until I explicitly approve.
6. If I reject the commit, make no commit and wait for further instructions.
7. Never commit automatically.
8. Never push to GitHub without asking for my explicit approval separately.
9. Preserve existing Git history. Never amend, reset, or rewrite existing commits without permission.

GitHub repository:
https://github.com/Rishikashah2674/event-ticket-booking-system

Apply this workflow to every future task in this project.

### Assistant Response

Understood. I will follow this Git workflow for all future tasks in this project:

1. After completing a task and verifying all tests, I will inspect the changed files and prepare a commit message.
2. Before running `git commit`, I will stop and ask for your explicit approval by showing:
   - The files to be committed
   - The proposed commit message
   - A brief explanation of the changes
3. I will wait for your confirmation before committing, and if rejected, I will make no commit and wait for further instructions.
4. I will never push to `https://github.com/Rishikashah2674/event-ticket-booking-system` without asking for your separate, explicit approval.
5. I will preserve existing Git history (no amending, resetting, or rewriting commits without permission).

Ready whenever you'd like to proceed with the next task!

---

## Exchange 2 (2026-12-13T08:47:00Z)

### User Prompt

We are starting Task 3: User Login API with JWT Authentication for the Event Ticket Booking System.
GitHub repository:
https://github.com/Rishikashah2674/event-ticket-booking-system
IMPORTANT PROJECT RULES:
Follow strict Test-Driven Development: RED → GREEN → REFACTOR.
Write tests before implementation.
Run tests against the actual MongoDB Atlas test database using MONGODB_URI_TEST.
Do not skip, mock away, or silently disable integration tests.
Follow the existing project architecture and coding conventions.
Do not modify existing registration functionality unless absolutely necessary.
Do not rewrite existing Git history.
Do not commit or push automatically. Follow the established Git approval workflow.
TASK REQUIREMENTS:
Implement POST /api/auth/login.
Request body:
{
"email": "[user@example.com](mailto:user@example.com)",
"password": "password123"
}
Expected successful response (200):
{
"success": true,
"message": "Login successful",
"data": {
"user": {
"id": "...",
"name": "...",
"email": "...",
"role": "user"
},
"token": "JWT_TOKEN"
}
}
BUSINESS RULES:
Email and password are required.
Normalize email by trimming whitespace and converting it to lowercase.
Find the user using the normalized email.
Compare the entered password with the stored bcrypt hash.
Generate a JWT using the existing JWT_SECRET and JWT_EXPIRES_IN configuration.
Include the user's ID and role in the JWT payload.
Never return the password or password hash.
Invalid email or password must return 401 with a consistent generic message: "Invalid email or password".
Missing or invalid request fields must return 400.
Use the existing User model, authService, authController, authValidator, and authRoutes wherever appropriate. Avoid duplicate logic.
Do not allow users to choose or modify their role through login.
Use secure JWT signing practices.
TDD TESTS:
Create server/tests/auth/login.test.js.
Cover at least:
Successful login returns 200 and a JWT.
JWT can be verified using the configured secret.
JWT contains the correct user ID and role.
Password is not exposed in the response.
Email normalization works.
Incorrect password returns 401.
Unregistered email returns 401.
Missing email returns 400.
Missing password returns 400.
Empty credentials return 400.
PROCESS:
Inspect the existing registration implementation and test conventions.
Write login tests first.
Run the tests and show genuine RED evidence.
Implement the minimum required login functionality.
Run login and registration tests together.
Refactor only if necessary.
Run the complete backend test suite.
Update README with the login endpoint, request/response examples, and error responses.
Update the My AI Usage section honestly.
GIT APPROVAL:
After all tests pass, inspect the changes and prepare a proposed commit.
Show me the changed files, proposed commit message, and a brief explanation.
STOP and ask for my explicit approval.
Do not run git commit or git push before approval.
FINAL REPORT:
Explain the implementation in beginner-friendly language, list test results, show RED/GREEN evidence, list modified files, and provide the proposed commit details.
Stop after completing the Login API. Do not start frontend authentication or any other feature.

### Assistant Response

User Login (`POST /api/auth/login`) with JWT authentication has been implemented and verified using strict TDD.

### 1. How It Works (Beginner-Friendly Explanation)
1. **Validation ([authValidator.js](file:///d:/Projects/event-ticket-booking/server/src/validators/authValidator.js))**: `validateLoginInput` trims and lowercases the email (using a shared `normalizeEmail` helper) and checks that both `email` (valid format) and `password` are provided. Missing or invalid fields return `400`.
2. **Authentication & JWT Signing ([authService.js](file:///d:/Projects/event-ticket-booking/server/src/services/authService.js))**:
   - `loginUser` queries `User.findOne({ email }).select('+password')` because `password` is hidden by default (`select: false`) in the `User` schema.
   - It compares the plain-text password against the stored `bcrypt` hash using `bcrypt.compare`.
   - If either the user is not found or the password does not match, it throws a `401` `AppError` with the generic message `"Invalid email or password"` (preventing user enumeration).
   - On success, it signs a JWT containing `{ id, role }` using `env.jwtSecret` and `env.jwtExpiresIn`, and returns `{ user, token }` via the shared `formatUserResponse` helper (no password or hash is ever returned).
3. **Controller & Route ([authController.js](file:///d:/Projects/event-ticket-booking/server/src/controllers/authController.js), [authRoutes.js](file:///d:/Projects/event-ticket-booking/server/src/routes/authRoutes.js))**:
   - `POST /api/auth/login` delegates to `authController.login`, which returns `200 OK` on success or delegates errors to a shared `handleControllerError` helper.

### 2. TDD Cycle Evidence & Test Results
- **RED Phase (`server/tests/auth/login.test.js`)**:
  - Ran `npx cross-env NODE_ENV=test jest tests/auth/login.test.js --runInBand` before implementation.
  - Result: `8 failed, 8 total` (all endpoints returned `404` because `POST /api/auth/login` did not exist yet).
- **GREEN Phase (Complete Backend Test Suite)**:
  - Ran `npm test` (`cross-env NODE_ENV=test jest --runInBand`) against `MONGODB_URI_TEST` on MongoDB Atlas:
    - `PASS tests/auth/login.test.js` — **8 passed, 8 total**
    - `PASS tests/auth/register.test.js` — **9 passed, 9 total**
    - `PASS tests/health.test.js` — **1 passed, 1 total**
  - **Overall**: `3 passed, 3 total` test suites | `18 passed, 18 total` tests (`Time: 4.736 s`).

### 3. Files Created & Modified
- Created: [login.test.js](file:///d:/Projects/event-ticket-booking/server/tests/auth/login.test.js)
- Modified:
  - [authValidator.js](file:///d:/Projects/event-ticket-booking/server/src/validators/authValidator.js)
  - [authService.js](file:///d:/Projects/event-ticket-booking/server/src/services/authService.js)
  - [authController.js](file:///d:/Projects/event-ticket-booking/server/src/controllers/authController.js)
  - [authRoutes.js](file:///d:/Projects/event-ticket-booking/server/src/routes/authRoutes.js)
  - [README.md](file:///d:/Projects/event-ticket-booking/README.md)

---

### 4. Proposed Git Commit (Awaiting Your Approval)
No commit or push has been made yet. Please review and approve before I run `git commit`:

- **Files to be committed**:
  - `server/tests/auth/login.test.js`
  - `server/src/validators/authValidator.js`
  - `server/src/services/authService.js`
  - `server/src/controllers/authController.js`
  - `server/src/routes/authRoutes.js`
  - `README.md`
- **Proposed commit message**:
  ```text
  feat: Implement user login API with JWT authentication

  Added login input validation, bcrypt password verification,
  JWT token signing, and integration tests using strict TDD.
  Updated README with login API documentation and AI usage.

  Co-authored-by: Google Antigravity <AI@users.noreply.github.com>
  ```
- **Brief explanation**: Implements `POST /api/auth/login` with email normalization, `bcrypt` verification, JWT generation (`id` and `role` payload), 8 integration tests, and updated API documentation.

Would you like me to create this commit?

---

## Exchange 3 (2026-12-13T08:51:21Z)

### User Prompt

You have my approval to create the Login API commit, subject to these conditions:
First verify that all requested login scenarios are covered:
Successful login and JWT generation.
JWT signature and payload verification.
Password not exposed.
Email normalization.
Incorrect password.
Unregistered email.
Missing email.
Missing password.
Empty credentials.
Invalid email format.
If any scenario is missing, add the necessary test and run the complete backend test suite. Do not commit if tests fail.
If coverage is complete and all tests pass, create the commit using this exact message:
feat: Implement user login API with JWT authentication
Added login input validation, bcrypt password verification,
JWT token signing, and integration tests using strict TDD.
Updated README with login API documentation and AI usage.
Co-authored-by: Google Antigravity [AI@users.noreply.github.com](mailto:AI@users.noreply.github.com)
Do not push to GitHub.
After committing, report the commit hash, test results, and Git status.

### Assistant Response

Verified all 10 requested login scenarios, added the missing **invalid email format** test case to [login.test.js](file:///d:/Projects/event-ticket-booking/server/tests/auth/login.test.js), ran the full backend test suite, and created the commit (without pushing to GitHub).

### 1. Test Results (`npm test` in `server/`)
- `PASS tests/auth/login.test.js` — **9 passed, 9 total**
  - Successful login & JWT generation (`200`)
  - JWT signature & payload verification (`id`, `role` with `JWT_SECRET`)
  - Password not exposed in response
  - Email normalization (trim + lowercase)
  - Incorrect password (`401` `"Invalid email or password"`)
  - Unregistered email (`401` `"Invalid email or password"`)
  - Missing email (`400`)
  - Missing password (`400`)
  - Empty credentials (`400`)
  - Invalid email format (`400`)
- `PASS tests/auth/register.test.js` — **9 passed, 9 total**
- `PASS tests/health.test.js` — **1 passed, 1 total**
- **Overall**: `3 passed, 3 total` test suites | `19 passed, 19 total` tests (`Time: 5.357 s`).

### 2. Git Commit
- **Commit Hash**: `e1e681ecb68e0cfefcdbc3a71711878b4746b417` (short: `e1e681e`)
- **Message**:
  ```text
  feat: Implement user login API with JWT authentication

  Added login input validation, bcrypt password verification,
  JWT token signing, and integration tests using strict TDD.
  Updated README with login API documentation and AI usage.

  Co-authored-by: Google Antigravity <AI@users.noreply.github.com>
  ```

### 3. Git Status
- All 6 Login API files (`server/tests/auth/login.test.js`, `server/src/validators/authValidator.js`, `server/src/services/authService.js`, `server/src/controllers/authController.js`, `server/src/routes/authRoutes.js`, `README.md`) are committed cleanly.
- Only pre-existing `.gitkeep` placeholders (with CRLF line-ending status) remain unstaged; no uncommitted feature changes.
- Nothing was pushed to GitHub.

---
