const { EventEmitter } = require('events');

// Custom emitter class for appointment-related domain events
class AppointmentEvents extends EventEmitter {}

// Single shared instance: controllers emit on it, listeners subscribe to it
module.exports = new AppointmentEvents();
