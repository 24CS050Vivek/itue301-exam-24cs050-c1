require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
require('./listeners/reminderListener'); // register the event listener once, at startup

const PORT = process.env.PORT || 5000;

async function start() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set in .env');
  await connectDB();
  app.listen(PORT, () => console.log(`[SERVER] MediSlot API running on http://localhost:${PORT}/api/v1`));
}

start().catch((err) => {
  console.error('[SERVER] Failed to start:', err.message);
  process.exit(1);
});
