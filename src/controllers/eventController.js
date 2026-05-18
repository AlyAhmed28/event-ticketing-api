const Event = require('../models/eventModel');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const uploadToCloudinary = require('../utils/uploadToCloudinary');
const cloudinary = require('../config/cloudinary');
const APIFeatures = require('../utils/APIFeatures');


//  GET /api/events — public, with filtering/sorting/search/pagination
exports.getAllEvents = asyncHandler(async (req, res, next) => {
  // Build the query with features
  const features = new APIFeatures(Event.find(), req.query)
    .filter()
    .search()
    .sort()
    .limitFields()
    .paginate();

  // Execute the query
  const events = await features.query.populate('organizer', 'name email');

  // Get total count for pagination metadata (without skip/limit applied)
  const totalQuery = new APIFeatures(Event.find(), req.query)
    .filter()
    .search();
  const totalResults = await totalQuery.query.countDocuments();

  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const totalPages = Math.ceil(totalResults / limit);

  res.status(200).json({
    status: 'success',
    results: events.length,
    totalResults,
    page,
    totalPages,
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

//  POST /api/events — organizer only
exports.createEvent = asyncHandler(async (req, res, next) => {
  req.body.organizer = req.user._id;
  delete req.body.availableTickets;

  // If a banner image was uploaded, send it to Cloudinary
  if (req.file) {
    const result = await uploadToCloudinary(req.file.buffer);
    req.body.banner = result.secure_url;
  }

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

  if (event.organizer.toString() !== req.user._id.toString()) {
    return next(new AppError('You can only update your own events', 403));
  }

  delete req.body.organizer;
  delete req.body.availableTickets;

  // If a new banner was uploaded, upload it and delete the old one
  if (req.file) {
    const result = await uploadToCloudinary(req.file.buffer);
    req.body.banner = result.secure_url;

    // Delete the old image from Cloudinary if there was one
    if (event.banner) {
      const publicId = extractPublicId(event.banner);
      if (publicId) {
        // Fire and forget — don't block the response if cleanup fails
        cloudinary.uploader.destroy(publicId).catch((err) =>
          console.error('⚠️ Failed to delete old image:', err.message)
        );
      }
    }
  }

  const updatedEvent = await Event.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    status: 'success',
    data: { event: updatedEvent },
  });
});


function extractPublicId(url) {
  try {
    const parts = url.split('/');
    const uploadIndex = parts.findIndex((p) => p === 'upload');
    if (uploadIndex === -1) return null;
    
    const afterUpload = parts.slice(uploadIndex + 1);
    const withoutVersion = afterUpload[0].startsWith('v')
      ? afterUpload.slice(1)
      : afterUpload;
    const publicIdWithExt = withoutVersion.join('/');
    return publicIdWithExt.replace(/\.[^/.]+$/, ''); // remove file extension
  } catch {
    return null;
  }
}

// DELETE /api/events/:id — organizer who owns it
exports.deleteEvent = asyncHandler(async (req, res, next) => {
  const event = await Event.findById(req.params.id);

  if (!event) {
    return next(new AppError('No event found with that ID', 404));
  }

  if (event.organizer.toString() !== req.user._id.toString()) {
    return next(new AppError('You can only delete your own events', 403));
  }

  // Delete the banner from Cloudinary if it exists
  if (event.banner) {
    const publicId = extractPublicId(event.banner);
    if (publicId) {
      cloudinary.uploader.destroy(publicId).catch((err) =>
        console.error('⚠️ Failed to delete image:', err.message)
      );
    }
  }

  await Event.findByIdAndDelete(req.params.id);

  res.status(204).json({
    status: 'success',
    data: null,
  });
});