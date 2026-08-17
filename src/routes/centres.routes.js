const express = require('express');
const { body } = require('express-validator');
const centresController = require('../controllers/centres.controller');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/role');

const router = express.Router();

const centreValidators = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 200 }),
  body('address').trim().notEmpty().withMessage('Address is required').isLength({ max: 255 }),
  body('district').trim().notEmpty().withMessage('District is required').isLength({ max: 100 }),
  body('capacity').optional({ nullable: true, checkFalsy: true }).isInt({ min: 0 }),
  body('contact_number').optional({ nullable: true, checkFalsy: true }).isLength({ max: 30 }),
  body('status').optional().isIn(['active', 'inactive']),
];

router.get('/', optionalAuth, centresController.listCentres);
router.get('/:id', optionalAuth, centresController.getCentre);

router.post('/', authenticate, requireAdmin, centreValidators, centresController.createCentre);
router.put('/:id', authenticate, requireAdmin, centreValidators, centresController.updateCentre);
router.patch('/:id/status', authenticate, requireAdmin, centresController.updateCentreStatus);
router.delete('/:id', authenticate, requireAdmin, centresController.deleteCentre);

module.exports = router;
