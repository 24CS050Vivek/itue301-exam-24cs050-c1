import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../utils/api.js';

const STATUS_OPTIONS = ['All', 'booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];
const TYPE_OPTIONS = ['All', 'in-person', 'video'];

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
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
      // Update just this appointment in state: no full re-fetch
      setAppointments((prev) => prev.map((a) => (a._id === target._id ? { ...a, ...updated, doctorId: updated.doctorId?.name ? updated.doctorId : a.doctorId } : a)));
    } catch {
      setCancelError('Unable to cancel the appointment. Please try again.');
    }
  };

  // Both filters combine on the already-fetched array (no new API request)
  const visible = appointments.filter(
    (a) => (status === 'All' || a.status === status) && (type === 'All' || a.visitType === type)
  );

  return (
    <section>
      <h2>My appointments</h2>

      {loading && <p className="muted">Loading your appointments…</p>}
      {!loading && error && <p className="msg-error">{error}</p>}

      {!loading && !error && (
        <>
          <div className="filters">
            <label>
              Status
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Visit type
              <select value={type} onChange={(e) => setType(e.target.value)}>
                {TYPE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <span className="muted">
              Showing {visible.length} of {appointments.length}
            </span>
          </div>

          {cancelError && <p className="msg-error">{cancelError}</p>}

          {visible.length === 0 ? (
            <p className="muted">
              {appointments.length === 0 ? 'You have no appointments yet.' : 'No appointments match your filters.'}
            </p>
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
