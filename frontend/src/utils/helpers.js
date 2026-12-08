export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
export const VISIT_TYPES = ['in-person', 'video'];

// Fee rule: consultationFee, or 80% of it (nearest rupee) for a video visit
export function calculateFee(consultationFee, visitType) {
  return visitType === 'video' ? Math.round(consultationFee * 0.8) : consultationFee;
}

// ISO date / "YYYY-MM-DD" -> DD/MM/YYYY (UTC parts, so the day never shifts with the timezone)
export function formatDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getUTCFullYear()}`;
}

// "Dr. Asha Mehta" -> "AM"
export function initials(name = '') {
  return name
    .replace(/^dr\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

// Status lifecycle used by the doctor panel
export const NEXT_STEP = {
  booked: { next: 'checked-in', label: 'Check in' },
  'checked-in': { next: 'in-consultation', label: 'Start consultation' },
  'in-consultation': { next: 'completed', label: 'Complete' },
};
