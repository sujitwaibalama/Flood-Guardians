const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');
const { isValidEmail, normalizeEmailAddress } = require('../utils/email');

const router = express.Router();

const emailRules = body('email')
  .customSanitizer((value) => normalizeEmailAddress(value))
  .custom((value) => {
    if (!isValidEmail(value)) {
      throw new Error('Enter a valid email such as you@gmail.com');
    }
    return true;
  });

router.post(
  '/register',
  [
    body('full_name').trim().notEmpty().withMessage('Full name is required').isLength({ max: 120 }),
    emailRules,
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('phone').optional({ nullable: true, checkFalsy: true }).isLength({ max: 30 }),
  ],
  authController.register
);

router.post(
  '/login',
  [
    emailRules,
    body('password').notEmpty().withMessage('Password is required'),
  ],
  authController.login
);

router.post('/google', authController.google);

router.get('/me', authenticate, authController.me);

module.exports = router;
