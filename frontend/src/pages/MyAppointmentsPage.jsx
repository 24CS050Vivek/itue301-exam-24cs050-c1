import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard.jsx';
import Icon from '../components/Icon.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../utils/api.js';

const STATUS_OPTIONS = ['All', 'booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];
const TYPE_OPTIONS = ['All', 'in-person', 'video'];

export default function MyAppointmentsPage() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('All');
  const [type, setType] = useState('All');
  const [cancelError, setCancelError] = useState('');

  // Session expired / invalid token: clear auth and go to login
  const handleUnauthorized = () => {
    logout();
    navigate('/');
  };

  useEffect(() => {
    async function load() {
      try {
        const { res, data } = await apiFetch('/appointments/my', { token });
        if (res.status === 401) return handleUnauthorized();
        if (!res.ok) throw new Error();
        setAppointments(data.data || data);
      } catch {
        setError('Unable to load your appointments. Please try again.');
      } finally {
        setLoading(false);
      }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // onCancel receives appointmentNo (from the card); PATCH needs the document id
  const handleCancel = async (appointmentNo) => {
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;
    setCancelError('');
    try {
      const { res, data } = await apiFetch(`/appointments/${target._id}/cancel`, { method: 'PATCH', token });
      if (res.status === 401) return handleUnauthorized();
      if (!res.ok) return setCancelError(data.message || 'Unable to cancel the appointment.');
      const updated = data.data || data;
      // Update just this appointment in state from the response: no full re-fetch
      setAppointments((prev) =>
        prev.map((a) => (a._id === target._id ? { ...a, ...updated, doctorId: updated.doctorId?.name ? updated.doctorId : a.doctorId } : a))
      );
    } catch {
      setCancelError('Unable to cancel the appointment. Please try again.');
    }
  };

  // Both filters combine on the already-fetched array (no new API request)
  const visible = appointments.filter(
    (a) => (status === 'All' || a.status === status) && (type === 'All' || a.visitType === type)
  );

  // Quick stats, derived from the fetched array
  const upcoming = appointments.filter((a) => a.status === 'booked' || a.status === 'checked-in' || a.status === 'in-consultation').length;
  const completed = appointments.filter((a) => a.status === 'completed').length;

  return (
    <section>
      <div className="page-head page-head-row">
        <div>
          <h1>My appointments</h1>
          <p className="muted">Hello {user?.name?.split(' ')[0]}, here is everything you have booked.</p>
        </div>
        <Link to="/book" className="btn btn-primary">
          New appointment <Icon name="arrow" />
        </Link>
      </div>

      {loading && (
        <>
          <p className="loading-line">
            <span className="spinner" /> Loading your appointments…
          </p>
          <div className="grid">
            {[0, 1, 2].map((i) => (
              <div key={i} className="card skeleton" />
            ))}
          </div>
        </>
      )}
      {!loading && error && <p className="msg msg-error">{error}</p>}

      {!loading && !error && (
        <>
          <div className="stats">
            <div className="stat">
              <strong>{appointments.length}</strong>
              <span>Total</span>
            </div>
            <div className="stat">
              <strong>{upcoming}</strong>
              <span>Active</span>
            </div>
            <div className="stat">
              <strong>{completed}</strong>
              <span>Completed</span>
            </div>
          </div>

          <div className="filters card">
            <label>
              Status
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s === 'All' ? 'All statuses' : s}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Visit type
              <select value={type} onChange={(e) => setType(e.target.value)}>
                {TYPE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t === 'All' ? 'All visit types' : t}
                  </option>
                ))}
              </select>
            </label>
            <span className="muted filter-count">
              Showing {visible.length} of {appointments.length}
            </span>
          </div>

          {cancelError && <p className="msg msg-error">{cancelError}</p>}

          {visible.length === 0 ? (
            <div className="empty">
              <p>{appointments.length === 0 ? 'You have no appointments yet.' : 'No appointments match your filters.'}</p>
              {appointments.length === 0 && (
                <Link to="/book" className="btn btn-primary">
                  Book your first appointment
                </Link>
              )}
            </div>
          ) : (
            <div className="grid">
              {visible.map((a) => (
                <AppointmentCard
                  key={a._id}
                  appointmentNo={a.appointmentNo}
                  doctorName={a.doctorId?.name}
                  date={a.date}
                  timeSlot={a.timeSlot}
                  visitType={a.visitType}
                  status={a.status}
                  fee={a.fee}
                  onCancel={handleCancel}
                />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
