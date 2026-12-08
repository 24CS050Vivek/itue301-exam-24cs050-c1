# MediSlot - Clinic Appointment Booking System (ITUE301, Set B)

React (Vite) frontend + Express.js / MongoDB (Mongoose) backend.

## Frontend - run steps

```bash
cd frontend
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api/v1
npm install
npm run dev               # http://localhost:5173
npm run build             # production build (used for the bundle-size evidence below)
```

Routes: `/` Login, `/book` (protected), `/my-appointments` (protected), `/doctor` (lazy-loaded, role `doctor` only).

## Task 2 - Lazy loading: bundle-size evidence

`npm run build` before and after loading `DoctorPanel` with `React.lazy` + `Suspense`:

| Build | Main JS bundle | Gzip | Separate DoctorPanel chunk |
|---|---|---|---|
| Before lazy loading (static `import DoctorPanel`) | 280.14 kB | 88.04 kB | none |
| After lazy loading (`React.lazy(() => import(...))`) | 279.23 kB | 88.27 kB | `DoctorPanel-*.js` 2.89 kB (gzip 1.13 kB) |

**Interpretation:** the doctor tools (queue and availability switches) now live in their own 2.89 kB chunk, so the main bundle that every patient downloads is about 0.9 kB smaller (280.14 to 279.23 kB). Verified in the production build that the `DoctorPanel` chunk is requested only when a doctor opens `/doctor`; a patient is redirected to `/my-appointments` and never downloads it.

## Backend - run steps

Requires Node 18+ and a MongoDB database (local `mongod` or a free MongoDB Atlas cluster).

```bash
cd backend
cp .env.example .env      # then set MONGO_URI, JWT_SECRET, PORT
npm install
npm start                 # or: node server.js  ->  http://localhost:5000/api/v1
```

`.env` keys: `PORT`, `MONGO_URI`, `JWT_SECRET`. Never commit the real `.env`.

### MongoDB setup

- **Local:** install MongoDB Community, start `mongod`, use `MONGO_URI=mongodb://127.0.0.1:27017/medislot`.
- **Atlas:** create a free cluster, add a database user and allow your IP, then paste the connection string
  (with `/medislot` as the database name) into `MONGO_URI`.
- The doctor login account is created directly in the database with `role: 'doctor'`
  (the register endpoint always creates a `patient` and ignores any role sent by the client).

## Task 3 - REST API (`/api/v1`)

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a patient (bcrypt hash, role always `patient`) |
| POST | `/auth/login` | Public | Verify password, issue JWT `{ id, role }` valid for 1h |
| GET | `/doctors` | Public | List doctors with fees |
| PATCH | `/doctors/:id` | Doctor | Toggle `isAvailable` |
| POST | `/appointments` | Patient | Book an appointment |
| GET | `/appointments/my` | Patient | The logged-in patient's appointments |
| PATCH | `/appointments/:id/cancel` | Owner only | Cancel own appointment (403 if not the owner) |
| PATCH | `/appointments/:id/status` | Doctor | Move to the next status |
| GET | `/appointments` | Doctor | The clinic queue: every appointment, soonest first (used by the Doctor Panel) |

Middleware (each in its own file under `backend/middleware/`):
`requestLogger` (global, logs `[METHOD] [PATH] [STATUS] [ms]` on `res.on('finish')`), `authGuard` (Bearer JWT,
sets `req.user = { id, role }`, 401 otherwise), `authorize(...roles)` (403), `validateAppointment` (400 before any DB call),
`notFound` (404 JSON) and `errorHandler` (registered last, `{ success:false, message }`, no stack traces).
Password hashes are never returned (`password` is `select: false` and responses are built from explicit fields).

### Richardson Maturity Model: Level 2

The API models resources as nouns (`/doctors`, `/appointments`) and uses the right HTTP verbs and status codes
(`POST` creates and returns 201, `PATCH` updates, 400/401/403/404/409 for errors).
It is not Level 3 because responses carry no hypermedia links (HATEOAS) telling the client what it can do next.

## Task 4 - MongoDB / Mongoose schema design and business rules

Collections (all with `{ timestamps: true }`): `User`, `Doctor`, `Appointment` (see `backend/models/`).
Validation lives in the schemas: `required`, `unique`, `enum`, `min`/`max`, `match` (10-digit phone, email format),
`password` is `select: false`, `email` is lowercased.

Indexes on `Appointment`: `{ doctorId: 1, date: 1, timeSlot: 1 }` (slot-clash lookups) and `{ patientId: 1, date: -1 }` (my appointments, newest first).
The first one is also **unique for non-cancelled appointments** (partial index), so MongoDB itself rejects a double booking even when two requests pass the `findOne` check at the same moment; the controller turns that duplicate-key error into the same `409`. Cancelled slots are ignored, so they can be booked again.

### Seed data

```bash
cd backend
npm run seed
```

Creates a small demo dataset: 4 doctors (one with `isAvailable: false`), 3 accounts and 5 appointments (one per status).
All accounts share the password `Medislot@123` (override with `SEED_PASSWORD`); the doctor role is set directly in the database:

| Email | Role |
|---|---|
| 24cs050@charusat.edu.in | patient (3 appointments) |
| vivekmaheshwari11@gmail.com | patient (2 appointments) |
| 24cs069@charusat.edu.in | doctor |

Safe to run repeatedly (records are matched by name, email or appointment number and updated). New patients register through the app.

### Booking and lifecycle rules

| Rule | Where | Result |
|---|---|---|
| Doctor missing or `isAvailable: false` | `POST /appointments` | 400 |
| Same doctor, date and time slot already has a non-cancelled appointment | `POST /appointments` | 409 |
| `fee` = doctor's fee, or 80% (rounded) for video; client-sent `fee` ignored | `POST /appointments` | server-computed |
| `appointmentNo` = `MS` + timestamp + 3 random digits | `POST /appointments` | unique, 201 |
| Cancel only when status is `booked` | `PATCH /:id/cancel` | else 400 (403 if not the owner) |
| A cancelled slot can be booked again | `POST /appointments` | clash check ignores `cancelled` |
| Status moves forward one step: booked, checked-in, in-consultation, completed | `PATCH /:id/status` | backward or skipped move: 400 |
| Dates are stored at midnight UTC | `validateAppointment` | same-day bookings compare equal |

### Database errors mapped to JSON (no raw Mongoose errors)

Real error objects passed through `middleware/errorHandler.js`:

```text
ValidationError -> 400 {"success":false,"message":"Validation failed","errors":["Specialization is required","Consultation fee must be at least 100"]}
Phone mismatch  -> 400 {"success":false,"message":"Validation failed","errors":["Phone must be a 10-digit number"]}
Duplicate email -> 409 {"success":false,"message":"Duplicate value: email already exists"}
CastError       -> 400 {"success":false,"message":"Invalid _id: abc"}
Anything else   -> 500 {"success":false,"message":"Internal server error"}
```

## Task 5 - Caching, event-driven processing and scaling

### (a) In-memory caching (`node-cache`, 60 s TTL)

`GET /api/v1/doctors` stores its result under the single key `doctors:all` and sets the response header
`X-Cache: MISS` (served from MongoDB) or `X-Cache: HIT` (served from memory).
`PATCH /api/v1/doctors/:id` calls `cache.del('doctors:all')`, so the next GET is a MISS and shows the new availability.

### (b) Response-time evidence (Postman, `GET /api/v1/doctors`)

> Fill these in from your own Postman runs. Send the request once after a restart (MISS), then repeat within 60 s (HIT).
> To get 3 MISS values, `PATCH` a doctor between runs (this clears the cache).

| Run | MISS (ms) | HIT (ms) |
|---|---|---|
| 1 | _ | _ |
| 2 | _ | _ |
| 3 | _ | _ |
| **Average** | _ | _ |

Interpretation: _one sentence: a HIT skips the MongoDB query, so it should be noticeably faster than a MISS._

### (c) Event-driven background work

`events/appointmentEvents.js` exports one shared instance of a class that extends `EventEmitter`.
After an appointment is saved, `POST /appointments` emits `appointment-booked` (appointmentNo, doctor name, date, time slot)
and immediately returns `201`. `listeners/reminderListener.js` (loaded once in `server.js`) simulates a 2-second SMS and
logs `[REMINDER] start` and `[REMINDER] done` with timestamps. Its whole body is inside `try/catch`, so a failure is logged and
never crashes the server.

Expected console order (the request line appears before `[REMINDER] done`, about 2 s earlier):

```text
[REMINDER] start <time> - MS... (Dr. ..., 2026-12-20 09:00)
[POST] [/api/v1/appointments] [201] [..  ms]
[REMINDER] done  <time> - SMS reminder sent for MS...
```

### (d) Scaling analysis: 3 instances behind a load balancer

Each instance has its own memory, so `node-cache` becomes three separate caches: a doctor's availability change clears the cache on only the
instance that handled the PATCH, and the other two serve stale data for up to 60 s (use Redis as a shared cache).
The in-process `EventEmitter` only reaches listeners in the same instance, and a reminder is lost if that instance dies (use a durable queue such as BullMQ/RabbitMQ with a worker).
The slot-clash `findOne` check is a read-then-write, so two patients on different instances can both pass it and both save (I reproduced this with parallel requests); the fix, now in the code, is a unique partial index on
`{ doctorId, date, timeSlot }` for non-cancelled appointments, so MongoDB rejects the second write with a duplicate-key error that is returned as a 409 (the database is the single source of truth, which is why this works across any number of instances).
In all three cases the fix is stateless service design: keep no shared state in a server process and move it to shared stores (Redis, a queue, the database), so any instance can handle any request and instances can be added or removed freely.

