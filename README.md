# StagePass — Event Ticket Booking System

A full-stack Event Ticket Booking System built with **Test-Driven Development (TDD)**, clean layered architecture, **Node.js + TypeScript + Express + file-based SQLite** on the backend, and **React + TypeScript + Tailwind CSS** on the frontend.

---

## Key Features

### Backend REST API
- **JWT Authentication & Role-Based Access Control (RBAC)**: Secure registration and login with `bcryptjs` password hashing and `jsonwebtoken` Bearer tokens (`user` and `admin` roles).
- **File-Based SQLite Persistence**: Uses Node's built-in `node:sqlite` (`DatabaseSync`) with WAL mode, foreign keys, and `BEGIN IMMEDIATE` transactions for atomic seat decrements and cancellations.
- **Event Management (Admin)**: Create, update, delete events, and add seats (`POST /api/events/:id/add-seats`) with unique `eventCode` enforcement.
- **Event Discovery & Multi-Criteria Search**: Upcoming events listing (`GET /api/events`) and filtered search (`GET /api/events/search`) by name, venue, category, date range, and price range.
- **Booking & Cancellation Rules**:
  - Whole-number ticket validation (`>= 1` and `<= seatsAvailable`).
  - Past events cannot be booked or cancelled.
  - Booking records store user, event, ticket count, total price at booking time, timestamp, and status (`confirmed` | `cancelled`).
  - Only the booking owner can cancel; double cancellation is rejected; cancelled tickets are atomically returned to `seatsAvailable`.

### Frontend SPA
- **Authentication View**: Sign-in and registration forms with 1-click Demo User and Demo Admin shortcuts.
- **Upcoming Events Dashboard**: Responsive card grid with live search & multi-filter controls (name, venue, category, price range, date range).
- **Interactive Booking Modal**: Quantity stepper, live total price calculation, and automatic button disabling when sold out or past start time.
- **My Bookings Page**: Displays booking history, status badges, and one-click cancellation for eligible upcoming bookings.
- **Admin Controls**: In-place UI modals to create events, edit event details, delete events, and add seats.

---

## Project Structure

```text
event-ticket-booking-system/
├── backend/
│   ├── src/
│   │   ├── config/        # File-based SQLite connection, schema, env, and seeding
│   │   ├── domain/        # Entities and custom HTTP/domain error classes
│   │   ├── repositories/  # SQLite data access & transactional queries
│   │   ├── services/      # Business rules & validation
│   │   ├── controllers/   # Express HTTP handlers
│   │   ├── middleware/    # JWT authentication, admin guard, error handler
│   │   ├── routes/        # Express routers
│   │   ├── utils/         # Shared validation helpers
│   │   ├── app.ts         # Express app factory
│   │   └── server.ts      # Server bootstrap
│   └── tests/             # Vitest + Supertest integration test suites
├── frontend/
│   └── src/
│       ├── api/           # Typed REST API client
│       ├── components/    # Navbar, BookModal, AdminEventModal, AddSeatsModal
│       ├── context/       # AuthContext with localStorage persistence
│       └── pages/         # AuthPage, EventsPage, MyBookingsPage
├── TEST_REPORT.md         # Detailed test & coverage report
└── README.md
```

---

## Local Setup & Running

### Prerequisites
- **Node.js** `v22.13+` or `v24+` (tested on `v24.16.0` for built-in `node:sqlite`)
- **npm** `v10+`

### 1. Start the Backend API
```bash
cd backend
npm install
npm run dev
```
The API server starts at `http://localhost:4000` and initializes `backend/data/database.sqlite` with seeded demo accounts and sample upcoming events.

**Seeded Demo Accounts:**
- **Admin:** `admin@stagepass.com` / `Admin@123`
- **User:** `demo@stagepass.com` / `User@123`

### 2. Start the Frontend SPA
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests directly to `http://localhost:4000`.

### 3. Run the Test Suite & Coverage
```bash
cd backend
npm test
npm run test:coverage
```
See [TEST_REPORT.md](./TEST_REPORT.md) for the full breakdown of all 26 passing integration tests.

---

## API Endpoints Reference

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new user |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT |
| `GET` | `/api/events` | Protected | List all upcoming events |
| `GET` | `/api/events/search` | Protected | Search events (`name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`) |
| `POST` | `/api/events` | Admin | Create a new event |
| `PUT` | `/api/events/:id` | Admin | Update an event |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats to an event |
| `POST` | `/api/events/:id/book` | Protected | Book tickets (`{ "tickets": number }`) |
| `GET` | `/api/bookings/me` | Protected | View logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Owner | Cancel an eligible booking |

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini)**: Used as an AI pair-programming assistant throughout the project lifecycle.

### How I Used AI
- **Architecture & Planning**: Designed the layered TypeScript backend (`repositories` -> `services` -> `controllers`) and SQLite relational schema.
- **Test-Driven Development (Red-Green-Refactor)**: Generated comprehensive Supertest + Vitest integration test suites for authentication, events/RBAC, and transactional bookings before writing implementation code, then iterated through failing tests to passing implementations and refactoring shared validation utilities.
- **Frontend Implementation**: Scaffolded the React + Tailwind CSS SPA components, modals, and API client.
- **Debugging**: Diagnosed Windows native build issues with `better-sqlite3` on Node v24 and pivoted cleanly to Node's built-in `node:sqlite` (`DatabaseSync`), as well as resolving SQLite file-locking in Vitest test lifecycles.

### Reflection on Impact
Using AI accelerated boilerplate creation and allowed me to focus on enforcing strict business rules (atomic SQLite transactions, role-based authorization, and edge-case validation) while maintaining a clean Red-Green-Refactor commit history. Every generated test and implementation was verified locally by executing `vitest` and `tsc` builds.
