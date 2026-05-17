const Event = require('../models/eventModel');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/events — public, list all events
exports.getAllEvents = asyncHandler(async (req, res, next) => {
  const events = await Event.find().populate('organizer', 'name email');

  res.status(200).json({
    status: 'success',
    results: events.length,
    data: { events },
  });
});

// GET /api/events/:id — public, get one event
exports.getEvent = asyncHandler(async (req, res, next) => {
  const event = await Event.findById(req.params.id).populate(
    'organizer',
    'name email'
  );

  if (!event) {
    return next(new AppError('No event found with that ID', 404));
  }

  res.status(200).json({
    status: 'success',
    data: { event },
  });
});

// POST /api/events — organizer only
exports.createEvent = asyncHandler(async (req, res, next) => {
  // Force the organizer field to be the logged-in user
  // (don't trust whatever the client sends in the body)
  req.body.organizer = req.user._id;

  // Strip availableTickets if the client sneaks it in
  delete req.body.availableTickets;

  const newEvent = await Event.create(req.body);

  res.status(201).json({
    status: 'success',
    data: { event: newEvent },
  });
});

// PATCH /api/events/:id — organizer who owns it
exports.updateEvent = asyncHandler(async (req, res, next) => {
  const event = await Event.findById(req.params.id);

  if (!event) {
    return next(new AppError('No event found with that ID', 404));
  }

  // Ownership check: only the organizer who created this event can update it
  if (event.organizer.toString() !== req.user._id.toString()) {
    return next(new AppError('You can only update your own events', 403));
  }

  // Don't allow changing the organizer or availableTickets via this endpoint
  delete req.body.organizer;
  delete req.body.availableTickets;

  const updatedEvent = await Event.findByIdAndUpdate(req.params.id, req.body, {
    new: true,            // return the updated document, not the old one
    runValidators: true,  // re-run schema validation on update
  });

  res.status(200).json({
    status: 'success',
    data: { event: updatedEvent },
  });
});

// 📌 DELETE /api/events/:id — organizer who owns it
exports.deleteEvent = asyncHandler(async (req, res, next) => {
  const event = await Event.findById(req.params.id);

  if (!event) {
    return next(new AppError('No event found with that ID', 404));
  }

  if (event.organizer.toString() !== req.user._id.toString()) {
    return next(new AppError('You can only delete your own events', 403));
  }

  await Event.findByIdAndDelete(req.params.id);

  res.status(204).json({
    status: 'success',
    data: null,
  });
});