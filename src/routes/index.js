const express = require('express');
const authRoutes = require('./auth.routes');
const usersRoutes = require('./users.routes');
const alertsRoutes = require('./alerts.routes');
const dashboardRoutes = require('./dashboard.routes');
const centresRoutes = require('./centres.routes');
const guidesRoutes = require('./guides.routes');
const notificationsRoutes = require('./notifications.routes');
const { query } = require('../config/db');

const env = require('../config/env');

const router = express.Router();

router.get('/config', (req, res) => {
  return res.json({
    success: true,
    data: {
      googleClientId: env.google.clientId || null,
      snsEnabled: Boolean(env.aws.snsTopicArn),
      notifyEnabled: Boolean(env.aws.sqsQueueUrl || env.aws.notifyLambdaUrl || env.aws.snsTopicArn),
    },
  });
});

router.get('/health', async (req, res) => {
  try {
    await query('SELECT 1');
    return res.json({
      success: true,
      db: 'up',
      service: 'flood-guardians',
      sns: env.aws.snsTopicArn ? 'ready' : 'off',
      sqs: env.aws.sqsQueueUrl ? 'ready' : 'off',
      s3: env.aws.s3Bucket ? 'ready' : 'off',
      lambda: env.aws.notifyLambdaUrl ? 'ready' : 'off',
    });
  } catch {
    return res.status(503).json({ success: false, db: 'down', service: 'flood-guardians' });
  }
});

router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/alerts', alertsRoutes);
router.use('/admin/dashboard', dashboardRoutes);
router.use('/centres', centresRoutes);
router.use('/guides', guidesRoutes);
router.use('/admin/notifications', notificationsRoutes);

// Admin users list is mounted under users routes as /users/admin/users
// Also expose cleaner path:
const usersController = require('../controllers/users.controller');
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/role');
router.get('/admin/users', authenticate, requireAdmin, usersController.listUsers);

module.exports = router;
