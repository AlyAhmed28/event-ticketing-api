const express = require('express');
const {
  getAllEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
} = require('../controllers/eventController');
const { protect, restrictTo } = require('../middlewares/authMiddleware');

const router = express.Router();

// Public routes — anyone can list and view events
router.get('/', getAllEvents);
router.get('/:id', getEvent);

// Protected routes below — must be logged in for everything below this line
router.use(protect);

// Organizer-only routes
router.post('/', restrictTo('organizer'), createEvent);
router.patch('/:id', restrictTo('organizer'), updateEvent);
router.delete('/:id', restrictTo('organizer'), deleteEvent);

module.exports = router;