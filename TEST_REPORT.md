# Test Report — StagePass Event Ticket Booking System

**Test Runner:** Vitest v3.2.7 (`@vitest/coverage-v8`)  
**Database Mode:** File-based SQLite (`node:sqlite` `DatabaseSync` in `backend/test-data/*.sqlite`)  
**Total Test Files:** 3 passed (3 total)  
**Total Test Cases:** 26 passed (26 total)

---

## Test Suite Breakdown

### 1. Authentication (`tests/auth.test.ts`) — 6/6 Passed
- `POST /api/auth/register`: Registers a new user, returns HTTP `201`, user metadata (without `passwordHash`), and signed JWT token.
- `POST /api/auth/register`: Rejects duplicate email registration with HTTP `409 Conflict`.
- `POST /api/auth/register`: Rejects invalid or missing registration fields with HTTP `400 Bad Request`.
- `POST /api/auth/login`: Authenticates existing user and returns HTTP `200` with JWT token.
- `POST /api/auth/login`: Rejects incorrect password with HTTP `401 Unauthorized`.
- `POST /api/auth/login`: Rejects non-existent email with HTTP `401 Unauthorized`.

### 2. Events & RBAC (`tests/events.test.ts`) — 11/11 Passed
- Rejects unauthenticated requests to `/api/events` with HTTP `401 Unauthorized`.
- `POST /api/events`: Forbids regular users with HTTP `403 Forbidden`.
- `POST /api/events`: Allows admins to create events and returns HTTP `201`.
- `POST /api/events`: Rejects duplicate `eventCode` with HTTP `409 Conflict`.
- `POST /api/events`: Rejects invalid event payloads (negative price/seats, empty code) with HTTP `400 Bad Request`.
- `GET /api/events`: Returns only upcoming events sorted by `dateTime` ascending (past events excluded).
- `GET /api/events/search`: Filters events by `name`, `venue`, `category`, date range (`startDate`, `endDate`), and price range (`minPrice`, `maxPrice`).
- `PUT /api/events/:id`: Allows admins to update event details while preserving own `eventCode`.
- `PUT /api/events/:id`: Rejects updating `eventCode` to one already used by another event (`409 Conflict`).
- `POST /api/events/:id/add-seats`: Allows admins to add seats, rejects regular users (`403`), and rejects non-positive seat counts (`400`).
- `DELETE /api/events/:id`: Allows admins to delete events and forbids regular users (`403`).

### 3. Bookings & Cancellation (`tests/bookings.test.ts`) — 9/9 Passed
- `POST /api/events/:id/book`: Books tickets, calculates `totalPrice` (`ticketPrice * tickets`), persists booking record (`confirmed`), and atomically decreases `seatsAvailable`.
- `POST /api/events/:id/book`: Rejects non-whole or non-positive ticket counts (`0`, `-2`, `1.5`, `'two'`, `null`) with HTTP `400` without modifying `seatsAvailable`.
- `POST /api/events/:id/book`: Rejects booking more tickets than `seatsAvailable` with HTTP `400` without modifying `seatsAvailable`.
- `POST /api/events/:id/book`: Rejects booking a past event with HTTP `400`.
- `POST /api/events/:id/book`: Returns HTTP `404` for a non-existent event.
- `GET /api/bookings/me`: Returns only the logged-in user's bookings with joined event details.
- `POST /api/bookings/:id/cancel`: Marks booking `cancelled`, atomically returns tickets to `seatsAvailable`, and rejects double cancellation with HTTP `400`.
- `POST /api/bookings/:id/cancel`: Forbids another user from cancelling someone else's booking with HTTP `403`.
- `POST /api/bookings/:id/cancel`: Rejects cancelling a booking after the event has already started with HTTP `400`.

---

## Code Coverage Summary (`vitest run --coverage`)

| Scope | % Statements | % Branch | % Functions | % Lines |
|---|---:|---:|---:|---:|
| **All files** | **83.33%** | **75.66%** | **97.36%** | **83.33%** |
| `src/app.ts` | 97.29% | 100% | 100% | 97.29% |
| `src/controllers/*` | 88.97% | 85.71% | 100% | 88.97% |
| `src/repositories/*` | 90.29% | 77.27% | 100% | 90.29% |
| `src/routes/*` | 100% | 100% | 100% | 100% |
| `src/services/*` | 83.79% | 69.60% | 100% | 83.79% |
| `src/domain/errors.ts` | 100% | 100% | 100% | 100% |
