const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimit');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.get('/operators', authController.listPublicOperators);

router.post(
  '/register',
  authLimiter,
  [
    body('fullName').trim().isLength({ min: 2, max: 120 }).withMessage('Full name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('mobile').trim().isLength({ min: 8, max: 20 }).withMessage('Valid mobile number is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').optional().isIn(['customer', 'operator']).withMessage('Invalid role'),
  ],
  validateRequest,
  authController.register
);

router.post(
  '/login',
  authLimiter,
  [
    body('identifier').trim().notEmpty().withMessage('Email or mobile number is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validateRequest,
  authController.login
);

router.get('/me', authenticate, authController.me);

router.post(
  '/forgot-password',
  authLimiter,
  [body('identifier').trim().notEmpty().withMessage('Email or mobile number is required')],
  validateRequest,
  authController.forgotPassword
);

router.post(
  '/reset-password',
  authLimiter,
  [
    body('identifier').trim().notEmpty().withMessage('Email or mobile number is required'),
    body('resetCode').trim().notEmpty().withMessage('Reset code is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  ],
  validateRequest,
  authController.resetPassword
);

module.exports = router;
