const express = require('express');
const {
  createBooking,
  getMyBookings,
  cancelBooking,
} = require('../controllers/bookingController');
const { protect } = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validate');
const { createBookingSchema } = require('../validators/bookingValidator');

const router = express.Router();

router.use(protect); // every booking route requires login

router.post('/',validate(createBookingSchema), createBooking);
router.get('/my', getMyBookings);
router.patch('/:id/cancel', cancelBooking);

module.exports = router;