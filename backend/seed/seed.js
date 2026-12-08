// Seeds a small demo dataset (4 doctors, 3 accounts, 5 appointments).
// Safe to run more than once: every record is matched by a natural key and updated in place.
//   npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const Appointment = require('../models/Appointment');

const DOCTORS = [
  { name: 'Dr. Asha Mehta', specialization: 'Cardiology', consultationFee: 500, isAvailable: true },
  { name: 'Dr. Rohan Shah', specialization: 'Dermatology', consultationFee: 350, isAvailable: true },
  { name: 'Dr. Kiran Joshi', specialization: 'Pediatrics', consultationFee: 600, isAvailable: true },
  { name: 'Dr. Neha Patel', specialization: 'ENT', consultationFee: 400, isAvailable: false }, // unavailable
];

// Demo accounts. The doctor role is set here directly (the register endpoint can only create patients).
const USERS = [
  { name: 'Vivek Maheshwari', email: '24cs050@charusat.edu.in', phone: '9000000050', role: 'patient' },
  { name: 'Vivek M.', email: 'vivekmaheshwari11@gmail.com', phone: '9000000011', role: 'patient' },
  { name: 'Dr. Demo Doctor', email: '24cs069@charusat.edu.in', phone: '9000000069', role: 'doctor' },
];

// One appointment per status so every badge is visible. Dates are relative to today (midnight UTC).
const APPOINTMENTS = [
  { no: 'MS2026SEED001', patient: '24cs050@charusat.edu.in', doctor: 'Dr. Asha Mehta', day: 3, slot: '10:00', visitType: 'in-person', status: 'booked' },
  { no: 'MS2026SEED002', patient: '24cs050@charusat.edu.in', doctor: 'Dr. Rohan Shah', day: 0, slot: '11:30', visitType: 'video', status: 'checked-in' },
  { no: 'MS2026SEED003', patient: '24cs050@charusat.edu.in', doctor: 'Dr. Kiran Joshi', day: -4, slot: '09:30', visitType: 'in-person', status: 'completed' },
  { no: 'MS2026SEED004', patient: 'vivekmaheshwari11@gmail.com', doctor: 'Dr. Asha Mehta', day: 0, slot: '09:00', visitType: 'video', status: 'in-consultation' },
  { no: 'MS2026SEED005', patient: 'vivekmaheshwari11@gmail.com', doctor: 'Dr. Rohan Shah', day: 2, slot: '12:00', visitType: 'in-person', status: 'cancelled' },
];

const dayFromToday = (offset) => {
  const t = new Date();
  return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() + offset));
};
const feeFor = (consultationFee, visitType) => (visitType === 'video' ? Math.round(consultationFee * 0.8) : consultationFee);

async function seed() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set in .env');
  await mongoose.connect(process.env.MONGO_URI);
  await Appointment.init(); // make sure indexes exist before inserting

  const doctors = {};
  for (const d of DOCTORS) {
    doctors[d.name] = await Doctor.findOneAndUpdate({ name: d.name }, d, { upsert: true, returnDocument: 'after', runValidators: true });
  }

  const password = process.env.SEED_PASSWORD || 'Medislot@123';
  const hash = await bcrypt.hash(password, 10);
  const users = {};
  for (const u of USERS) {
    users[u.email] = await User.findOneAndUpdate({ email: u.email }, { ...u, password: hash }, { upsert: true, returnDocument: 'after', runValidators: true });
  }

  for (const a of APPOINTMENTS) {
    const doctor = doctors[a.doctor];
    await Appointment.findOneAndUpdate(
      { appointmentNo: a.no },
      {
        appointmentNo: a.no,
        patientId: users[a.patient]._id,
        doctorId: doctor._id,
        date: dayFromToday(a.day),
        timeSlot: a.slot,
        visitType: a.visitType,
        fee: feeFor(doctor.consultationFee, a.visitType),
        status: a.status,
      },
      { upsert: true, runValidators: true }
    );
  }

  console.log(`[SEED] ${DOCTORS.length} doctors (1 unavailable), ${USERS.length} accounts, ${APPOINTMENTS.length} appointments`);
  console.log(`[SEED] Password for all demo accounts: ${password}`);
  USERS.forEach((u) => console.log(`[SEED]   ${u.role.padEnd(7)} ${u.email}`));
}

seed()
  .catch((err) => {
    console.error('[SEED] Failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
