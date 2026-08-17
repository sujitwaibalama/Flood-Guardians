const { validationResult } = require('express-validator');
const { query } = require('../config/db');

async function listCentres(req, res, next) {
  try {
    const isAdmin = req.user && req.user.role === 'admin';
    const { status, district } = req.query;

    let sql = `SELECT * FROM evacuation_centres WHERE 1=1`;
    const params = [];

    if (!isAdmin) {
      sql += ` AND status = 'active'`;
    } else if (status) {
      sql += ` AND status = ?`;
      params.push(status);
    }

    if (district) {
      sql += ` AND district = ?`;
      params.push(district);
    }

    sql += ` ORDER BY district ASC, name ASC`;
    const rows = await query(sql, params);
    return res.json({ success: true, data: rows });
  } catch (err) {
    return next(err);
  }
}

async function getCentre(req, res, next) {
  try {
    const rows = await query('SELECT * FROM evacuation_centres WHERE id = ?', [req.params.id]);
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Evacuation centre not found' });
    }

    const centre = rows[0];
    const isAdmin = req.user && req.user.role === 'admin';
    if (!isAdmin && centre.status !== 'active') {
      return res.status(404).json({ success: false, message: 'Evacuation centre not found' });
    }

    return res.json({ success: true, data: centre });
  } catch (err) {
    return next(err);
  }
}

async function createCentre(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { name, address, district, capacity, contact_number, status } = req.body;
    const result = await query(
      `INSERT INTO evacuation_centres (name, address, district, capacity, contact_number, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        address.trim(),
        district.trim(),
        capacity != null && capacity !== '' ? Number(capacity) : null,
        contact_number || null,
        status === 'inactive' ? 'inactive' : 'active',
      ]
    );

    const rows = await query('SELECT * FROM evacuation_centres WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, data: rows[0], message: 'Centre created' });
  } catch (err) {
    return next(err);
  }
}

async function updateCentre(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const existing = await query('SELECT id FROM evacuation_centres WHERE id = ?', [req.params.id]);
    if (!existing.length) {
      return res.status(404).json({ success: false, message: 'Evacuation centre not found' });
    }

    const { name, address, district, capacity, contact_number, status } = req.body;
    await query(
      `UPDATE evacuation_centres
       SET name = ?, address = ?, district = ?, capacity = ?, contact_number = ?, status = ?
       WHERE id = ?`,
      [
        name.trim(),
        address.trim(),
        district.trim(),
        capacity != null && capacity !== '' ? Number(capacity) : null,
        contact_number || null,
        status === 'inactive' ? 'inactive' : 'active',
        req.params.id,
      ]
    );

    const rows = await query('SELECT * FROM evacuation_centres WHERE id = ?', [req.params.id]);
    return res.json({ success: true, data: rows[0], message: 'Centre updated' });
  } catch (err) {
    return next(err);
  }
}

async function updateCentreStatus(req, res, next) {
  try {
    const { status } = req.body;
    if (!['active', 'inactive'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be active or inactive' });
    }

    const existing = await query('SELECT id FROM evacuation_centres WHERE id = ?', [req.params.id]);
    if (!existing.length) {
      return res.status(404).json({ success: false, message: 'Evacuation centre not found' });
    }

    await query('UPDATE evacuation_centres SET status = ? WHERE id = ?', [status, req.params.id]);
    const rows = await query('SELECT * FROM evacuation_centres WHERE id = ?', [req.params.id]);
    return res.json({ success: true, data: rows[0], message: `Centre marked ${status}` });
  } catch (err) {
    return next(err);
  }
}

async function deleteCentre(req, res, next) {
  try {
    const existing = await query('SELECT id FROM evacuation_centres WHERE id = ?', [req.params.id]);
    if (!existing.length) {
      return res.status(404).json({ success: false, message: 'Evacuation centre not found' });
    }
    await query('DELETE FROM evacuation_centres WHERE id = ?', [req.params.id]);
    return res.json({ success: true, message: 'Centre deleted' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listCentres,
  getCentre,
  createCentre,
  updateCentre,
  updateCentreStatus,
  deleteCentre,
};
