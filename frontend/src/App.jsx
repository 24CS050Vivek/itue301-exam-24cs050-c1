import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import NavBar from './components/NavBar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LoginPage from './pages/LoginPage.jsx';
import BookAppointmentPage from './pages/BookAppointmentPage.jsx';
import MyAppointmentsPage from './pages/MyAppointmentsPage.jsx';

// Lazy-loaded: its code is only downloaded when /doctor is opened by a doctor
const DoctorPanel = lazy(() => import('./pages/DoctorPanel.jsx'));

export default function App() {
  // The login screen is full-bleed and has its own branding, so it has no navbar
  const isLogin = useLocation().pathname === '/';

  return (
    <>
      {!isLogin && <NavBar />}
      <main className={isLogin ? 'full' : 'container'}>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route
            path="/book"
            element={
              <ProtectedRoute>
                <BookAppointmentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-appointments"
            element={
              <ProtectedRoute>
                <MyAppointmentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor"
            element={
              <ProtectedRoute role="doctor">
                <Suspense fallback={<p className="loading-line"><span className="spinner" /> Loading doctor tools…</p>}>
                  <DoctorPanel />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
