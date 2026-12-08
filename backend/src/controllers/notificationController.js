const { query } = require('../config/db');

async function listNotifications(req, res, next) {
  try {
    const rows = await query(
      `SELECT id, title, message, type, channel, is_read, related_entity_type, related_entity_id, created_at
       FROM notifications
       WHERE user_id = ? AND channel = 'in_app'
       ORDER BY id DESC
       LIMIT 40`,
      [req.user.id]
    );
    const unreadCount = rows.filter((r) => !r.is_read).length;
    res.json({ success: true, data: { notifications: rows, unreadCount } });
  } catch (err) {
    next(err);
  }
}

async function markRead(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    await query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [id, req.user.id]);
    res.json({ success: true, message: 'Notification marked as read' });
  } catch (err) {
    next(err);
  }
}

async function markAllRead(req, res, next) {
  try {
    await query('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0', [req.user.id]);
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listNotifications,
  markRead,
  markAllRead,
};
