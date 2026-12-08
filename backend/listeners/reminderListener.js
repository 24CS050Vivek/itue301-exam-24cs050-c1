const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const stamp = () => new Date().toISOString();

// Simulates sending an SMS reminder (2 seconds). It runs in the background:
// the API has already sent its 201 response by the time "done" is logged.
appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    // destructure inside try so a bad payload is caught too, never an unhandled rejection
    const { appointmentNo, doctorName, date, timeSlot } = payload;
    console.log(`[REMINDER] start ${stamp()} - ${appointmentNo} (${doctorName}, ${date} ${timeSlot})`);
    await delay(2000);
    console.log(`[REMINDER] done  ${stamp()} - SMS reminder sent for ${appointmentNo}`);
  } catch (err) {
    console.error(`[REMINDER] failed ${stamp()} - ${err.message}`);
  }
});
