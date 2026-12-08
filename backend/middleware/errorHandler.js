// Global error handler (registered last). Always returns { success:false, message }
// and never leaks a stack trace or a raw Mongoose error.
function errorHandler(err, req, res, next) {
  // Mongoose schema validation failed -> 400 with a list of messages
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  // Duplicate key (e.g. email already registered) -> 409
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'value';
    return res.status(409).json({ success: false, message: `Duplicate value: ${field} already exists` });
  }

  // Invalid ObjectId -> 400
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: `Invalid ${err.path}: ${err.value}` });
  }

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Malformed JSON in request body' });
  }

  console.error('[ERROR]', err.message); // log server-side only
  res.status(500).json({ success: false, message: 'Internal server error' });
}

module.exports = errorHandler;
