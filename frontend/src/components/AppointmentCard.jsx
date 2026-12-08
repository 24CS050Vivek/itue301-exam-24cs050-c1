import { formatDate } from '../utils/helpers.js';
import Icon from './Icon.jsx';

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
  const isVideo = visitType === 'video';

  return (
    <article className={`card appt-card ${status === 'cancelled' ? 'is-cancelled' : ''}`}>
      <header className="appt-head">
        <div>
          <h3 className="appt-doctor">{doctorName || 'Doctor'}</h3>
          <p className="appt-no">{appointmentNo}</p>
        </div>
        <div className="appt-tags">
          {isVideo && <span className="tag-video">VIDEO</span>}
          <span className="pill" style={STATUS_COLORS[status] || STATUS_COLORS.cancelled}>
            {status}
          </span>
        </div>
      </header>

      <dl className="appt-details">
        <div>
          <dt>
            <Icon name="calendar" size={14} /> Date
          </dt>
          <dd>{formatDate(date)}</dd>
        </div>
        <div>
          <dt>
            <Icon name="clock" size={14} /> Time slot
          </dt>
          <dd>{timeSlot}</dd>
        </div>
        <div>
          <dt>
            <Icon name={isVideo ? 'video' : 'building'} size={14} /> Visit type
          </dt>
          <dd>{visitType}</dd>
        </div>
        <div>
          <dt>Fee</dt>
          <dd className="appt-fee">₹{fee}</dd>
        </div>
      </dl>

      {status === 'booked' && (
        <footer className="appt-foot">
          <button className="btn btn-danger-soft" onClick={() => onCancel(appointmentNo)}>
            Cancel appointment
          </button>
        </footer>
      )}
    </article>
  );
}
