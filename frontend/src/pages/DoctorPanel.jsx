import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../utils/api.js';
import { NEXT_STEP, formatDate, initials } from '../utils/helpers.js';

export default function DoctorPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [queue, setQueue] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([apiFetch('/appointments', { token }), apiFetch('/doctors')])
      .then(([appts, docs]) => {
        if (appts.res.status === 401) {
          logout();
          return navigate('/');
        }
        if (!appts.res.ok || !docs.res.ok) throw new Error();
        setQueue(appts.data.data);
        setDoctors(docs.data.data);
      })
      .catch(() => setError('Unable to load the doctor tools. Please try again.'))
      .finally(() => setLoading(false));
  }, [token]);

  // Move an appointment one step forward; merge the response so patient/doctor names are kept
  const advance = async (appt) => {
    setError('');
    const { res, data } = await apiFetch(`/appointments/${appt._id}/status`, {
      method: 'PATCH',
      token,
      body: { status: NEXT_STEP[appt.status].next },
    });
    if (res.status === 401) {
      logout();
      return navigate('/');
    }
    if (!res.ok) return setError(data.message || 'Unable to update the status.');
    setQueue((prev) => prev.map((a) => (a._id === appt._id ? { ...a, status: data.data.status } : a)));
  };

  const toggleAvailability = async (doctor) => {
    setError('');
    const { res, data } = await apiFetch(`/doctors/${doctor._id}`, { method: 'PATCH', token });
    if (res.status === 401) {
      logout();
      return navigate('/');
    }
    if (!res.ok) return setError(data.message || 'Unable to update availability.');
    setDoctors((prev) => prev.map((d) => (d._id === doctor._id ? data.data : d)));
  };

  return (
    <section>
      <div className="page-head">
        <h1>Doctor panel</h1>
        <p className="muted">Move patients through the visit and control who is bookable.</p>
      </div>

      {loading && (
        <p className="loading-line">
          <span className="spinner" /> Loading…
        </p>
      )}
      {error && <p className="msg msg-error">{error}</p>}

      {!loading && (
        <div className="panel-layout">
          <div className="card">
            <h2>Appointment queue</h2>
            {queue.length === 0 && <p className="muted">No appointments yet.</p>}
            <ul className="queue">
              {queue.map((a) => {
                const step = NEXT_STEP[a.status];
                return (
                  <li key={a._id} className="queue-row">
                    <span className="doc-avatar">{initials(a.patientId?.name)}</span>
                    <div className="queue-main">
                      <strong>{a.patientId?.name || 'Patient'}</strong>
                      <small>
                        {a.doctorId?.name} · {formatDate(a.date)} · {a.timeSlot} · {a.visitType}
                      </small>
                    </div>
                    <span className={`pill status-${a.status}`}>{a.status}</span>
                    {step ? (
                      <button className="btn btn-primary btn-sm" onClick={() => advance(a)}>
                        {step.label}
                      </button>
                    ) : (
                      <span className="queue-end" />
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="card">
            <h2>Availability</h2>
            <ul className="avail">
              {doctors.map((d) => (
                <li key={d._id}>
                  <div>
                    <strong>{d.name}</strong>
                    <small>{d.specialization}</small>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={d.isAvailable}
                    aria-label={`${d.name} availability`}
                    className={`switch-btn ${d.isAvailable ? 'on' : ''}`}
                    onClick={() => toggleAvailability(d)}
                  >
                    <span />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
