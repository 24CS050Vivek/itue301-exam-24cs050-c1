import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../utils/api.js';
import { API_URL, TIME_SLOTS, VISIT_TYPES, calculateFee } from '../utils/helpers.js';

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Controlled inputs
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  // Submit state
  const [submitting, setSubmitting] = useState(false);
  const [bookedNo, setBookedNo] = useState('');
  const [bookError, setBookError] = useState('');

  useEffect(() => {
    fetch(`${API_URL}/doctors`)
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => setDoctors(data.data || data))
      .catch(() => setLoadError('Unable to load doctors. Please try again.'))
      .finally(() => setLoadingDoctors(false));
  }, []);

  // Derived during render from the selected doctor + visit type (no separate state)
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor ? calculateFee(selectedDoctor.consultationFee, visitType) : null;

  const today = new Date().toISOString().slice(0, 10);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBookedNo('');
    setBookError('');
    setSubmitting(true);
    try {
      // The server computes the real fee; we only send the booking choices
      const { res, data } = await apiFetch('/appointments', {
        method: 'POST',
        token,
        body: { doctorId, date, timeSlot, visitType },
      });
      if (res.status === 401) {
        logout();
        return navigate('/');
      }
      if (!res.ok) return setBookError(data.message || 'Unable to book the appointment.');
      setBookedNo((data.data || data).appointmentNo);
    } catch {
      setBookError('Unable to reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card form-card">
      <h2>Book an appointment</h2>

      {loadingDoctors && <p className="muted">Loading doctors…</p>}
      {loadError && <p className="msg-error">{loadError}</p>}

      {!loadingDoctors && !loadError && (
        <form onSubmit={handleSubmit} className="form">
          <label>
            Doctor
            <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
              <option value="">Select a doctor</option>
              {doctors.map((d) => (
                <option key={d._id} value={d._id} disabled={!d.isAvailable}>
                  {d.name} · {d.specialization} · ₹{d.consultationFee}
                  {!d.isAvailable ? ' (unavailable)' : ''}
                </option>
              ))}
            </select>
          </label>

          <label>
            Date
            <input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>

          <label>
            Time slot
            <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}>
              {TIME_SLOTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label>
            Visit type
            <select value={visitType} onChange={(e) => setVisitType(e.target.value)}>
              {VISIT_TYPES.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>

          <p className="fee">Payable fee: ₹{payableFee ?? '___'}</p>

          {bookError && <p className="msg-error">{bookError}</p>}
          {bookedNo && <p className="msg-ok">Appointment booked! Your appointment number is <strong>{bookedNo}</strong></p>}

          <button className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Booking…' : 'Book appointment'}
          </button>
        </form>
      )}
    </section>
  );
}
