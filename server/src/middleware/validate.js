// Validation rules (express-validator) plus one middleware that turns
// any rule failures into a 400 error for the central error handler.
const { body, param, query, validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

const STATUSES = ['Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected'];

function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const details = result.array().map((e) => ({ field: e.path, message: e.msg }));
  next(new AppError('Validation failed', 400, details));
}

const signupRules = [
  body('name').trim().notEmpty().withMessage('Name is required')
    .isLength({ max: 100 }).withMessage('Name must be under 100 characters'),
  body('email').trim().isEmail().withMessage('A valid email is required').normalizeEmail({ gmail_remove_dots: false }),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters').bail()
    .matches(/\d/).withMessage('Password must contain a number'),
];

const loginRules = [
  body('email').trim().isEmail().withMessage('A valid email is required').normalizeEmail({ gmail_remove_dots: false }),
  body('password').notEmpty().withMessage('Password is required'),
];

const applicationRules = [
  body('company').trim().notEmpty().withMessage('Company is required')
    .isLength({ max: 150 }).withMessage('Company must be under 150 characters'),
  body('role').trim().notEmpty().withMessage('Role is required')
    .isLength({ max: 150 }).withMessage('Role must be under 150 characters'),
  body('status').isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  body('appliedDate').isISO8601({ strict: true }).withMessage('Applied date must be a valid date (YYYY-MM-DD)'),
  body('notes').optional({ nullable: true }).isString().isLength({ max: 2000 })
    .withMessage('Notes must be under 2000 characters'),
];

const idRule = [param('id').isInt({ min: 1 }).withMessage('Id must be a positive number')];

const listRules = [
  query('status').optional({ values: 'falsy' }).isIn(STATUSES).withMessage('Unknown status filter'),
  query('search').optional().isString().isLength({ max: 100 }),
];

module.exports = { validate, signupRules, loginRules, applicationRules, idRule, listRules, STATUSES };
