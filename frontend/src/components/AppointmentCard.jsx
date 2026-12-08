import { formatDate } from '../utils/helpers.js';

// Colour map for the status pill
const STATUS_COLORS = {
  booked: { background: '#dbeafe', color: '#1d4ed8' }, // blue
  'checked-in': { background: '#ccfbf1', color: '#0f766e' }, // teal
  'in-consultation': { background: '#ffedd5', color: '#c2410c' }, // orange
  completed: { background: '#dcfce7', color: '#15803d' }, // green
  cancelled: { background: '#e5e7eb', color: '#4b5563' }, // grey
};

// Presentational only: receives data + onCancel, never calls the API itself.
export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  return (
    <article className="card appt-card">
      <header className="appt-head">
        <h3>{appointmentNo}</h3>
        <div className="appt-tags">
          {visitType === 'video' && <span className="tag-video">VIDEO</span>}
          <span className="pill" style={STATUS_COLORS[status] || STATUS_COLORS.cancelled}>
            {status}
          </span>
        </div>
      </header>

      <dl className="appt-details">
        <div>
          <dt>Doctor</dt>
          <dd>{doctorName}</dd>
        </div>
        <div>
          <dt>Date</dt>
          <dd>{formatDate(date)}</dd>
        </div>
        <div>
          <dt>Time slot</dt>
          <dd>{timeSlot}</dd>
        </div>
        <div>
          <dt>Visit type</dt>
          <dd>{visitType}</dd>
        </div>
        <div>
          <dt>Fee</dt>
          <dd>₹{fee}</dd>
        </div>
      </dl>

      {status === 'booked' && (
        <button className="btn btn-danger" onClick={() => onCancel(appointmentNo)}>
          Cancel
        </button>
      )}
    </article>
  );
}
