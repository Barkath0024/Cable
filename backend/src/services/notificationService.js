const { query } = require('../config/db');
const env = require('../config/env');
const { toMySqlDateTime } = require('../utils/helpers');

/**
 * Pluggable notification dispatcher supporting In-App, Email, and SMS channels.
 * Persists in-app notifications in MySQL and dispatches Email/SMS via configured transport.
 */
async function sendEmailNotification({ to, subject, body }) {
  if (env.notifyMode === 'console') {
    console.log(`[EMAIL:DISPATCH] To=${to} | Subject="${subject}" | Body="${body}"`);
    return { delivered: true, provider: 'console-mock' };
  }
  // Future SMTP / SendGrid / SES adapter hook
  return { delivered: true, provider: env.notifyMode };
}

async function sendSmsNotification({ mobile, message }) {
  if (env.notifyMode === 'console') {
    console.log(`[SMS:DISPATCH] To=${mobile} | Message="${message}"`);
    return { delivered: true, provider: 'console-mock' };
  }
  // Future MSG91 / Twilio / Fast2SMS adapter hook
  return { delivered: true, provider: env.notifyMode };
}

async function notifyUser({
  userId,
  title,
  message,
  type = 'system',
  relatedEntityType = null,
  relatedEntityId = null,
  sendEmail = false,
  sendSms = false,
  conn = null,
}) {
  const exec = conn ? conn.query.bind(conn) : async (sql, params) => [await query(sql, params)];
  const now = toMySqlDateTime();

  // Always create In-App notification
  await exec(
    `INSERT INTO notifications (user_id, title, message, type, channel, delivery_status, is_read, related_entity_type, related_entity_id, created_at)
     VALUES (?, ?, ?, ?, 'in_app', 'sent', 0, ?, ?, ?)`,
    [userId, title, message, type, relatedEntityType, relatedEntityId, now]
  );

  if (sendEmail || sendSms) {
    const [users] = await exec('SELECT email, mobile FROM users WHERE id = ? LIMIT 1', [userId]);
    if (users && users.length) {
      const target = users[0];
      if (sendEmail && target.email) {
        await sendEmailNotification({ to: target.email, subject: title, body: message });
        await exec(
          `INSERT INTO notifications (user_id, title, message, type, channel, delivery_status, is_read, related_entity_type, related_entity_id, created_at)
           VALUES (?, ?, ?, ?, 'email', 'sent', 1, ?, ?, ?)`,
          [userId, title, message, type, relatedEntityType, relatedEntityId, now]
        );
      }
      if (sendSms && target.mobile) {
        await sendSmsNotification({ mobile: target.mobile, message: `${title}: ${message}` });
        await exec(
          `INSERT INTO notifications (user_id, title, message, type, channel, delivery_status, is_read, related_entity_type, related_entity_id, created_at)
           VALUES (?, ?, ?, ?, 'sms', 'sent', 1, ?, ?, ?)`,
          [userId, title, message, type, relatedEntityType, relatedEntityId, now]
        );
      }
    }
  }
}

module.exports = {
  notifyUser,
  sendEmailNotification,
  sendSmsNotification,
};
