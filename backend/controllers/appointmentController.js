const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const appointmentEvents = require('../events/appointmentEvents');
const { STATUS_FLOW, computeFee } = require('../utils/constants');

const populateDoctor = (query) => query.populate('doctorId', 'name specialization');

// MS + timestamp + 3 random digits
const generateAppointmentNo = () => `MS${Date.now()}${Math.floor(100 + Math.random() * 900)}`;

// POST /api/v1/appointments  (patient) - body already validated by validateAppointment
exports.bookAppointment = async (req, res) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  // (a) doctor must exist and be available
  const doctor = await Doctor.findById(doctorId);
  if (!doctor || !doctor.isAvailable) {
    return res.status(400).json({ success: false, message: 'Doctor does not exist or is not available' });
  }

  // (b) the same doctor cannot have two live appointments in one slot
  const clash = await Appointment.findOne({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } });
  if (clash) {
    return res.status(409).json({ success: false, message: 'This slot is already booked for the selected doctor' });
  }

  // (c) fee is always computed on the server; any fee sent by the client is ignored
  const fee = computeFee(doctor.consultationFee, visitType);

  // (d) + (e) unique appointment number, save, 201
  let appointment;
  try {
    appointment = await Appointment.create({
      appointmentNo: generateAppointmentNo(),
      patientId: req.user.id,
      doctorId,
      date,
      timeSlot,
      visitType,
      fee,
    });
  } catch (err) {
    // Two requests passed the check above at the same moment: the unique index let only one win
    if (err.code === 11000 && err.keyPattern && err.keyPattern.timeSlot) {
      return res.status(409).json({ success: false, message: 'This slot is already booked for the selected doctor' });
    }
    throw err;
  }

  // Fire-and-forget: the SMS reminder runs in the background, we do not wait for it
  try {
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date.toISOString().slice(0, 10),
      timeSlot: appointment.timeSlot,
    });
  } catch (err) {
    console.error('[EVENT] emit failed:', err.message);
  }

  res.status(201).json({ success: true, data: appointment });
};

// GET /api/v1/appointments/my  (patient) - own appointments, newest first
exports.myAppointments = async (req, res) => {
  const appointments = await populateDoctor(Appointment.find({ patientId: req.user.id }).sort({ date: -1 }));
  res.json({ success: true, data: appointments });
};

// GET /api/v1/appointments  (doctor) - the clinic queue: every appointment, soonest first
exports.listAllAppointments = async (req, res) => {
  const appointments = await Appointment.find()
    .sort({ date: 1, timeSlot: 1 })
    .populate('doctorId', 'name specialization')
    .populate('patientId', 'name');
  res.json({ success: true, data: appointments });
};

// PATCH /api/v1/appointments/:id/cancel  (owner only)
exports.cancelAppointment = async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });

  if (String(appointment.patientId) !== req.user.id) {
    return res.status(403).json({ success: false, message: 'You can only cancel your own appointments' });
  }
  if (appointment.status !== 'booked') {
    return res.status(400).json({ success: false, message: `Only booked appointments can be cancelled (current status: ${appointment.status})` });
  }

  appointment.status = 'cancelled';
  await appointment.save();
  await appointment.populate('doctorId', 'name specialization');

  res.json({ success: true, data: appointment });
};

// PATCH /api/v1/appointments/:id/status  (doctor)
// booked -> checked-in -> in-consultation -> completed. Forward, one step at a time.
// Optional body { status } must equal the next step; otherwise we advance to the next step.
exports.advanceStatus = async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });

  const index = STATUS_FLOW.indexOf(appointment.status);
  if (index === -1) {
    return res.status(400).json({ success: false, message: `A ${appointment.status} appointment cannot be moved` });
  }
  if (index === STATUS_FLOW.length - 1) {
    return res.status(400).json({ success: false, message: 'Appointment is already completed' });
  }

  const next = STATUS_FLOW[index + 1];
  const requested = req.body && req.body.status;
  if (requested && requested !== next) {
    return res.status(400).json({
      success: false,
      message: `Invalid move: ${appointment.status} -> ${requested}. The next allowed status is "${next}"`,
    });
  }

  appointment.status = next;
  await appointment.save();
  await appointment.populate('doctorId', 'name specialization');

  res.json({ success: true, data: appointment });
};
