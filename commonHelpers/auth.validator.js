import { body, validationResult } from 'express-validator';

export const loginValidator = [
  body('user')
    .trim()
    .notEmpty()
    .withMessage('Username is required'),

  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),

  (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(401).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    next();
  }
];
