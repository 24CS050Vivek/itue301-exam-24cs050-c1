const Doctor = require('../models/Doctor');
const { cache, DOCTORS_KEY } = require('../cache/cache');

// GET /api/v1/doctors  (public) - cached for 60s; X-Cache tells us where the answer came from
exports.listDoctors = async (req, res) => {
  const cached = cache.get(DOCTORS_KEY);
  if (cached) {
    res.set('X-Cache', 'HIT');
    return res.json({ success: true, data: cached });
  }

  const doctors = await Doctor.find().sort({ name: 1 }).lean();
  cache.set(DOCTORS_KEY, doctors);

  res.set('X-Cache', 'MISS');
  res.json({ success: true, data: doctors });
};

// PATCH /api/v1/doctors/:id  (doctor) - toggle isAvailable
exports.toggleAvailability = async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

  doctor.isAvailable = !doctor.isAvailable;
  await doctor.save();

  // Invalidate: the next GET /doctors is a MISS and shows the new availability
  cache.del(DOCTORS_KEY);

  res.json({ success: true, data: doctor });
};
