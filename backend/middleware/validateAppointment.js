const mongoose = require('mongoose');
const { TIME_SLOTS, VISIT_TYPES, toMidnightUTC } = require('../utils/constants');

// Validates the POST /appointments body and returns 400 before any database call.
function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body || {};
  const errors = [];

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    errors.push('doctorId must be a valid ObjectId');
  }

  const day = date ? toMidnightUTC(date) : null;
  if (!day) {
    errors.push('date must be a valid date (YYYY-MM-DD)');
  } else {
    const today = toMidnightUTC(new Date());
    if (day < today) errors.push('date cannot be in the past');
  }

  if (!TIME_SLOTS.includes(timeSlot)) {
    errors.push(`timeSlot must be one of: ${TIME_SLOTS.join(', ')}`);
  }

  if (visitType !== undefined && !VISIT_TYPES.includes(visitType)) {
    errors.push(`visitType must be one of: ${VISIT_TYPES.join(', ')}`);
  }

  if (errors.length) {
    return res.status(400).json({ success: false, message: errors.join('; '), errors });
  }

  // Hand clean, normalised values to the controller
  req.body.date = day;
  req.body.visitType = visitType || 'in-person';
  next();
}

module.exports = validateAppointment;
