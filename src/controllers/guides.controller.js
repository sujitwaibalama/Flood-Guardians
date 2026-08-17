const { validationResult } = require('express-validator');
const { query } = require('../config/db');

async function listGuides(req, res, next) {
  try {
    const isAdmin = req.user && req.user.role === 'admin';
    const { category } = req.query;

    let sql = `SELECT id, title, content, category, is_published, created_at, updated_at
               FROM preparedness_guides WHERE 1=1`;
    const params = [];

    if (!isAdmin) {
      sql += ` AND is_published = 1`;
    }

    if (category) {
      sql += ` AND category = ?`;
      params.push(category);
    }

    sql += ` ORDER BY category ASC, title ASC`;
    const rows = await query(sql, params);
    return res.json({ success: true, data: rows });
  } catch (err) {
    return next(err);
  }
}

async function getGuide(req, res, next) {
  try {
    const rows = await query('SELECT * FROM preparedness_guides WHERE id = ?', [req.params.id]);
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Guide not found' });
    }

    const guide = rows[0];
    const isAdmin = req.user && req.user.role === 'admin';
    if (!isAdmin && !guide.is_published) {
      return res.status(404).json({ success: false, message: 'Guide not found' });
    }

    return res.json({ success: true, data: guide });
  } catch (err) {
    return next(err);
  }
}

async function createGuide(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { title, content, category, is_published } = req.body;
    const published =
      is_published === false || is_published === 0 || is_published === '0' ? 0 : 1;

    const result = await query(
      `INSERT INTO preparedness_guides (title, content, category, is_published)
       VALUES (?, ?, ?, ?)`,
      [title.trim(), content.trim(), (category || 'General').trim(), published]
    );

    const rows = await query('SELECT * FROM preparedness_guides WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, data: rows[0], message: 'Guide created' });
  } catch (err) {
    return next(err);
  }
}

async function updateGuide(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const existing = await query('SELECT id FROM preparedness_guides WHERE id = ?', [req.params.id]);
    if (!existing.length) {
      return res.status(404).json({ success: false, message: 'Guide not found' });
    }

    const { title, content, category, is_published } = req.body;
    const published =
      is_published === false || is_published === 0 || is_published === '0' ? 0 : 1;

    await query(
      `UPDATE preparedness_guides
       SET title = ?, content = ?, category = ?, is_published = ?
       WHERE id = ?`,
      [title.trim(), content.trim(), (category || 'General').trim(), published, req.params.id]
    );

    const rows = await query('SELECT * FROM preparedness_guides WHERE id = ?', [req.params.id]);
    return res.json({ success: true, data: rows[0], message: 'Guide updated' });
  } catch (err) {
    return next(err);
  }
}

async function deleteGuide(req, res, next) {
  try {
    const existing = await query('SELECT id FROM preparedness_guides WHERE id = ?', [req.params.id]);
    if (!existing.length) {
      return res.status(404).json({ success: false, message: 'Guide not found' });
    }
    await query('DELETE FROM preparedness_guides WHERE id = ?', [req.params.id]);
    return res.json({ success: true, message: 'Guide deleted' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listGuides,
  getGuide,
  createGuide,
  updateGuide,
  deleteGuide,
};
