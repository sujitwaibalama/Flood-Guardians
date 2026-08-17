const express = require('express');
const { body } = require('express-validator');
const guidesController = require('../controllers/guides.controller');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/role');

const router = express.Router();

const guideValidators = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
  body('content').trim().notEmpty().withMessage('Content is required'),
  body('category').optional({ checkFalsy: true }).isLength({ max: 100 }),
];

router.get('/', optionalAuth, guidesController.listGuides);
router.get('/:id', optionalAuth, guidesController.getGuide);

router.post('/', authenticate, requireAdmin, guideValidators, guidesController.createGuide);
router.put('/:id', authenticate, requireAdmin, guideValidators, guidesController.updateGuide);
router.delete('/:id', authenticate, requireAdmin, guidesController.deleteGuide);

module.exports = router;
