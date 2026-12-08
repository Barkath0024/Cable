const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { query } = require('../config/db');
const { AppError } = require('../utils/helpers');

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication token missing', 401, 'UNAUTHORIZED');
    }

    const token = authHeader.slice(7).trim();
    const decoded = jwt.verify(token, env.jwt.secret);

    const users = await query(
      'SELECT id, full_name, email, mobile, role, is_active FROM users WHERE id = ? LIMIT 1',
      [decoded.userId]
    );

    if (!users.length) {
      throw new AppError('User account no longer exists', 401, 'UNAUTHORIZED');
    }

    const user = users[0];
    if (!user.is_active) {
      throw new AppError('Account has been deactivated. Contact support.', 403, 'ACCOUNT_INACTIVE');
    }

    req.user = {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
    };

    if (user.role === 'customer') {
      const custRows = await query(
        `SELECT c.id, c.connection_id, c.stb_number, c.connection_status, oc.operator_id
         FROM customers c
         LEFT JOIN operator_customers oc ON oc.customer_id = c.id AND oc.status = 'active'
         WHERE c.user_id = ? LIMIT 1`,
        [user.id]
      );
      if (custRows.length) {
        req.user.customerId = custRows[0].id;
        req.user.connectionId = custRows[0].connection_id;
        req.user.operatorId = custRows[0].operator_id;
      }
    } else if (user.role === 'operator') {
      const opRows = await query(
        `SELECT id, operator_code, company_name, approval_status, can_manage_channels, can_create_packages, can_export_reports
         FROM cable_operators WHERE user_id = ? LIMIT 1`,
        [user.id]
      );
      if (opRows.length) {
        req.user.operatorId = opRows[0].id;
        req.user.operatorCode = opRows[0].operator_code;
        req.user.companyName = opRows[0].company_name;
        req.user.approvalStatus = opRows[0].approval_status;
        req.user.permissions = {
          canManageChannels: Boolean(opRows[0].can_manage_channels),
          canCreatePackages: Boolean(opRows[0].can_create_packages),
          canExportReports: Boolean(opRows[0].can_export_reports),
        };
      }
    }

    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new AppError('Invalid or expired authentication token', 401, 'TOKEN_INVALID'));
    }
    return next(err);
  }
}

module.exports = { authenticate };
