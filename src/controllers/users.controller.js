const { validationResult } = require('express-validator');
const { query } = require('../config/db');

async function getProfile(req, res, next) {
  try {
    const rows = await query(
      'SELECT id, full_name, email, phone, role, notify_status, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    return next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { full_name, phone } = req.body;
    await query('UPDATE users SET full_name = ?, phone = ? WHERE id = ?', [
      full_name.trim(),
      phone || null,
      req.user.id,
    ]);

    const rows = await query(
      'SELECT id, full_name, email, phone, role, notify_status, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    return res.json({ success: true, data: rows[0], message: 'Profile updated' });
  } catch (err) {
    return next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const rows = await query(
      `SELECT id, full_name, email, phone, role, is_active, notify_status,
              sns_subscription_arn, created_at
       FROM users
       ORDER BY created_at DESC`
    );
    return res.json({ success: true, data: rows });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getProfile, updateProfile, listUsers };
