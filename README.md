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
