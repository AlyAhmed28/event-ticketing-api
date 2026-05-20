const Joi = require('joi');

exports.createBookingSchema = Joi.object({
  eventId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/) // MongoDB ObjectId pattern
    .required()
    .messages({
      'string.pattern.base': 'Invalid event ID format',
      'any.required': 'eventId is required',
    }),
  quantity: Joi.number().integer().min(1).max(10).required().messages({
    'number.min': 'Quantity must be at least 1',
    'number.max': 'Cannot book more than 10 tickets at once',
    'any.required': 'Quantity is required',
  }),
});