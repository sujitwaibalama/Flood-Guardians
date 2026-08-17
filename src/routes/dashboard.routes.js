const express = require('express');
const dashboardController = require('../controllers/dashboard.controller');
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/role');

const router = express.Router();

router.get('/', authenticate, requireAdmin, dashboardController.getDashboard);

module.exports = router;
