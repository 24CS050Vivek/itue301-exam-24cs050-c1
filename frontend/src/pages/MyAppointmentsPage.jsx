import AppointmentCard from '../components/AppointmentCard.jsx';

// Task 1 preview only: sample data to show the AppointmentCard.
// Task 2 replaces this with GET /api/v1/appointments/my.
const SAMPLE = [
  { appointmentNo: 'MS1733644800123', doctorName: 'Dr. Asha Mehta', date: '2026-12-15', timeSlot: '10:00', visitType: 'in-person', status: 'booked', fee: 500 },
  { appointmentNo: 'MS1733644800456', doctorName: 'Dr. Rohan Shah', date: '2026-12-16', timeSlot: '11:30', visitType: 'video', status: 'checked-in', fee: 400 },
  { appointmentNo: 'MS1733644800789', doctorName: 'Dr. Asha Mehta', date: '2026-12-10', timeSlot: '09:30', visitType: 'in-person', status: 'in-consultation', fee: 500 },
  { appointmentNo: 'MS1733644800111', doctorName: 'Dr. Rohan Shah', date: '2026-12-01', timeSlot: '12:00', visitType: 'video', status: 'completed', fee: 400 },
  { appointmentNo: 'MS1733644800222', doctorName: 'Dr. Asha Mehta', date: '2026-12-03', timeSlot: '09:00', visitType: 'in-person', status: 'cancelled', fee: 500 },
];

export default function MyAppointmentsPage() {
  const handleCancel = (appointmentNo) => {
    // Wired to PATCH /api/v1/appointments/:id/cancel in Task 2
    console.log('cancel requested for', appointmentNo);
  };

  return (
    <section>
      <h2>My appointments</h2>
      <div className="grid">
        {SAMPLE.map((a) => (
          <AppointmentCard key={a.appointmentNo} {...a} onCancel={handleCancel} />
        ))}
      </div>
    </section>
  );
}
