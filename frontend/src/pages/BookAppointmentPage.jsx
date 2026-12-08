import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Icon from '../components/Icon.jsx';
import { apiFetch } from '../utils/api.js';
import { TIME_SLOTS, VISIT_TYPES, calculateFee, formatDate, initials } from '../utils/helpers.js';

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
    apiFetch('/doctors')
      .then(({ res, data }) => {
        if (!res.ok) throw new Error();
        setDoctors(data.data || data);
      })
      .catch(() => setLoadError('Unable to load doctors. Please try again.'))
      .finally(() => setLoadingDoctors(false));
  }, []);

  // Everything below is derived during render from the selected doctor + visit type (no extra state)
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor ? calculateFee(selectedDoctor.consultationFee, visitType) : null;
  const discount = selectedDoctor ? selectedDoctor.consultationFee - payableFee : 0;
  const today = new Date().toISOString().slice(0, 10);
  const canSubmit = Boolean(selectedDoctor && date) && !submitting;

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
    <section>
      <div className="page-head">
        <h1>Book an appointment</h1>
        <p className="muted">Choose a doctor, a day and a time. Your fee updates as you go.</p>
      </div>

      {loadingDoctors && (
        <p className="loading-line">
          <span className="spinner" /> Loading doctors…
        </p>
      )}
      {loadError && <p className="msg msg-error">{loadError}</p>}

      {!loadingDoctors && !loadError && (
        <form onSubmit={handleSubmit} className="book-layout">
          <div className="book-main">
            <div className="card step">
              <h2>
                <span className="step-no">1</span> Choose a doctor
              </h2>
              <div className="doctor-grid" role="radiogroup" aria-label="Doctor">
                {doctors.map((d) => (
                  <label key={d._id} className={`doctor-card ${doctorId === d._id ? 'selected' : ''} ${!d.isAvailable ? 'disabled' : ''}`}>
                    <input
                      type="radio"
                      name="doctor"
                      value={d._id}
                      checked={doctorId === d._id}
                      disabled={!d.isAvailable}
                      onChange={() => setDoctorId(d._id)}
                    />
                    <span className="doc-avatar">{initials(d.name)}</span>
                    <span className="doc-info">
                      <strong>{d.name}</strong>
                      <small>{d.specialization}</small>
                    </span>
                    <span className="doc-fee">{d.isAvailable ? `₹${d.consultationFee}` : 'Unavailable'}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="card step">
              <h2>
                <span className="step-no">2</span> Pick a day and time
              </h2>
              <label className="field">
                Date
                <input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} required />
              </label>
              <span className="field-label">Time slot</span>
              <div className="slot-grid" role="radiogroup" aria-label="Time slot">
                {TIME_SLOTS.map((s) => (
                  <label key={s} className={`slot ${timeSlot === s ? 'selected' : ''}`}>
                    <input type="radio" name="slot" value={s} checked={timeSlot === s} onChange={() => setTimeSlot(s)} />
                    {s}
                  </label>
                ))}
              </div>
            </div>

            <div className="card step">
              <h2>
                <span className="step-no">3</span> Visit type
              </h2>
              <div className="segmented" role="radiogroup" aria-label="Visit type">
                {VISIT_TYPES.map((v) => (
                  <label key={v} className={visitType === v ? 'selected' : ''}>
                    <input type="radio" name="visitType" value={v} checked={visitType === v} onChange={() => setVisitType(v)} />
                    <Icon name={v === 'video' ? 'video' : 'building'} />
                    <span>
                      {v === 'video' ? 'Video visit' : 'In-person'}
                      {v === 'video' && <em>20% off</em>}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <aside className="book-summary">
            <div className="card summary">
              <h2>Summary</h2>
              <dl>
                <div>
                  <dt>Doctor</dt>
                  <dd>{selectedDoctor ? selectedDoctor.name : '—'}</dd>
                </div>
                <div>
                  <dt>Date</dt>
                  <dd>{date ? formatDate(date) : '—'}</dd>
                </div>
                <div>
                  <dt>Time</dt>
                  <dd>{timeSlot}</dd>
                </div>
                <div>
                  <dt>Visit</dt>
                  <dd>{visitType}</dd>
                </div>
              </dl>

              <div className="fee-lines">
                <div>
                  <span>Consultation fee</span>
                  <span>{selectedDoctor ? `₹${selectedDoctor.consultationFee}` : '—'}</span>
                </div>
                {discount > 0 && (
                  <div className="discount">
                    <span>Video discount (20%)</span>
                    <span>−₹{discount}</span>
                  </div>
                )}
              </div>
              <p className="fee">Payable fee: ₹{payableFee ?? '___'}</p>

              {bookError && <p className="msg msg-error">{bookError}</p>}
              {bookedNo && (
                <div className="success-box">
                  <Icon name="check" size={20} />
                  <div>
                    <strong>Appointment booked!</strong>
                    <span>
                      Your appointment number is <b>{bookedNo}</b>
                    </span>
                    <Link to="/my-appointments">View my appointments</Link>
                  </div>
                </div>
              )}

              <button className="btn btn-primary btn-lg btn-block" disabled={!canSubmit}>
                {submitting ? 'Booking…' : 'Confirm booking'}
              </button>
            </div>
          </aside>
        </form>
      )}
    </section>
  );
}
