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
| Before lazy loading (static `import DoctorPanel`) | 269.41 kB | 85.28 kB | none |
| After lazy loading (`React.lazy(() => import(...))`) | 270.94 kB | 85.91 kB | `DoctorPanel-*.js` 0.34 kB (gzip 0.25 kB) |

**Interpretation:** `DoctorPanel` is currently only a heading and a placeholder, so the chunk is tiny and the main
bundle does not shrink (it grows ~1.5 kB for the lazy/Suspense plumbing). The benefit of the split is structural:
as the doctor tools grow, that code stays out of every patient's download. Verified in the production build that
the `DoctorPanel` chunk is requested only when a doctor opens `/doctor`; a patient is redirected to
`/my-appointments` and never downloads it.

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

Middleware (each in its own file under `backend/middleware/`):
`requestLogger` (global, logs `[METHOD] [PATH] [STATUS] [ms]` on `res.on('finish')`), `authGuard` (Bearer JWT,
sets `req.user = { id, role }`, 401 otherwise), `authorize(...roles)` (403), `validateAppointment` (400 before any DB call),
`notFound` (404 JSON) and `errorHandler` (registered last, `{ success:false, message }`, no stack traces).
Password hashes are never returned (`password` is `select: false` and responses are built from explicit fields).

### Richardson Maturity Model: Level 2

The API models resources as nouns (`/doctors`, `/appointments`) and uses the right HTTP verbs and status codes
(`POST` creates and returns 201, `PATCH` updates, 400/401/403/404/409 for errors).
It is not Level 3 because responses carry no hypermedia links (HATEOAS) telling the client what it can do next.
