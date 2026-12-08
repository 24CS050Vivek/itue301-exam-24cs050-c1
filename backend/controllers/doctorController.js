const Doctor = require('../models/Doctor');

// GET /api/v1/doctors  (public)
exports.listDoctors = async (req, res) => {
  const doctors = await Doctor.find().sort({ name: 1 });
  res.json({ success: true, data: doctors });
};

// PATCH /api/v1/doctors/:id  (doctor) - toggle isAvailable
exports.toggleAvailability = async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

  doctor.isAvailable = !doctor.isAvailable;
  await doctor.save();

  res.json({ success: true, data: doctor });
};
