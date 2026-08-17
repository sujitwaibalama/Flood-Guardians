const { query } = require('./db');

async function columnExists(table, column) {
  const rows = await query(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  return rows.length > 0;
}

async function migrate() {
  if (!(await columnExists('users', 'auth_provider'))) {
    await query(
      `ALTER TABLE users
       ADD COLUMN auth_provider VARCHAR(20) NOT NULL DEFAULT 'local'`
    );
    console.log('Migrated: users.auth_provider');
  }

  if (!(await columnExists('users', 'google_sub'))) {
    await query(
      `ALTER TABLE users
       ADD COLUMN google_sub VARCHAR(64) NULL,
       ADD UNIQUE KEY uq_users_google_sub (google_sub)`
    );
    console.log('Migrated: users.google_sub');
  }

  if (!(await columnExists('users', 'notify_status'))) {
    await query(
      `ALTER TABLE users
       ADD COLUMN notify_status VARCHAR(20) NOT NULL DEFAULT 'none'`
    );
    console.log('Migrated: users.notify_status');
  }

  if (!(await columnExists('users', 'sns_subscription_arn'))) {
    await query(
      `ALTER TABLE users
       ADD COLUMN sns_subscription_arn VARCHAR(255) NULL`
    );
    console.log('Migrated: users.sns_subscription_arn');
  }
}

module.exports = { migrate };
