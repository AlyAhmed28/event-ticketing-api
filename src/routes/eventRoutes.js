const express = require('express');
const {
  getAllEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
} = require('../controllers/eventController');
const { protect, restrictTo } = require('../middlewares/authMiddleware');
const upload = require('../middlewares/uploadMiddleware');
const { getEventAttendees } = require('../controllers/bookingController');
const validate = require('../middlewares/validate');
const { createEventSchema, updateEventSchema } = require('../validators/eventValidator');

const router = express.Router();

// Public routes — anyone can list and view events
router.get('/', getAllEvents);
router.get('/:id', getEvent);

// Protected routes below — must be logged in for everything below this line
router.use(protect);

// Organizer-only routes
router.get('/:id/attendees', restrictTo('organizer'), getEventAttendees);
router.post('/', restrictTo('organizer'),upload.single('banner'),validate(createEventSchema), createEvent);
router.patch('/:id', restrictTo('organizer'),upload.single('banner'),validate(updateEventSchema), updateEvent);
router.delete('/:id', restrictTo('organizer'), deleteEvent);

module.exports = router;