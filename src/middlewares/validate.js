const AppError = require('../utils/AppError');

// Generic validation middleware factory
const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly: false,    // collect ALL errors, not just the first
    stripUnknown: true,   // remove fields not in the schema
  });

  if (error) {
    const message = error.details.map((d) => d.message).join(', ');
    return next(new AppError(message, 400));
  }

  // Replace req.body with the cleaned, validated version
  req.body = value;
  next();
};

module.exports = validate;