const { validationResult } = require('express-validator');
const { AppError } = require('../utils/helpers');

function validateRequest(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const first = errors.array()[0];
    const err = new AppError(first.msg || 'Validation failed', 422, 'VALIDATION_ERROR');
    err.details = errors.array().map((e) => ({ field: e.path, message: e.msg }));
    return next(err);
  }
  return next();
}

module.exports = { validateRequest };
