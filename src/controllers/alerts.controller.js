const { validationResult } = require('express-validator');
const { query } = require('../config/db');
const { publishAlertNotification } = require('../services/notification.service');

async function listAlerts(req, res, next) {
  try {
    const isAdmin = req.user && req.user.role === 'admin';
    const { status, level } = req.query;

    let sql = `
      SELECT a.id, a.title, a.message, a.level, a.affected_area, a.status,
             a.created_by, a.published_at, a.deactivated_at, a.created_at, a.updated_at,
             u.full_name AS created_by_name
      FROM alerts a
      LEFT JOIN users u ON u.id = a.created_by
      WHERE 1=1
    `;
    const params = [];

    if (!isAdmin) {
      sql += ` AND a.status = 'active'`;
    } else if (status) {
      sql += ` AND a.status = ?`;
      params.push(status);
    }

    if (level) {
      sql += ` AND a.level = ?`;
      params.push(level);
    }

    sql += ` ORDER BY COALESCE(a.published_at, a.created_at) DESC`;

    const rows = await query(sql, params);
    return res.json({ success: true, data: rows });
  } catch (err) {
    return next(err);
  }
}

async function getAlert(req, res, next) {
  try {
    const rows = await query(
      `SELECT a.*, u.full_name AS created_by_name
       FROM alerts a
       LEFT JOIN users u ON u.id = a.created_by
       WHERE a.id = ?`,
      [req.params.id]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    const alert = rows[0];
    const isAdmin = req.user && req.user.role === 'admin';
    if (!isAdmin && alert.status !== 'active') {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    return res.json({ success: true, data: alert });
  } catch (err) {
    return next(err);
  }
}

async function createAlert(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { title, message, level, affected_area, publish } = req.body;
    const status = publish === true || publish === 'true' ? 'active' : 'draft';
    const published_at = status === 'active' ? new Date() : null;

    const result = await query(
      `INSERT INTO alerts (title, message, level, affected_area, status, created_by, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        title.trim(),
        message.trim(),
        level,
        affected_area.trim(),
        status,
        req.user.id,
        published_at,
      ]
    );

    const rows = await query('SELECT * FROM alerts WHERE id = ?', [result.insertId]);
    const alert = rows[0];

    if (status === 'active') {
      await publishAlertNotification(alert);
    }

    return res.status(201).json({
      success: true,
      data: alert,
      message: status === 'active' ? 'Alert created and published' : 'Alert saved as draft',
    });
  } catch (err) {
    return next(err);
  }
}

async function updateAlert(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const existing = await query('SELECT * FROM alerts WHERE id = ?', [req.params.id]);
    if (!existing.length) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    const { title, message, level, affected_area } = req.body;
    await query(
      `UPDATE alerts
       SET title = ?, message = ?, level = ?, affected_area = ?
       WHERE id = ?`,
      [title.trim(), message.trim(), level, affected_area.trim(), req.params.id]
    );

    const rows = await query('SELECT * FROM alerts WHERE id = ?', [req.params.id]);
    return res.json({ success: true, data: rows[0], message: 'Alert updated' });
  } catch (err) {
    return next(err);
  }
}

async function publishAlert(req, res, next) {
  try {
    const existing = await query('SELECT * FROM alerts WHERE id = ?', [req.params.id]);
    if (!existing.length) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    await query(
      `UPDATE alerts
       SET status = 'active', published_at = NOW(), deactivated_at = NULL
       WHERE id = ?`,
      [req.params.id]
    );

    const rows = await query('SELECT * FROM alerts WHERE id = ?', [req.params.id]);
    await publishAlertNotification(rows[0]);

    return res.json({ success: true, data: rows[0], message: 'Alert published' });
  } catch (err) {
    return next(err);
  }
}

async function deactivateAlert(req, res, next) {
  try {
    const existing = await query('SELECT * FROM alerts WHERE id = ?', [req.params.id]);
    if (!existing.length) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    await query(
      `UPDATE alerts
       SET status = 'inactive', deactivated_at = NOW()
       WHERE id = ?`,
      [req.params.id]
    );

    const rows = await query('SELECT * FROM alerts WHERE id = ?', [req.params.id]);
    return res.json({ success: true, data: rows[0], message: 'Alert deactivated' });
  } catch (err) {
    return next(err);
  }
}

async function deleteAlert(req, res, next) {
  try {
    const existing = await query('SELECT id FROM alerts WHERE id = ?', [req.params.id]);
    if (!existing.length) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }
    await query('DELETE FROM alerts WHERE id = ?', [req.params.id]);
    return res.json({ success: true, message: 'Alert deleted' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listAlerts,
  getAlert,
  createAlert,
  updateAlert,
  publishAlert,
  deactivateAlert,
  deleteAlert,
};
