const router = require('express').Router();
const ctrl = require('../controllers/appointmentController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');

// Every route here needs a valid JWT
router.use(authGuard);

router.get('/', authorize('doctor'), ctrl.listAllAppointments);
router.post('/', authorize('patient'), validateAppointment, ctrl.bookAppointment);
router.get('/my', authorize('patient'), ctrl.myAppointments);
router.patch('/:id/cancel', ctrl.cancelAppointment); // owner check is inside the controller (403)
router.patch('/:id/status', authorize('doctor'), ctrl.advanceStatus);

module.exports = router;
