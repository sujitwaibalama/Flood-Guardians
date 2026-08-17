const { query } = require('../config/db');

async function getDashboard(req, res, next) {
  try {
    const [totalAlerts] = await query('SELECT COUNT(*) AS count FROM alerts');
    const [activeWarnings] = await query(
      `SELECT COUNT(*) AS count FROM alerts WHERE status = 'active'`
    );
    const [totalUsers] = await query(
      `SELECT COUNT(*) AS count FROM users WHERE role = 'public'`
    );
    const [centresCount] = await query(
      `SELECT COUNT(*) AS count FROM evacuation_centres WHERE status = 'active'`
    );
    const [guidesCount] = await query(
      `SELECT COUNT(*) AS count FROM preparedness_guides WHERE is_published = 1`
    );
    const [dangerActive] = await query(
      `SELECT COUNT(*) AS count FROM alerts WHERE status = 'active' AND level = 'Danger'`
    );

    const recentAlerts = await query(
      `SELECT id, title, level, status, affected_area, published_at, created_at
       FROM alerts
       ORDER BY created_at DESC
       LIMIT 5`
    );

    return res.json({
      success: true,
      data: {
        totalAlerts: totalAlerts.count,
        activeWarnings: activeWarnings.count,
        totalUsers: totalUsers.count,
        centresCount: centresCount.count,
        guidesCount: guidesCount.count,
        dangerActive: dangerActive.count,
        recentAlerts,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getDashboard };
