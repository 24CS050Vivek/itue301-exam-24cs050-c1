// Seeds demo data. Safe to run more than once: records are matched by name/email and updated.
//   npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const DOCTORS = [
  { name: 'Dr. Asha Mehta', specialization: 'Cardiology', consultationFee: 500, isAvailable: true },
  { name: 'Dr. Rohan Shah', specialization: 'Dermatology', consultationFee: 350, isAvailable: true },
  { name: 'Dr. Kiran Joshi', specialization: 'Pediatrics', consultationFee: 600, isAvailable: true },
  { name: 'Dr. Neha Patel', specialization: 'ENT', consultationFee: 400, isAvailable: false }, // unavailable
];

// Doctor login account: role is set here directly (the register endpoint can only create patients)
const DOCTOR_USER = {
  name: 'Dr. Asha Mehta',
  email: 'doctor@medislot.com',
  phone: '9876543210',
  role: 'doctor',
};

async function seed() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set in .env');
  await mongoose.connect(process.env.MONGO_URI);

  for (const d of DOCTORS) {
    await Doctor.findOneAndUpdate({ name: d.name }, d, { upsert: true, runValidators: true });
  }

  const password = process.env.SEED_DOCTOR_PASSWORD || 'Doctor@123';
  const hash = await bcrypt.hash(password, 10);
  await User.findOneAndUpdate(
    { email: DOCTOR_USER.email },
    { ...DOCTOR_USER, password: hash },
    { upsert: true, runValidators: true }
  );

  console.log(`[SEED] ${DOCTORS.length} doctors ready (1 unavailable)`);
  console.log(`[SEED] Doctor login: ${DOCTOR_USER.email} / ${password}`);
}

seed()
  .catch((err) => {
    console.error('[SEED] Failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
