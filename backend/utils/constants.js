const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
const VISIT_TYPES = ['in-person', 'video'];
const STATUSES = ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];
// Forward-only visit lifecycle (cancelled is reached only through the cancel endpoint)
const STATUS_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];

// fee = consultationFee, or 80% of it (rounded to the nearest rupee) for a video visit
function computeFee(consultationFee, visitType) {
  return visitType === 'video' ? Math.round(consultationFee * 0.8) : consultationFee;
}

// Any parseable date -> Date at midnight UTC, so two bookings on the same day compare equal
function toMidnightUTC(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

module.exports = { TIME_SLOTS, VISIT_TYPES, STATUSES, STATUS_FLOW, computeFee, toMidnightUTC };
