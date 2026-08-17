const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { OAuth2Client } = require('google-auth-library');
const { validationResult } = require('express-validator');
const { query } = require('../config/db');
const env = require('../config/env');
const { signToken } = require('../utils/jwt');
const { normalizeEmailAddress } = require('../utils/email');
const notify = require('../services/notification.service');

function subscribeQuietly(userId) {
  notify.subscribeUser(userId).catch((err) => {
    console.error('[notification] auto-subscribe skipped:', err.message);
  });
}

const googleClient = env.google.clientId ? new OAuth2Client(env.google.clientId) : null;

function publicUser(row) {
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    auth_provider: row.auth_provider || 'local',
    created_at: row.created_at,
  };
}

function tokenFor(user) {
  return signToken({
    id: user.id,
    email: user.email,
    role: user.role,
    full_name: user.full_name,
  });
}

function firstValidationMessage(req) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return null;
  return errors.array()[0].msg || 'Validation failed';
}

async function register(req, res, next) {
  try {
    const message = firstValidationMessage(req);
    if (message) {
      return res.status(400).json({ success: false, message });
    }

    const full_name = String(req.body.full_name || '').trim();
    const email = normalizeEmailAddress(req.body.email);
    const password = req.body.password;
    const phone = req.body.phone || null;

    const existing = await query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const result = await query(
      `INSERT INTO users (full_name, email, password_hash, phone, role, auth_provider)
       VALUES (?, ?, ?, ?, 'public', 'local')`,
      [full_name, email, password_hash, phone]
    );

    const rows = await query(
      `SELECT id, full_name, email, phone, role, auth_provider, created_at
       FROM users WHERE id = ?`,
      [result.insertId]
    );
    const user = publicUser(rows[0]);
    subscribeQuietly(user.id);
    return res.status(201).json({ success: true, data: { token: tokenFor(user), user } });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const message = firstValidationMessage(req);
    if (message) {
      return res.status(400).json({ success: false, message });
    }

    const email = normalizeEmailAddress(req.body.email);
    const { password } = req.body;

    const rows = await query(
      `SELECT id, full_name, email, phone, role, password_hash, is_active,
              auth_provider, created_at
       FROM users WHERE email = ?`,
      [email]
    );
    if (!rows.length) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const row = rows[0];
    if (!row.is_active) {
      return res.status(403).json({ success: false, message: 'Account is deactivated' });
    }

    if (row.auth_provider === 'google' && row.password_hash && row.password_hash.startsWith('!google:')) {
      return res.status(400).json({
        success: false,
        message: 'This account uses Google. Sign in with Google instead.',
      });
    }

    const match = await bcrypt.compare(password, row.password_hash);
    if (!match) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const user = publicUser(row);
    return res.json({ success: true, data: { token: tokenFor(user), user } });
  } catch (err) {
    return next(err);
  }
}

async function google(req, res, next) {
  try {
    if (!googleClient || !env.google.clientId) {
      return res.status(503).json({
        success: false,
        message: 'Google sign-in is not configured on this server',
      });
    }

    const credential = req.body && req.body.credential;
    if (!credential) {
      return res.status(400).json({ success: false, message: 'Google credential is required' });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: env.google.clientId,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      return res.status(401).json({ success: false, message: 'Google account has no email' });
    }
    if (payload.email_verified === false) {
      return res.status(403).json({ success: false, message: 'Google email is not verified' });
    }

    const email = normalizeEmailAddress(payload.email);
    const fullName = String(payload.name || email.split('@')[0]).trim().slice(0, 120);
    const sub = String(payload.sub);

    let rows = await query(
      `SELECT id, full_name, email, phone, role, is_active, auth_provider, google_sub, created_at
       FROM users WHERE email = ? OR google_sub = ? LIMIT 1`,
      [email, sub]
    );

    let created = false;
    if (!rows.length) {
      const placeholder = `!google:${crypto.randomBytes(24).toString('hex')}`;
      const result = await query(
        `INSERT INTO users (full_name, email, password_hash, phone, role, auth_provider, google_sub)
         VALUES (?, ?, ?, NULL, 'public', 'google', ?)`,
        [fullName, email, placeholder, sub]
      );
      rows = await query(
        `SELECT id, full_name, email, phone, role, is_active, auth_provider, google_sub, created_at
         FROM users WHERE id = ?`,
        [result.insertId]
      );
      created = true;
      subscribeQuietly(rows[0].id);
    } else {
      const row = rows[0];
      if (!row.is_active) {
        return res.status(403).json({ success: false, message: 'Account is deactivated' });
      }
      if (!row.google_sub) {
        await query(
          `UPDATE users SET google_sub = ?, auth_provider = CASE
             WHEN auth_provider = 'local' THEN 'local'
             ELSE 'google'
           END
           WHERE id = ?`,
          [sub, row.id]
        );
      }
    }

    const user = publicUser(rows[0]);
    return res.json({ success: true, data: { token: tokenFor(user), user, created } });
  } catch (err) {
    if (err.message && /token/i.test(err.message)) {
      return res.status(401).json({ success: false, message: 'Invalid Google sign-in token' });
    }
    return next(err);
  }
}

async function me(req, res, next) {
  try {
    const rows = await query(
      `SELECT id, full_name, email, phone, role, auth_provider, created_at
       FROM users WHERE id = ?`,
      [req.user.id]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    return res.json({ success: true, data: publicUser(rows[0]) });
  } catch (err) {
    return next(err);
  }
}

module.exports = { register, login, google, me };
