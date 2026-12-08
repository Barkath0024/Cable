const bcrypt = require('bcryptjs');
const { query, withTransaction } = require('../config/db');
const { generateCode, toMySqlDateTime, toMySqlDate, addDays, buildCsv, AppError } = require('../utils/helpers');
const { getCasAdapter } = require('../services/casService');
const { notifyUser } = require('../services/notificationService');

async function getDashboard(req, res, next) {
  try {
    const operatorId = req.user.operatorId;

    const [custTotals] = await query(
      `SELECT COUNT(*) AS totalCustomers,
              SUM(CASE WHEN c.connection_status = 'active' THEN 1 ELSE 0 END) AS activeConnections
       FROM operator_customers oc
       JOIN customers c ON c.id = oc.customer_id
       WHERE oc.operator_id = ? AND oc.status = 'active'`,
      [operatorId]
    );

    const [revRow] = await query(
      `SELECT COALESCE(SUM(CASE WHEN MONTH(paid_at) = MONTH(NOW()) AND YEAR(paid_at) = YEAR(NOW()) THEN amount ELSE 0 END), 0) AS monthlyRevenue,
              COALESCE(SUM(amount), 0) AS totalRevenue,
              COUNT(DISTINCT customer_id) AS paidCustomers
       FROM payments
       WHERE operator_id = ? AND status = 'paid'`,
      [operatorId]
    );

    const [pendingPayRow] = await query(
      `SELECT COUNT(DISTINCT cs.customer_id) AS pendingPayments
       FROM customer_subscriptions cs
       WHERE cs.operator_id = ? AND cs.payment_status IN ('unpaid', 'pending', 'failed')`,
      [operatorId]
    );

    const [pendingActRow] = await query(
      `SELECT COUNT(*) AS pendingActivations
       FROM customer_subscriptions
       WHERE operator_id = ? AND payment_status = 'paid' AND activation_status = 'pending_operator_confirmation'`,
      [operatorId]
    );

    const [cmpRow] = await query(
      `SELECT SUM(CASE WHEN status IN ('Submitted', 'Assigned', 'In Progress') THEN 1 ELSE 0 END) AS openComplaints,
              SUM(CASE WHEN status IN ('Resolved', 'Closed') THEN 1 ELSE 0 END) AS resolvedComplaints
       FROM complaints
       WHERE operator_id = ?`,
      [operatorId]
    );

    const revenueSeries = await query(
      `SELECT DATE_FORMAT(paid_at, '%Y-%m') AS monthKey,
              DATE_FORMAT(paid_at, '%b %Y') AS monthLabel,
              SUM(amount) AS revenue,
              COUNT(*) AS transactions
       FROM payments
       WHERE operator_id = ? AND status = 'paid' AND paid_at IS NOT NULL
       GROUP BY DATE_FORMAT(paid_at, '%Y-%m'), DATE_FORMAT(paid_at, '%b %Y')
       ORDER BY monthKey ASC
       LIMIT 6`,
      [operatorId]
    );

    const complaintsByCategory = await query(
      `SELECT category, COUNT(*) AS count
       FROM complaints
       WHERE operator_id = ?
       GROUP BY category
       ORDER BY count DESC`,
      [operatorId]
    );

    const recentPayments = await query(
      `SELECT p.id, p.transaction_ref, p.amount, p.status, p.paid_at, p.payment_method,
              u.full_name AS customer_name, c.connection_id
       FROM payments p
       JOIN customers c ON c.id = p.customer_id
       JOIN users u ON u.id = c.user_id
       WHERE p.operator_id = ?
       ORDER BY p.id DESC LIMIT 6`,
      [operatorId]
    );

    res.json({
      success: true,
      data: {
        stats: {
          totalCustomers: Number(custTotals?.totalCustomers || 0),
          activeConnections: Number(custTotals?.activeConnections || 0),
          monthlyRevenue: Number(revRow?.monthlyRevenue || 0),
          totalRevenue: Number(revRow?.totalRevenue || 0),
          paidCustomers: Number(revRow?.paidCustomers || 0),
          pendingPayments: Number(pendingPayRow?.pendingPayments || 0),
          pendingActivations: Number(pendingActRow?.pendingActivations || 0),
          openComplaints: Number(cmpRow?.openComplaints || 0),
          resolvedComplaints: Number(cmpRow?.resolvedComplaints || 0),
        },
        revenueSeries,
        complaintsByCategory,
        recentPayments,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listCustomers(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    const { search, status } = req.query;
    const params = [operatorId];
    let sql = `
      SELECT c.id, c.connection_id, c.stb_number, c.address_line, c.area, c.city, c.pincode, c.connection_status,
             u.id AS user_id, u.full_name, u.email, u.mobile, u.is_active,
             oc.assigned_at,
             (SELECT cs.status FROM customer_subscriptions cs WHERE cs.customer_id = c.id ORDER BY cs.id DESC LIMIT 1) AS subscription_status,
             (SELECT cs.payment_status FROM customer_subscriptions cs WHERE cs.customer_id = c.id ORDER BY cs.id DESC LIMIT 1) AS payment_status,
             (SELECT cs.activation_status FROM customer_subscriptions cs WHERE cs.customer_id = c.id ORDER BY cs.id DESC LIMIT 1) AS activation_status,
             (SELECT cs.total_amount FROM customer_subscriptions cs WHERE cs.customer_id = c.id ORDER BY cs.id DESC LIMIT 1) AS current_amount,
             (SELECT cs.validity_end FROM customer_subscriptions cs WHERE cs.customer_id = c.id ORDER BY cs.id DESC LIMIT 1) AS validity_end
      FROM operator_customers oc
      JOIN customers c ON c.id = oc.customer_id
      JOIN users u ON u.id = c.user_id
      WHERE oc.operator_id = ? AND oc.status = 'active'
    `;

    if (status && ['active', 'inactive', 'suspended'].includes(status)) {
      sql += ' AND c.connection_status = ?';
      params.push(status);
    }
    if (search && search.trim()) {
      sql += ' AND (u.full_name LIKE ? OR u.mobile LIKE ? OR c.connection_id LIKE ? OR c.stb_number LIKE ? OR c.area LIKE ?)';
      const like = `%${search.trim()}%`;
      params.push(like, like, like, like, like);
    }
    sql += ' ORDER BY c.id DESC';

    const rows = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

async function createCustomer(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    const { fullName, email, mobile, password, stbNumber, addressLine, area, city, pincode } = req.body;
    const passwordHash = await bcrypt.hash(password || 'Customer@123', 10);
    const now = toMySqlDateTime();

    const created = await withTransaction(async (conn) => {
      const [existing] = await conn.query('SELECT id FROM users WHERE email = ? OR mobile = ? LIMIT 1', [
        email.toLowerCase().trim(),
        mobile.trim(),
      ]);
      if (existing.length) {
        throw new AppError('User with this email or mobile already exists', 409, 'DUPLICATE_USER');
      }

      const [userRes] = await conn.query(
        `INSERT INTO users (full_name, email, mobile, password_hash, role, is_active, created_at)
         VALUES (?, ?, ?, ?, 'customer', 1, ?)`,
        [fullName.trim(), email.toLowerCase().trim(), mobile.trim(), passwordHash, now]
      );

      const connectionId = generateCode('CONN', 6);
      const finalStb = (stbNumber && stbNumber.trim()) || generateCode('STB', 8);

      const [custRes] = await conn.query(
        `INSERT INTO customers (user_id, connection_id, stb_number, address_line, area, city, pincode, connection_status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
        [userRes.insertId, connectionId, finalStb, addressLine, area, city, pincode, now]
      );

      await conn.query(
        `INSERT INTO operator_customers (operator_id, customer_id, assigned_at, status, created_at)
         VALUES (?, ?, ?, 'active', ?)`,
        [operatorId, custRes.insertId, now, now]
      );

      return { id: custRes.insertId, connectionId, stbNumber: finalStb };
    });

    res.status(201).json({ success: true, message: 'Customer added successfully', data: created });
  } catch (err) {
    next(err);
  }
}

async function updateCustomer(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    const customerId = parseInt(req.params.id, 10);
    const { fullName, mobile, stbNumber, addressLine, area, city, pincode, connectionStatus } = req.body;

    const link = await query(
      `SELECT c.id, c.user_id FROM operator_customers oc
       JOIN customers c ON c.id = oc.customer_id
       WHERE oc.operator_id = ? AND oc.customer_id = ? AND oc.status = 'active' LIMIT 1`,
      [operatorId, customerId]
    );
    if (!link.length) {
      throw new AppError('Customer not found under this operator', 404, 'CUSTOMER_NOT_FOUND');
    }

    await withTransaction(async (conn) => {
      if (fullName || mobile) {
        await conn.query(
          'UPDATE users SET full_name = COALESCE(?, full_name), mobile = COALESCE(?, mobile) WHERE id = ?',
          [fullName ? fullName.trim() : null, mobile ? mobile.trim() : null, link[0].user_id]
        );
      }
      await conn.query(
        `UPDATE customers
         SET stb_number = COALESCE(?, stb_number),
             address_line = COALESCE(?, address_line),
             area = COALESCE(?, area),
             city = COALESCE(?, city),
             pincode = COALESCE(?, pincode),
             connection_status = COALESCE(?, connection_status)
         WHERE id = ?`,
        [
          stbNumber || null,
          addressLine || null,
          area || null,
          city || null,
          pincode || null,
          connectionStatus || null,
          customerId,
        ]
      );
    });

    res.json({ success: true, message: 'Customer details updated' });
  } catch (err) {
    next(err);
  }
}

async function getCustomerDetail(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    const customerId = parseInt(req.params.id, 10);

    const rows = await query(
      `SELECT c.*, u.full_name, u.email, u.mobile, u.is_active, oc.assigned_at
       FROM operator_customers oc
       JOIN customers c ON c.id = oc.customer_id
       JOIN users u ON u.id = c.user_id
       WHERE oc.operator_id = ? AND oc.customer_id = ? LIMIT 1`,
      [operatorId, customerId]
    );
    if (!rows.length) {
      throw new AppError('Customer not found', 404, 'CUSTOMER_NOT_FOUND');
    }

    const subscriptions = await query(
      `SELECT cs.*, cp.name AS package_name
       FROM customer_subscriptions cs
       LEFT JOIN channel_packages cp ON cp.id = cs.package_id
       WHERE cs.customer_id = ? AND cs.operator_id = ?
       ORDER BY cs.id DESC`,
      [customerId, operatorId]
    );
    for (const sub of subscriptions) {
      sub.channels = await query(
        `SELECT sc.channel_id, sc.source_type, sc.unit_price, ch.channel_number, ch.name, ch.quality, cc.name AS category_name
         FROM subscription_channels sc
         JOIN channels ch ON ch.id = sc.channel_id
         JOIN channel_categories cc ON cc.id = ch.category_id
         WHERE sc.subscription_id = ? ORDER BY ch.channel_number ASC`,
        [sub.id]
      );
    }

    const payments = await query(
      'SELECT * FROM payments WHERE customer_id = ? AND operator_id = ? ORDER BY id DESC',
      [customerId, operatorId]
    );

    const complaints = await query(
      'SELECT * FROM complaints WHERE customer_id = ? AND operator_id = ? ORDER BY id DESC',
      [customerId, operatorId]
    );

    res.json({
      success: true,
      data: {
        customer: rows[0],
        subscriptions,
        payments,
        complaints,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function buildPaymentsQuery(operatorId, { status, search, fromDate, toDate }) {
  const params = [operatorId];
  let sql = `
    SELECT p.id, p.transaction_ref, p.receipt_number, p.amount, p.status, p.payment_method,
           p.razorpay_order_id, p.razorpay_payment_id, p.paid_at, p.created_at,
           u.full_name AS customer_name, u.mobile AS customer_mobile,
           c.connection_id, c.stb_number,
           cs.status AS subscription_status, cs.activation_status
    FROM payments p
    JOIN customers c ON c.id = p.customer_id
    JOIN users u ON u.id = c.user_id
    JOIN customer_subscriptions cs ON cs.id = p.subscription_id
    WHERE p.operator_id = ?
  `;

  if (status && ['created', 'paid', 'failed', 'refunded'].includes(status)) {
    sql += ' AND p.status = ?';
    params.push(status);
  }
  if (fromDate) {
    sql += ' AND DATE(p.created_at) >= ?';
    params.push(fromDate);
  }
  if (toDate) {
    sql += ' AND DATE(p.created_at) <= ?';
    params.push(toDate);
  }
  if (search && search.trim()) {
    sql += ' AND (u.full_name LIKE ? OR c.connection_id LIKE ? OR p.transaction_ref LIKE ? OR p.receipt_number LIKE ?)';
    const like = `%${search.trim()}%`;
    params.push(like, like, like, like);
  }
  sql += ' ORDER BY p.id DESC';
  return query(sql, params);
}

async function listPayments(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    const rows = await buildPaymentsQuery(operatorId, req.query);

    const pendingSubscriptions = await query(
      `SELECT cs.id AS subscription_id, cs.total_amount, cs.status, cs.payment_status, cs.created_at,
              u.full_name AS customer_name, u.mobile AS customer_mobile, c.connection_id, c.stb_number
       FROM customer_subscriptions cs
       JOIN customers c ON c.id = cs.customer_id
       JOIN users u ON u.id = c.user_id
       WHERE cs.operator_id = ? AND cs.payment_status IN ('unpaid', 'pending', 'failed')
       ORDER BY cs.id DESC`,
      [operatorId]
    );

    res.json({
      success: true,
      data: {
        transactions: rows,
        pendingSubscriptions,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function exportPaymentsCsv(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    const rows = await buildPaymentsQuery(operatorId, req.query);
    const csv = buildCsv(
      [
        { key: 'transaction_ref', label: 'Transaction Ref' },
        { key: 'receipt_number', label: 'Receipt Number' },
        { key: 'customer_name', label: 'Customer Name' },
        { key: 'connection_id', label: 'Connection ID' },
        { key: 'customer_mobile', label: 'Mobile' },
        { key: 'amount', label: 'Amount (INR)' },
        { key: 'status', label: 'Payment Status' },
        { key: 'payment_method', label: 'Method' },
        { key: 'activation_status', label: 'STB Activation' },
        { key: 'paid_at', label: 'Paid Date' },
      ],
      rows
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="CableConnect-Payments-Report.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

async function listSubscriptions(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    const { activationStatus } = req.query;
    const params = [operatorId];
    let sql = `
      SELECT cs.*, cp.name AS package_name,
             u.full_name AS customer_name, u.mobile AS customer_mobile,
             c.connection_id, c.stb_number
      FROM customer_subscriptions cs
      JOIN customers c ON c.id = cs.customer_id
      JOIN users u ON u.id = c.user_id
      LEFT JOIN channel_packages cp ON cp.id = cs.package_id
      WHERE cs.operator_id = ?
    `;

    if (activationStatus) {
      sql += ' AND cs.activation_status = ?';
      params.push(activationStatus);
    }
    sql += ' ORDER BY FIELD(cs.activation_status, "pending_operator_confirmation", "cas_queued", "not_requested", "activated", "failed"), cs.id DESC';

    const subs = await query(sql, params);
    for (const sub of subs) {
      sub.channels = await query(
        `SELECT ch.channel_number, ch.name, ch.quality, sc.source_type
         FROM subscription_channels sc
         JOIN channels ch ON ch.id = sc.channel_id
         WHERE sc.subscription_id = ? ORDER BY ch.channel_number ASC`,
        [sub.id]
      );
    }
    res.json({ success: true, data: subs });
  } catch (err) {
    next(err);
  }
}

async function confirmStbActivation(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    const subscriptionId = parseInt(req.params.id, 10);
    const { notes } = req.body;

    const result = await withTransaction(async (conn) => {
      const [rows] = await conn.query(
        `SELECT cs.*, c.stb_number, c.connection_id, c.user_id AS customer_user_id
         FROM customer_subscriptions cs
         JOIN customers c ON c.id = cs.customer_id
         WHERE cs.id = ? AND cs.operator_id = ? LIMIT 1 FOR UPDATE`,
        [subscriptionId, operatorId]
      );

      if (!rows.length) {
        throw new AppError('Subscription not found for this operator', 404, 'SUBSCRIPTION_NOT_FOUND');
      }
      const sub = rows[0];
      if (sub.payment_status !== 'paid') {
        throw new AppError('Cannot activate STB channels before payment is verified', 400, 'PAYMENT_REQUIRED');
      }

      const casAdapter = getCasAdapter();
      const casRes = await casAdapter.confirmActivation({
        subscriptionId: sub.id,
        stbNumber: sub.stb_number,
        operatorUserId: req.user.id,
        notes,
      });

      const now = new Date();
      const validityStart = toMySqlDate(now);
      const validityEnd = toMySqlDate(addDays(now, sub.billing_cycle_days || 30));

      await conn.query(
        `UPDATE customer_subscriptions
         SET status = 'active',
             activation_status = 'activated',
             cas_reference_id = ?,
             activated_by = ?,
             activated_at = ?,
             activation_notes = ?,
             validity_start = ?,
             validity_end = ?
         WHERE id = ?`,
        [
          casRes.casReferenceId,
          req.user.id,
          toMySqlDateTime(now),
          casRes.notes,
          validityStart,
          validityEnd,
          sub.id,
        ]
      );

      await notifyUser({
        userId: sub.customer_user_id,
        title: 'Set-Top Box Channels Activated!',
        message: `Your selected channels are now active on STB ${sub.stb_number} (Connection ${sub.connection_id}). Valid until ${validityEnd}.`,
        type: 'subscription',
        relatedEntityType: 'subscription',
        relatedEntityId: sub.id,
        sendEmail: true,
        sendSms: true,
        conn,
      });

      return {
        subscriptionId: sub.id,
        activationStatus: 'activated',
        casReferenceId: casRes.casReferenceId,
        validityStart,
        validityEnd,
      };
    });

    res.json({
      success: true,
      message: 'Set-Top Box channels confirmed and activated',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
  listCustomers,
  createCustomer,
  updateCustomer,
  getCustomerDetail,
  listPayments,
  exportPaymentsCsv,
  listSubscriptions,
  confirmStbActivation,
};
