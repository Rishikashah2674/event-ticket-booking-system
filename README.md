# Event Ticket Booking System

A full-stack Event Ticket Booking System built with the MERN stack (MongoDB, Express.js, React.js, Node.js) following Test-Driven Development (TDD), SOLID principles, and a clean layered architecture.

## Project Overview

This project is an assessment application designed to demonstrate professional software engineering practices, including:
- **Test-Driven Development (TDD)**: Red → Green → Refactor workflow.
- **Layered Backend Architecture**: Separation of routes, controllers, services, models, middleware, and configuration.
- **Modular Frontend Architecture**: React + Vite + Tailwind CSS with Vitest and React Testing Library.

## Technology Stack

### Frontend
- React.js (Vite)
- JavaScript (ES6+)
- HTML5 & CSS3
- Tailwind CSS
- React Router
- Axios
- Vitest & React Testing Library

### Backend
- Node.js & Express.js
- JavaScript (ES6+)
- MongoDB & Mongoose
- JWT Authentication & bcrypt (planned for upcoming phases)
- Jest & Supertest

## Project Structure

```text
event-ticket-booking/
├── client/                 # React + Vite frontend
│   ├── src/
│   │   ├── assets/         # Static assets (images, icons)
│   │   ├── components/     # Reusable UI components
│   │   ├── context/        # React Context providers
│   │   ├── hooks/          # Custom React hooks
│   │   ├── layouts/        # Page layout wrappers
│   │   ├── pages/          # Route-level page components
│   │   ├── services/       # API client & service modules
│   │   └── utils/          # Frontend helper functions
│   └── tests/              # Frontend unit/component tests
├── server/                 # Node.js + Express backend
│   ├── src/
│   │   ├── config/         # Environment & database configuration
│   │   ├── controllers/    # HTTP request/response handlers
│   │   ├── middleware/     # Auth, error handling, etc.
│   │   ├── models/         # Mongoose schemas
│   │   ├── routes/         # Express route definitions
│   │   ├── services/       # Business logic layer
│   │   ├── utils/          # Reusable backend utilities
│   │   └── validators/     # Request validation schemas/helpers
│   └── tests/              # Jest & Supertest unit/integration tests
├── prompts/                # Original AI conversation exports
├── screenshots/            # Application & test screenshots
├── .gitignore
└── README.md
```

## Installation (Initial Setup)

### Prerequisites
- Node.js (v18+ recommended) and npm
- MongoDB Atlas cluster or local MongoDB instance

### 1. Backend Setup
```bash
cd server
npm install
cp .env.example .env
```
Update `server/.env` with your environment variables:
- `NODE_ENV=development`
- `PORT=5000`
- `MONGODB_URI` (development database connection string)
- `MONGODB_URI_TEST` (separate test database connection string used by Jest)
- `JWT_SECRET` (a strong random secret string)
- `JWT_EXPIRES_IN=1d`
- `GOOGLE_CLIENT_ID` (your Google OAuth 2.0 Web Client ID)
- `RAZORPAY_KEY_ID` (Razorpay Test Mode Key ID)
- `RAZORPAY_KEY_SECRET` (Razorpay Test Mode Key Secret — server-only)
- `RAZORPAY_WEBHOOK_SECRET` (Razorpay Webhook Secret — server-only)

> **Admin Account Setup**: Public registration (`POST /api/auth/register`) always assigns `role: "user"`. To create an admin user for testing the Admin Dashboard, register a user normally and then update their `role` field to `"admin"` in your MongoDB `users` collection.

### 2. Frontend Setup
```bash
cd client
npm install
cp .env.example .env
```
Update `client/.env`:
- `VITE_GOOGLE_CLIENT_ID` (the same Google OAuth 2.0 Web Client ID; never put client secrets in frontend `.env`)
- `VITE_RAZORPAY_KEY_ID` (Razorpay Test Mode Key ID only — never put Key Secret or Webhook Secret in frontend `.env`)

## Running the Application

### Start Backend (Development)
```bash
cd server
npm run dev
```
The API will run on `http://localhost:5000` (or the `PORT` configured in `.env`).

### Start Frontend (Development)
```bash
cd client
npm run dev
```
The frontend will run on `http://localhost:5173`.

## Testing

### Backend Tests (Jest + Supertest)
```bash
cd server
npm test
```

### Frontend Tests (Vitest + React Testing Library)
```bash
cd client
npm test
```

## API Documentation

### User Registration
- **Endpoint**: `POST /api/auth/register`
- **Request Body**:
  ```json
  {
    "name": "John Doe",
    "email": "john@example.com",
    "password": "SecurePass123"
  }
  ```
- **Success Response (`201 Created`)**:
  ```json
  {
    "success": true,
    "message": "User registered successfully",
    "data": {
      "user": {
        "id": "user_id",
        "name": "John Doe",
        "email": "john@example.com",
        "role": "user"
      }
    }
  }
  ```
- **Error Responses**:
  - `400 Bad Request`: Missing/empty name, missing/invalid email, or password shorter than 8 characters.
  - `409 Conflict`: A user with the provided email already exists.
  - `500 Internal Server Error`: Unexpected server or database error.

### User Login
- **Endpoint**: `POST /api/auth/login`
- **Request Body**:
  ```json
  {
    "email": "john@example.com",
    "password": "SecurePass123"
  }
  ```
- **Success Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "user": {
        "id": "user_id",
        "name": "John Doe",
        "email": "john@example.com",
        "role": "user"
      },
      "token": "JWT_TOKEN"
    }
  }
  ```
- **Error Responses**:
  - `400 Bad Request`: Missing or empty email/password, or invalid email format.
  - `401 Unauthorized`: Invalid email or password (`"Invalid email or password"`).
  - `500 Internal Server Error`: Unexpected server or configuration error.

### Google Authentication (`POST /api/auth/google`)
- **How It Works**:
  1. The frontend loads Google Identity Services (GIS) using `VITE_GOOGLE_CLIENT_ID` and renders the **Continue with Google** button on Login and Register pages.
  2. When the user signs in with Google, GIS returns a signed Google ID token (`credential`), which the frontend sends to `POST /api/auth/google`.
  3. The backend verifies the ID token signature and audience (`GOOGLE_CLIENT_ID`) using `google-auth-library`, confirms `email_verified === true`, and either logs in the matching user, safely links `googleId` to an existing email account (without overwriting its password), or creates a new `role: "user"` account, returning the standard application JWT.
- **Google Cloud Console Setup**:
  1. Open [Google Cloud Console](https://console.cloud.google.com/) and create or select a project.
  2. Go to **APIs & Services → OAuth consent screen**, configure **External** (or Internal), and add test users if in Testing mode.
  3. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID** and choose **Web application**.
  4. Add **Authorized JavaScript origins**: `http://localhost:5173` (and `http://localhost:5174` if using a secondary Vite port).
  5. *(No backend redirect URI is required for GIS ID-token popup/One-Tap flow, though you may leave Authorized redirect URIs empty or add `http://localhost:5173`.)*
  6. Copy the generated **Client ID** into `server/.env` (`GOOGLE_CLIENT_ID`) and `client/.env` (`VITE_GOOGLE_CLIENT_ID`).

### Authentication & Authorization Middleware
- **How JWT Authentication Works**:
  Protected routes use `authenticate` (`server/src/middleware/authMiddleware.js`) to extract the JWT from the `Authorization` header, verify its signature with `JWT_SECRET`, confirm the user still exists in MongoDB, and attach `{ id, name, email, role }` to `req.user` (without exposing passwords).
- **Authorization Header Example**:
  ```http
  Authorization: Bearer <your_jwt_token>
  ```
- **`401 Unauthorized` vs `403 Forbidden`**:
  - `401 Unauthorized`: The request lacks valid authentication credentials (missing header, invalid `Bearer` format, malformed/expired/invalid JWT, or deleted user).
  - `403 Forbidden`: The user is authenticated, but their `role` does not have permission to access the requested resource.
- **Protecting Future Routes**:
  ```js
  const authenticate = require('../middleware/authMiddleware');
  const authorizeRoles = require('../middleware/authorizeRoles');

  // Any authenticated user
  router.get('/profile', authenticate, profileController.getProfile);

  // Admin-only route
  router.post('/events', authenticate, authorizeRoles('admin'), eventController.createEvent);
  ```

### Event Management API

#### Event Model Overview
- `name` (String, required)
- `eventCode` (String, required, unique, uppercase)
- `description` (String, required)
- `category` (String, required)
- `venue` (String, required)
- `date` (Date, required, must be in the future)
- `price` (Number, required, >= 0)
- `totalSeats` (Number, required, >= 1)
- `availableSeats` (Number, required, >= 0 and <= `totalSeats`)
- `createdAt`, `updatedAt` (Timestamps)

#### Endpoints & Permissions

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/events` | Admin only | Create a new event (`availableSeats` initialized to `totalSeats`) |
| `GET` | `/api/events` | Public | List upcoming events, with optional search & filters |
| `PUT` | `/api/events/:id` | Admin only | Update event details (protects existing booked seats) |
| `DELETE` | `/api/events/:id` | Admin only | Delete an event (blocked with `409` if bookings exist) |
| `PATCH` | `/api/events/:id/seats` | Admin only | Add a positive integer number of seats to `totalSeats` & `availableSeats` |

#### Example: Create Event (`POST /api/events`)
- **Request Body**:
  ```json
  {
    "name": "Tech Summit 2026",
    "eventCode": "TECH-2026",
    "description": "Annual technology and software engineering conference.",
    "category": "Technology",
    "venue": "Grand Convention Center",
    "date": "2026-12-28T10:00:00.000Z",
    "price": 99.99,
    "totalSeats": 100
  }
  ```
- **Success Response (`201 Created`)**:
  ```json
  {
    "success": true,
    "message": "Event created successfully",
    "data": {
      "event": {
        "id": "event_id",
        "name": "Tech Summit 2026",
        "eventCode": "TECH-2026",
        "description": "Annual technology and software engineering conference.",
        "category": "Technology",
        "venue": "Grand Convention Center",
        "date": "2026-12-28T10:00:00.000Z",
        "price": 99.99,
        "totalSeats": 100,
        "availableSeats": 100
      }
    }
  }
  ```

#### Example: Search & Filter Events (`GET /api/events`)
- `GET /api/events?search=Acoustic` (matches `name`, `venue`, or `category`)
- `GET /api/events?category=Music&minPrice=20&maxPrice=60&date=2026-12-28`

#### Example: Add Seats (`PATCH /api/events/:id/seats`)
- **Request Body**:
  ```json
  {
    "additionalSeats": 25
  }
  ```

#### Validation & Error Responses
- `400 Bad Request`: Missing/invalid fields, past event date, invalid ObjectId, invalid query filters, invalid seat count, or reducing `totalSeats` below booked seats.
- `401 Unauthorized`: Missing or invalid JWT on admin-protected endpoints.
- `403 Forbidden`: Non-admin user attempting admin-only operations.
- `404 Not Found`: Event ID does not exist.
- `409 Conflict`: Duplicate `eventCode`, or attempting to delete an event with existing bookings.

### Booking API

#### Booking Model Overview
- `user` (ObjectId, ref `User`, required, indexed)
- `event` (ObjectId, ref `Event`, required, indexed)
- `ticketCount` (Number, required, positive integer >= 1)
- `totalPrice` (Number, required, calculated at booking time from `event.price * ticketCount` so future event price changes do not alter past bookings)
- `bookingDate` (Date, defaults to creation time)
- `status` (String, enum `['confirmed', 'cancelled']`, defaults to `'confirmed'`)
- `createdAt`, `updatedAt` (Timestamps)

#### Endpoints & Permissions

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/bookings` | Authenticated users | Book tickets for an upcoming event |
| `GET` | `/api/bookings/my-bookings` | Authenticated users | View logged-in user's bookings (newest first, with event details) |
| `PATCH` | `/api/bookings/:id/cancel` | Authenticated users (owner) | Cancel a confirmed booking and restore event seats |

#### Example: Create Booking (`POST /api/bookings`)
- **Request Body**:
  ```json
  {
    "eventId": "EVENT_OBJECT_ID",
    "ticketCount": 2
  }
  ```
- **Success Response (`201 Created`)**:
  ```json
  {
    "success": true,
    "message": "Booking created successfully",
    "data": {
      "booking": {
        "id": "booking_id",
        "user": "user_id",
        "event": "EVENT_OBJECT_ID",
        "ticketCount": 2,
        "totalPrice": 100,
        "bookingDate": "2026-12-13T09:15:00.000Z",
        "status": "confirmed"
      }
    }
  }
  ```

#### Booking & Cancellation Business Rules
- **Validation**: `eventId` must be a valid MongoDB ObjectId and `ticketCount` must be a positive integer (`>= 1`).
- **Overbooking Prevention**: Seat reservation uses MongoDB's atomic `Event.findOneAndUpdate({ _id, date: { $gt: now }, availableSeats: { $gte: ticketCount } }, { $inc: { availableSeats: -ticketCount } })` so concurrent requests for the remaining seats cannot oversell. If `Booking.create` fails unexpectedly, reserved seats are rolled back.
- **Ownership**: `req.user.id` from the verified JWT is always used—user IDs in request bodies or query parameters are ignored.
- **Cancellation**: Only the booking owner can cancel, only before the event starts, and only when `status === 'confirmed'`. Cancellation uses an atomic `Booking.findOneAndUpdate({ _id, user, status: 'confirmed' }, { $set: { status: 'cancelled' } })` before restoring `availableSeats`, preventing duplicate seat restoration under concurrent cancellation requests.

#### Error Responses
- `400 Bad Request`: Invalid IDs, invalid `ticketCount`, insufficient seats, past/started event, or already cancelled booking.
- `401 Unauthorized`: Missing or invalid JWT.
- `403 Forbidden`: Attempting to cancel another user's booking.
- `404 Not Found`: Event or booking not found.

### Razorpay Payment Gateway Integration
- **Overview**: Ticket purchases use Razorpay Standard Checkout and the server-side Razorpay Orders API (`INR`, converted to paise on the backend).
- **Endpoints**:
  - `POST /api/payments/create-order` (Authenticated): Reserves seats atomically, calculates `amount = price * ticketCount * 100` on the backend, creates a Razorpay order, and stores a `pending` booking with a 15-minute expiry.
  - `POST /api/payments/verify` (Authenticated): Verifies the HMAC SHA256 `razorpay_signature` using the stored `razorpayOrderId` and `RAZORPAY_KEY_SECRET` (timing-safe), fetches payment details from Razorpay to verify `amount`, `currency`, and `status`, and confirms the booking.
  - `POST /api/payments/cancel-order` (Authenticated): Marks a pending order as `failed` and restores reserved seats idempotently if Checkout is dismissed or payment fails.
  - `POST /api/payments/webhook` (Raw body): Verifies `X-Razorpay-Signature` with `RAZORPAY_WEBHOOK_SECRET` and handles `payment.captured` and `payment.failed` idempotently.
- **Razorpay Dashboard Setup (Test Mode vs. Live Mode)**:
  1. Sign up or log in at [Razorpay Dashboard](https://dashboard.razorpay.com/).
  2. Switch to **Test Mode** in the top bar (Test Mode uses `rzp_test_...` keys and simulated payments without real money; Live Mode uses `rzp_live_...` after KYC verification).
  3. Go to **Account & Settings → API Keys → Generate Test Key** and copy **Key ID** and **Key Secret** into `server/.env` (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`) and `client/.env` (`VITE_RAZORPAY_KEY_ID`).
  4. *(Optional for local webhook testing)* Expose `http://localhost:5000` via ngrok (`ngrok http 5000`), add `https://<your-ngrok-url>/api/payments/webhook` under **Account & Settings → Webhooks**, subscribe to `payment.captured` and `payment.failed`, and set the secret in `server/.env` (`RAZORPAY_WEBHOOK_SECRET`).
  5. Test payments locally using Razorpay's Test Mode UPI (`success@razorpay`) or test cards provided in Checkout.

## My AI Usage

- **Project Setup & Architecture**: Used Google Antigravity to scaffold the initial `event-ticket-booking/` directory structure, configure Express, Mongoose, Jest/Supertest, React/Vite/Tailwind CSS, Vitest/React Testing Library, and implement the initial `GET /api/health` endpoint following the Red → Green → Refactor TDD cycle.
- **User Registration API**: Used Google Antigravity to write the `POST /api/auth/register` integration tests (`server/tests/auth/register.test.js`) and implement the layered registration flow (`User.js`, `authValidator.js`, `authService.js`, `authController.js`, `authRoutes.js`) using `bcrypt` hashing and Mongoose validation.
- **User Login API (JWT)**: Used Google Antigravity to write the `POST /api/auth/login` integration tests (`server/tests/auth/login.test.js`) and implement JWT-based authentication across `authValidator.js`, `authService.js`, `authController.js`, and `authRoutes.js` using strict TDD.
- **Auth & Role Middleware**: Used Google Antigravity to write integration tests (`authMiddleware.test.js`, `authorizeRoles.test.js`) and implement `authMiddleware.js` and `authorizeRoles.js` using strict TDD.
- **Event Management API**: Used Google Antigravity to write integration tests (`server/tests/events/eventManagement.test.js`) and implement the `Event` model, validators, service, controller, routes, and shared `AppError` utility using strict TDD.
- **Booking API**: Used Google Antigravity to write integration tests (`server/tests/bookings/booking.test.js`) and implement the `Booking` model, validator, atomic concurrency-safe service, controller, and routes using strict TDD.
- **Complete Frontend (React + Vite + Tailwind)**: Used Google Antigravity to build the responsive `EventPass` frontend (`AuthContext`, Axios API services, `HomePage` with search/filters and booking modal, `LoginPage`, `RegisterPage`, `MyBookingsPage` with cancellation, `AdminDashboardPage` for full event management, and Vitest + React Testing Library tests).
- **Verification**: All AI-assisted code was verified by running the full Jest + Supertest backend suite (69/69 tests passing against `MONGODB_URI_TEST`), Vitest + React Testing Library frontend suite (9/9 tests passing), and `vite build`.
- **Note**: Original, complete AI conversation exports should be saved in the `prompts/` directory.

## Screenshots

Application screenshots captured from the running UI are stored in the `screenshots/` directory (home page, registration/login, event browsing, booking modal, My Bookings, and Admin Dashboard).
