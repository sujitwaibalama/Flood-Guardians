const express = require('express');
const { body } = require('express-validator');
const usersController = require('../controllers/users.controller');
const notifyController = require('../controllers/notifications.controller');
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/role');

const router = express.Router();

router.get('/me', authenticate, usersController.getProfile);
router.post('/me/notify', authenticate, notifyController.inviteMe);

router.put(
  '/me',
  authenticate,
  [
    body('full_name').trim().notEmpty().withMessage('Full name is required').isLength({ max: 120 }),
    body('phone').optional({ nullable: true, checkFalsy: true }).isLength({ max: 30 }),
  ],
  usersController.updateProfile
);

router.get('/admin/users', authenticate, requireAdmin, usersController.listUsers);

module.exports = router;
