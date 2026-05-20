const mongoose = require('mongoose');
const Booking = require('../models/bookingModel');
const Event = require('../models/eventModel');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// POST /api/bookings — logged-in users book tickets
exports.createBooking = asyncHandler(async (req, res, next) => {
  const { eventId, quantity } = req.body;

  // 1. Basic input validation
/*   if (!eventId || !quantity) {
    return next(new AppError('eventId and quantity are required', 400));
  }
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    return next(new AppError('Invalid event ID', 400));
  }
  if (quantity < 1 || quantity > 10) {
    return next(new AppError('Quantity must be between 1 and 10', 400));
  } */

  // 2. Start a session for the transaction
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // 3. Atomically check availability AND decrement tickets
    const event = await Event.findOneAndUpdate(
      {
        _id: eventId,
        availableTickets: { $gte: quantity },
        date: { $gt: new Date() }, // can't book past events
      },
      { $inc: { availableTickets: -quantity } },
      { new: true, session }
    );

    if (!event) {
      // Either event doesn't exist, has passed, or not enough tickets
      // We need to figure out which to give a clear error message
      const eventCheck = await Event.findById(eventId).session(session);

      await session.abortTransaction();
      session.endSession();

      if (!eventCheck) {
        return next(new AppError('Event not found', 404));
      }
      if (eventCheck.date <= new Date()) {
        return next(new AppError('Cannot book past events', 400));
      }
      return next(
        new AppError(
          `Not enough tickets available. Only ${eventCheck.availableTickets} left.`,
          400
        )
      );
    }

    // 4. Create the booking document
    const totalPrice = event.price * quantity;
    const booking = await Booking.create(
      [
        {
          user: req.user._id,
          event: eventId,
          quantity,
          totalPrice,
          status: 'confirmed',
        },
      ],
      { session }
    );

    // 5. Commit the transaction — both operations succeed together
    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      status: 'success',
      data: { booking: booking[0] },
    });
  } catch (error) {
    // Something failed — roll back both operations
    await session.abortTransaction();
    session.endSession();
    throw error; // let the global error handler take it
  }
});

// GET /api/bookings/my — current user's bookings
exports.getMyBookings = asyncHandler(async (req, res, next) => {
  const bookings = await Booking.find({ user: req.user._id })
    .sort('-createdAt')
    .populate('event', 'title date venue banner price');

  res.status(200).json({
    status: 'success',
    results: bookings.length,
    data: { bookings },
  });
});

// GET /api/events/:id/attendees — organizer sees who booked their event
exports.getEventAttendees = asyncHandler(async (req, res, next) => {
  const event = await Event.findById(req.params.id);
  if (!event) {
    return next(new AppError('Event not found', 404));
  }
  if (event.organizer.toString() !== req.user._id.toString()) {
    return next(new AppError('You can only see attendees for your own events', 403));
  }

  const bookings = await Booking.find({
    event: req.params.id,
    status: 'confirmed',
  })
    .sort('-createdAt')
    .populate('user', 'name email');

  res.status(200).json({
    status: 'success',
    results: bookings.length,
    data: { bookings },
  });
});

// PATCH /api/bookings/:id/cancel — user cancels their booking
exports.cancelBooking = asyncHandler(async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const booking = await Booking.findById(req.params.id).session(session);

    if (!booking) {
      await session.abortTransaction();
      session.endSession();
      return next(new AppError('Booking not found', 404));
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      await session.abortTransaction();
      session.endSession();
      return next(new AppError('You can only cancel your own bookings', 403));
    }

    if (booking.status === 'cancelled') {
      await session.abortTransaction();
      session.endSession();
      return next(new AppError('Booking is already cancelled', 400));
    }

    // Cancel the booking
    booking.status = 'cancelled';
    await booking.save({ session });

    // Return the tickets to the event
    await Event.findByIdAndUpdate(
      booking.event,
      { $inc: { availableTickets: booking.quantity } },
      { session }
    );

    await session.commitTransaction();
    session.endSession();

    res.status(200).json({
      status: 'success',
      data: { booking },
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
});