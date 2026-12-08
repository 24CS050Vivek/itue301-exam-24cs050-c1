import { useEffect, useState } from 'react';
import { API_URL, TIME_SLOTS, VISIT_TYPES, calculateFee } from '../utils/helpers.js';

export default function BookAppointmentPage() {
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Controlled inputs
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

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

  const handleSubmit = (e) => {
    e.preventDefault();
    // POST /api/v1/appointments is wired up in Task 2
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

          <button className="btn btn-primary">Book appointment</button>
        </form>
      )}
    </section>
  );
}
