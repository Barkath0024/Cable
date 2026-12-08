const { query } = require('../config/db');
const { AppError } = require('../utils/helpers');
const { notifyUser } = require('../services/notificationService');

async function getDashboard(_req, res, next) {
  try {
    const [opStats] = await query(
      `SELECT COUNT(*) AS totalOperators,
              SUM(CASE WHEN approval_status = 'approved' THEN 1 ELSE 0 END) AS approvedOperators,
              SUM(CASE WHEN approval_status = 'pending' THEN 1 ELSE 0 END) AS pendingOperators
       FROM cable_operators`
    );

    const [custStats] = await query(
      `SELECT COUNT(*) AS totalCustomers,
              SUM(CASE WHEN connection_status = 'active' THEN 1 ELSE 0 END) AS activeCustomers
       FROM customers`
    );

    const [payStats] = await query(
      `SELECT COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) AS totalRevenue,
              SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paidTransactions
       FROM payments`
    );

    const [cmpStats] = await query(
      `SELECT COUNT(*) AS totalComplaints,
              SUM(CASE WHEN status IN ('Submitted', 'Assigned', 'In Progress') THEN 1 ELSE 0 END) AS openComplaints
       FROM complaints`
    );

    const revenueSeries = await query(
      `SELECT DATE_FORMAT(paid_at, '%Y-%m') AS monthKey,
              DATE_FORMAT(paid_at, '%b %Y') AS monthLabel,
              SUM(amount) AS revenue,
              COUNT(*) AS transactions
       FROM payments
       WHERE status = 'paid' AND paid_at IS NOT NULL
       GROUP BY DATE_FORMAT(paid_at, '%Y-%m'), DATE_FORMAT(paid_at, '%b %Y')
       ORDER BY monthKey ASC LIMIT 6`
    );

    const operatorRevenue = await query(
      `SELECT co.id, co.company_name, co.city,
              COUNT(DISTINCT oc.customer_id) AS customerCount,
              COALESCE(SUM(CASE WHEN p.status = 'paid' THEN p.amount ELSE 0 END), 0) AS revenue
       FROM cable_operators co
       LEFT JOIN operator_customers oc ON oc.operator_id = co.id AND oc.status = 'active'
       LEFT JOIN payments p ON p.operator_id = co.id
       GROUP BY co.id, co.company_name, co.city
       ORDER BY revenue DESC`
    );

    res.json({
      success: true,
      data: {
        stats: {
          totalOperators: Number(opStats?.totalOperators || 0),
          approvedOperators: Number(opStats?.approvedOperators || 0),
          pendingOperators: Number(opStats?.pendingOperators || 0),
          totalCustomers: Number(custStats?.totalCustomers || 0),
          activeCustomers: Number(custStats?.activeCustomers || 0),
          totalRevenue: Number(payStats?.totalRevenue || 0),
          paidTransactions: Number(payStats?.paidTransactions || 0),
          totalComplaints: Number(cmpStats?.totalComplaints || 0),
          openComplaints: Number(cmpStats?.openComplaints || 0),
        },
        revenueSeries,
        operatorRevenue,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listOperators(req, res, next) {
  try {
    const { status, search } = req.query;
    const params = [];
    let sql = `
      SELECT co.*, u.full_name, u.email, u.mobile, u.is_active,
             (SELECT COUNT(*) FROM operator_customers oc WHERE oc.operator_id = co.id AND oc.status = 'active') AS customer_count,
             (SELECT COALESCE(SUM(p.amount), 0) FROM payments p WHERE p.operator_id = co.id AND p.status = 'paid') AS total_revenue
      FROM cable_operators co
      JOIN users u ON u.id = co.user_id
      WHERE 1=1
    `;
    if (status && ['pending', 'approved', 'rejected', 'suspended'].includes(status)) {
      sql += ' AND co.approval_status = ?';
      params.push(status);
    }
    if (search && search.trim()) {
      sql += ' AND (co.company_name LIKE ? OR co.operator_code LIKE ? OR co.city LIKE ? OR u.full_name LIKE ?)';
      const like = `%${search.trim()}%`;
      params.push(like, like, like, like);
    }
    sql += ' ORDER BY FIELD(co.approval_status, "pending", "approved", "suspended", "rejected"), co.id DESC';
    const rows = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

async function updateOperator(req, res, next) {
  try {
    const operatorId = parseInt(req.params.id, 10);
    const { approvalStatus, canManageChannels, canCreatePackages, canExportReports, ncfFee } = req.body;

    const existing = await query('SELECT id, user_id, company_name, approval_status FROM cable_operators WHERE id = ? LIMIT 1', [
      operatorId,
    ]);
    if (!existing.length) {
      throw new AppError('Cable operator not found', 404, 'OPERATOR_NOT_FOUND');
    }

    if (approvalStatus && !['pending', 'approved', 'rejected', 'suspended'].includes(approvalStatus)) {
      throw new AppError('Invalid approval status', 400, 'INVALID_STATUS');
    }

    await query(
      `UPDATE cable_operators
       SET approval_status = COALESCE(?, approval_status),
           can_manage_channels = COALESCE(?, can_manage_channels),
           can_create_packages = COALESCE(?, can_create_packages),
           can_export_reports = COALESCE(?, can_export_reports),
           ncf_fee = COALESCE(?, ncf_fee)
       WHERE id = ?`,
      [
        approvalStatus || null,
        canManageChannels !== undefined ? (canManageChannels ? 1 : 0) : null,
        canCreatePackages !== undefined ? (canCreatePackages ? 1 : 0) : null,
        canExportReports !== undefined ? (canExportReports ? 1 : 0) : null,
        ncfFee !== undefined ? parseFloat(ncfFee) : null,
        operatorId,
      ]
    );

    if (approvalStatus && approvalStatus !== existing[0].approval_status) {
      await notifyUser({
        userId: existing[0].user_id,
        title: `Operator Account ${approvalStatus.toUpperCase()}`,
        message: `Your operator profile for ${existing[0].company_name} has been updated to '${approvalStatus}' by Super Admin.`,
        type: 'system',
        sendEmail: true,
      });
    }

    res.json({ success: true, message: 'Operator updated successfully' });
  } catch (err) {
    next(err);
  }
}

async function listCustomers(req, res, next) {
  try {
    const { search } = req.query;
    const params = [];
    let sql = `
      SELECT c.*, u.id AS user_id, u.full_name, u.email, u.mobile, u.is_active,
             co.company_name AS operator_name, co.id AS operator_id
      FROM customers c
      JOIN users u ON u.id = c.user_id
      LEFT JOIN operator_customers oc ON oc.customer_id = c.id AND oc.status = 'active'
      LEFT JOIN cable_operators co ON co.id = oc.operator_id
      WHERE 1=1
    `;
    if (search && search.trim()) {
      sql += ' AND (u.full_name LIKE ? OR u.email LIKE ? OR c.connection_id LIKE ? OR co.company_name LIKE ?)';
      const like = `%${search.trim()}%`;
      params.push(like, like, like, like);
    }
    sql += ' ORDER BY c.id DESC';
    const rows = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

async function toggleUserActive(req, res, next) {
  try {
    const targetUserId = parseInt(req.params.userId, 10);
    if (targetUserId === req.user.id) {
      throw new AppError('You cannot deactivate your own Super Admin account', 400, 'SELF_DEACTIVATE');
    }
    const rows = await query('SELECT id, is_active FROM users WHERE id = ? LIMIT 1', [targetUserId]);
    if (!rows.length) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }
    const nextState = rows[0].is_active ? 0 : 1;
    await query('UPDATE users SET is_active = ? WHERE id = ?', [nextState, targetUserId]);
    res.json({
      success: true,
      message: `Account ${nextState ? 'activated' : 'suspended'}`,
      data: { isActive: Boolean(nextState) },
    });
  } catch (err) {
    next(err);
  }
}

async function listTransactions(req, res, next) {
  try {
    const { status, search } = req.query;
    const params = [];
    let sql = `
      SELECT p.*, u.full_name AS customer_name, c.connection_id, co.company_name AS operator_name
      FROM payments p
      JOIN customers c ON c.id = p.customer_id
      JOIN users u ON u.id = c.user_id
      JOIN cable_operators co ON co.id = p.operator_id
      WHERE 1=1
    `;
    if (status) {
      sql += ' AND p.status = ?';
      params.push(status);
    }
    if (search && search.trim()) {
      sql += ' AND (p.transaction_ref LIKE ? OR u.full_name LIKE ? OR co.company_name LIKE ? OR c.connection_id LIKE ?)';
      const like = `%${search.trim()}%`;
      params.push(like, like, like, like);
    }
    sql += ' ORDER BY p.id DESC LIMIT 200';
    const rows = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

async function listComplaints(req, res, next) {
  try {
    const { status, search } = req.query;
    const params = [];
    let sql = `
      SELECT cmp.*, u.full_name AS customer_name, c.connection_id, co.company_name AS operator_name
      FROM complaints cmp
      JOIN customers c ON c.id = cmp.customer_id
      JOIN users u ON u.id = c.user_id
      JOIN cable_operators co ON co.id = cmp.operator_id
      WHERE 1=1
    `;
    if (status) {
      sql += ' AND cmp.status = ?';
      params.push(status);
    }
    if (search && search.trim()) {
      sql += ' AND (cmp.tracking_id LIKE ? OR u.full_name LIKE ? OR co.company_name LIKE ?)';
      const like = `%${search.trim()}%`;
      params.push(like, like, like);
    }
    sql += ' ORDER BY cmp.id DESC LIMIT 200';
    const rows = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

async function getSettings(_req, res, next) {
  try {
    const rows = await query('SELECT setting_key, setting_value, description, updated_at FROM platform_settings ORDER BY id ASC');
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

async function updateSettings(req, res, next) {
  try {
    const { settings } = req.body; // Array of { setting_key, setting_value }
    if (!Array.isArray(settings)) {
      throw new AppError('settings array is required', 400, 'INVALID_PAYLOAD');
    }
    for (const item of settings) {
      await query('UPDATE platform_settings SET setting_value = ? WHERE setting_key = ?', [
        String(item.setting_value),
        item.setting_key,
      ]);
    }
    const rows = await query('SELECT setting_key, setting_value, description, updated_at FROM platform_settings ORDER BY id ASC');
    res.json({ success: true, message: 'Platform settings updated', data: rows });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
  listOperators,
  updateOperator,
  listCustomers,
  toggleUserActive,
  listTransactions,
  listComplaints,
  getSettings,
  updateSettings,
};
