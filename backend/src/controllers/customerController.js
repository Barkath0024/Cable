const { query } = require('../config/db');
const { AppError } = require('../utils/helpers');

async function getDashboard(req, res, next) {
  try {
    const customerId = req.user.customerId;
    if (!customerId) {
      throw new AppError('Customer profile not found', 404, 'CUSTOMER_NOT_FOUND');
    }

    const custRows = await query(
      `SELECT c.id, c.connection_id, c.stb_number, c.address_line, c.area, c.city, c.pincode, c.connection_status,
              u.full_name, u.email, u.mobile,
              oc.operator_id, co.company_name AS operator_name, co.service_area AS operator_area,
              co.support_phone AS operator_phone, co.ncf_fee
       FROM customers c
       JOIN users u ON u.id = c.user_id
       LEFT JOIN operator_customers oc ON oc.customer_id = c.id AND oc.status = 'active'
       LEFT JOIN cable_operators co ON co.id = oc.operator_id
       WHERE c.id = ? LIMIT 1`,
      [customerId]
    );

    if (!custRows.length) {
      throw new AppError('Customer record missing', 404, 'CUSTOMER_NOT_FOUND');
    }
    const customer = custRows[0];

    // Fetch latest active or pending subscription first, otherwise latest draft
    const subRows = await query(
      `SELECT cs.*, cp.name AS package_name
       FROM customer_subscriptions cs
       LEFT JOIN channel_packages cp ON cp.id = cs.package_id
       WHERE cs.customer_id = ?
       ORDER BY FIELD(cs.status, 'active', 'pending_activation', 'pending_payment', 'draft', 'expired', 'suspended'), cs.id DESC
       LIMIT 1`,
      [customerId]
    );

    let currentSubscription = null;
    if (subRows.length) {
      const sub = subRows[0];
      const channels = await query(
        `SELECT sc.channel_id, sc.source_type, sc.unit_price,
                ch.channel_number, ch.name, ch.quality, ch.language, ch.logo_url, cc.name AS category_name
         FROM subscription_channels sc
         JOIN channels ch ON ch.id = sc.channel_id
         JOIN channel_categories cc ON cc.id = ch.category_id
         WHERE sc.subscription_id = ?
         ORDER BY ch.channel_number ASC`,
        [sub.id]
      );
      currentSubscription = {
        ...sub,
        channels,
      };
    }

    const recentTransactions = await query(
      `SELECT id, transaction_ref, receipt_number, amount, status, payment_method, paid_at, created_at
       FROM payments
       WHERE customer_id = ?
       ORDER BY id DESC
       LIMIT 5`,
      [customerId]
    );

    const activeComplaints = await query(
      `SELECT id, tracking_id, category, subject, priority, status, operator_reply, created_at, updated_at
       FROM complaints
       WHERE customer_id = ? AND status IN ('Submitted', 'Assigned', 'In Progress')
       ORDER BY id DESC
       LIMIT 5`,
      [customerId]
    );

    const unreadNotifs = await query(
      "SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND channel = 'in_app' AND is_read = 0",
      [req.user.id]
    );

    res.json({
      success: true,
      data: {
        customer,
        currentSubscription,
        recentTransactions,
        activeComplaints,
        unreadNotifications: unreadNotifs[0]?.count || 0,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const customerId = req.user.customerId;
    const { fullName, addressLine, area, city, pincode, stbNumber } = req.body;

    if (fullName) {
      await query('UPDATE users SET full_name = ? WHERE id = ?', [fullName.trim(), req.user.id]);
    }
    await query(
      `UPDATE customers
       SET address_line = COALESCE(?, address_line),
           area = COALESCE(?, area),
           city = COALESCE(?, city),
           pincode = COALESCE(?, pincode),
           stb_number = COALESCE(?, stb_number)
       WHERE id = ?`,
      [addressLine || null, area || null, city || null, pincode || null, stbNumber || null, customerId]
    );

    res.json({ success: true, message: 'Customer profile updated successfully' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
  updateProfile,
};
