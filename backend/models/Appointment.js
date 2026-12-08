const mongoose = require('mongoose');
const { TIME_SLOTS, VISIT_TYPES, STATUSES } = require('../utils/constants');

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: { type: String, required: [true, 'appointmentNo is required'], unique: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: [true, 'patientId is required'] },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: [true, 'doctorId is required'] },
    date: { type: Date, required: [true, 'Date is required'] },
    timeSlot: {
      type: String,
      enum: { values: TIME_SLOTS, message: 'timeSlot must be one of: ' + TIME_SLOTS.join(', ') },
      required: [true, 'timeSlot is required'],
    },
    visitType: {
      type: String,
      enum: { values: VISIT_TYPES, message: 'visitType must be in-person or video' },
      default: 'in-person',
    },
    fee: { type: Number, min: [0, 'Fee cannot be negative'] },
    status: { type: String, enum: STATUSES, default: 'booked' },
  },
  { timestamps: true }
);

// Slot-clash lookups: same doctor + date + time slot.
// Unique for non-cancelled appointments only, so the DATABASE rejects a double booking even when two
// requests pass the findOne check at the same moment. A cancelled slot can be booked again.
appointmentSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['booked', 'checked-in', 'in-consultation', 'completed'] } },
  }
);
// "My appointments", newest first
appointmentSchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
