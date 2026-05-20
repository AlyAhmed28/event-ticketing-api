const Joi = require('joi');

const baseEvent = {
  title: Joi.string().min(3).max(100).trim(),
  description: Joi.string().min(10).max(2000).trim(),
  category: Joi.string().valid('music', 'sports', 'tech', 'arts', 'food', 'business', 'other'),
  venue: Joi.string().trim(),
  date: Joi.date().greater('now').messages({
    'date.greater': 'Event date must be in the future',
  }),
  price: Joi.number().min(0),
  totalTickets: Joi.number().integer().min(1),
};

// All fields required when creating
exports.createEventSchema = Joi.object({
  title: baseEvent.title.required(),
  description: baseEvent.description.required(),
  category: baseEvent.category.required(),
  venue: baseEvent.venue.required(),
  date: baseEvent.date.required(),
  price: baseEvent.price.required(),
  totalTickets: baseEvent.totalTickets.required(),
});

// All fields optional when updating (partial update)
exports.updateEventSchema = Joi.object(baseEvent).min(1).messages({
  'object.min': 'Provide at least one field to update',
});