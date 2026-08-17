const express = require('express');
const { body } = require('express-validator');
const alertsController = require('../controllers/alerts.controller');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/role');

const router = express.Router();

const alertValidators = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
  body('message').trim().notEmpty().withMessage('Message is required'),
  body('level').isIn(['Alert', 'Warning', 'Danger']).withMessage('Level must be Alert, Warning, or Danger'),
  body('affected_area').trim().notEmpty().withMessage('Affected area is required').isLength({ max: 255 }),
];

router.get('/', optionalAuth, alertsController.listAlerts);
router.get('/:id', optionalAuth, alertsController.getAlert);

router.post('/', authenticate, requireAdmin, alertValidators, alertsController.createAlert);
router.put('/:id', authenticate, requireAdmin, alertValidators, alertsController.updateAlert);
router.patch('/:id/publish', authenticate, requireAdmin, alertsController.publishAlert);
router.patch('/:id/deactivate', authenticate, requireAdmin, alertsController.deactivateAlert);
router.delete('/:id', authenticate, requireAdmin, alertsController.deleteAlert);

module.exports = router;
