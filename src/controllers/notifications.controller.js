const { body, validationResult } = require('express-validator');
const { query } = require('../config/db');
const notify = require('../services/notification.service');

async function status(req, res, next) {
  try {
    const live = await notify.refreshSubscriptionStatuses();
    const [counts] = await query(
      `SELECT
         SUM(notify_status = 'subscribed') AS subscribed,
         SUM(notify_status = 'pending') AS pending,
         SUM(notify_status = 'failed') AS failed,
         SUM(notify_status = 'none' OR notify_status IS NULL) AS none,
         COUNT(*) AS total
       FROM users
       WHERE role = 'public'`
    );
    return res.json({
      success: true,
      data: {
        sns: notify.publicStatus(),
        counts: {
          subscribed: Number(counts.subscribed || 0),
          pending: Number(counts.pending || 0),
          failed: Number(counts.failed || 0),
          none: Number(counts.none || 0),
          total: Number(counts.total || 0),
        },
        live,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function send(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg });
    }

    if (!notify.canSend()) {
      return res.status(503).json({
        success: false,
        message: 'Email notices are not connected yet. Set SQS_QUEUE_URL or SNS_TOPIC_ARN on Elastic Beanstalk.',
      });
    }

    const result = await notify.sendBroadcast({
      subject: req.body.subject.trim(),
      message: req.body.message.trim(),
    });

    if (!result.sent) {
      return res.status(502).json({
        success: false,
        message: result.reason || 'Amazon SNS did not accept the message',
      });
    }

    return res.json({
      success: true,
      data: result,
      message: result.queued
        ? 'Notice queued. Lambda will email confirmed addresses and store a copy in S3.'
        : 'Notice sent to everyone who confirmed email',
    });
  } catch (err) {
    return next(err);
  }
}

async function invite(req, res, next) {
  try {
    const result = await notify.subscribeUser(req.params.id);
    return res.json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

async function inviteAll(req, res, next) {
  try {
    if (!notify.isConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'Email notices are not connected yet. Set SNS_TOPIC_ARN on the server.',
      });
    }

    const rows = await query(
      `SELECT id FROM users
       WHERE role = 'public' AND notify_status IN ('none', 'failed')`
    );
    const results = [];
    for (const row of rows) {
      results.push(await notify.subscribeUser(row.id));
    }
    return res.json({
      success: true,
      data: { invited: results.length, results },
      message: results.length
        ? `Asked ${results.length} people to confirm email. They must click the Amazon link.`
        : 'Everyone already has an invite or a confirmed notice.',
    });
  } catch (err) {
    return next(err);
  }
}

async function inviteMe(req, res, next) {
  try {
    const result = await notify.subscribeUser(req.user.id);
    return res.json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

const sendRules = [
  body('subject').trim().notEmpty().withMessage('Subject is required').isLength({ max: 100 }),
  body('message').trim().notEmpty().withMessage('Message is required').isLength({ max: 4000 }),
];

module.exports = { status, send, invite, inviteAll, inviteMe, sendRules };
