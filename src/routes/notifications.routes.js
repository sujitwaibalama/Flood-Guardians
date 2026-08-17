const express = require('express');
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/role');
const ctrl = require('../controllers/notifications.controller');

const router = express.Router();

router.get('/status', authenticate, requireAdmin, ctrl.status);
router.post('/send', authenticate, requireAdmin, ctrl.sendRules, ctrl.send);
router.post('/invite-all', authenticate, requireAdmin, ctrl.inviteAll);
router.post('/invite/:id', authenticate, requireAdmin, ctrl.invite);

module.exports = router;
