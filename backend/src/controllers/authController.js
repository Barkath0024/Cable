const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { query, withTransaction } = require('../config/db');
const { generateCode, toMySqlDateTime, addDays, AppError } = require('../utils/helpers');
const { notifyUser } = require('../services/notificationService');

function signToken(user) {
  return jwt.sign(
    { userId: user.id, role: user.role },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

async function buildUserProfile(userId) {
  const users = await query(
    'SELECT id, full_name, email, mobile, role, is_active, last_login_at, created_at FROM users WHERE id = ? LIMIT 1',
    [userId]
  );
  if (!users.length) return null;
  const user = users[0];
  const profile = {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    mobile: user.mobile,
    role: user.role,
    isActive: Boolean(user.is_active),
    lastLoginAt: user.last_login_at,
  };

  if (user.role === 'customer') {
    const rows = await query(
      `SELECT c.id, c.connection_id, c.stb_number, c.address_line, c.area, c.city, c.pincode, c.connection_status,
              oc.operator_id, co.company_name AS operator_name, co.support_phone AS operator_phone
       FROM customers c
       LEFT JOIN operator_customers oc ON oc.customer_id = c.id AND oc.status = 'active'
       LEFT JOIN cable_operators co ON co.id = oc.operator_id
       WHERE c.user_id = ? LIMIT 1`,
      [user.id]
    );
    if (rows.length) {
      profile.customer = rows[0];
    }
  } else if (user.role === 'operator') {
    const rows = await query(
      `SELECT id, operator_code, company_name, service_area, city, state, pincode, gst_number,
              support_phone, approval_status, can_manage_channels, can_create_packages, can_export_reports, ncf_fee
       FROM cable_operators WHERE user_id = ? LIMIT 1`,
      [user.id]
    );
    if (rows.length) {
      profile.operator = rows[0];
    }
  }

  return profile;
}

async function listPublicOperators(_req, res, next) {
  try {
    const operators = await query(
      `SELECT id, operator_code, company_name, service_area, city, state, pincode, ncf_fee
       FROM cable_operators
       WHERE approval_status = 'approved'
       ORDER BY company_name ASC`
    );
    res.json({ success: true, data: operators });
  } catch (err) {
    next(err);
  }
}

async function register(req, res, next) {
  try {
    const {
      fullName,
      email,
      mobile,
      password,
      role = 'customer',
      operatorId,
      stbNumber,
      addressLine,
      area,
      city,
      pincode,
      companyName,
      serviceArea,
      state = 'Tamil Nadu',
      gstNumber,
      supportPhone,
    } = req.body;

    if (!['customer', 'operator'].includes(role)) {
      throw new AppError('Self-registration is only permitted for customer or operator accounts', 400, 'INVALID_ROLE');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const now = toMySqlDateTime();

    const userId = await withTransaction(async (conn) => {
      const [existing] = await conn.query(
        'SELECT id FROM users WHERE email = ? OR mobile = ? LIMIT 1',
        [email.toLowerCase(), mobile]
      );
      if (existing.length) {
        throw new AppError('An account with this email or mobile number already exists', 409, 'DUPLICATE_USER');
      }

      const [userRes] = await conn.query(
        `INSERT INTO users (full_name, email, mobile, password_hash, role, is_active, created_at)
         VALUES (?, ?, ?, ?, ?, 1, ?)`,
        [fullName.trim(), email.toLowerCase().trim(), mobile.trim(), passwordHash, role, now]
      );
      const newUserId = userRes.insertId;

      if (role === 'customer') {
        const [opRows] = await conn.query(
          "SELECT id, company_name, user_id FROM cable_operators WHERE id = ? AND approval_status = 'approved' LIMIT 1",
          [operatorId]
        );
        if (!opRows.length) {
          throw new AppError('Please select a valid approved cable operator', 400, 'INVALID_OPERATOR');
        }

        const connectionId = generateCode('CONN', 6);
        const finalStb = (stbNumber && stbNumber.trim()) || generateCode('STB', 8);

        const [custRes] = await conn.query(
          `INSERT INTO customers (user_id, connection_id, stb_number, address_line, area, city, pincode, connection_status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
          [
            newUserId,
            connectionId,
            finalStb,
            addressLine || 'Not specified',
            area || 'General',
            city || 'Chennai',
            pincode || '600001',
            now,
          ]
        );

        await conn.query(
          `INSERT INTO operator_customers (operator_id, customer_id, assigned_at, status, created_at)
           VALUES (?, ?, ?, 'active', ?)`,
          [operatorId, custRes.insertId, now, now]
        );

        await notifyUser({
          userId: newUserId,
          title: 'Welcome to CableConnect',
          message: `Your connection ${connectionId} is linked to ${opRows[0].company_name}. Browse channels and activate your plan online.`,
          type: 'system',
          sendEmail: true,
          conn,
        });
      } else {
        const opCode = generateCode('OP', 5);
        await conn.query(
          `INSERT INTO cable_operators (
             user_id, operator_code, company_name, service_area, city, state, pincode, gst_number, support_phone, approval_status, created_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
          [
            newUserId,
            opCode,
            companyName || `${fullName} Cable Network`,
            serviceArea || area || 'Local Zone',
            city || 'Chennai',
            state,
            pincode || '600001',
            gstNumber || null,
            supportPhone || mobile,
            now,
          ]
        );
      }

      return newUserId;
    });

    const profile = await buildUserProfile(userId);
    const token = signToken(profile);

    res.status(201).json({
      success: true,
      message:
        role === 'operator'
          ? 'Operator registration submitted. Awaiting Super Admin approval.'
          : 'Customer account created successfully.',
      data: {
        token,
        user: profile,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { identifier, password } = req.body;
    const lookup = String(identifier || '').trim().toLowerCase();

    const users = await query(
      'SELECT id, password_hash, role, is_active FROM users WHERE LOWER(email) = ? OR mobile = ? LIMIT 1',
      [lookup, String(identifier || '').trim()]
    );

    if (!users.length) {
      throw new AppError('Invalid email/mobile or password', 401, 'INVALID_CREDENTIALS');
    }

    const userRow = users[0];
    if (!userRow.is_active) {
      throw new AppError('Account is deactivated. Please contact administrator.', 403, 'ACCOUNT_INACTIVE');
    }

    const valid = await bcrypt.compare(password, userRow.password_hash);
    if (!valid) {
      throw new AppError('Invalid email/mobile or password', 401, 'INVALID_CREDENTIALS');
    }

    await query('UPDATE users SET last_login_at = ? WHERE id = ?', [toMySqlDateTime(), userRow.id]);

    const profile = await buildUserProfile(userRow.id);
    const token = signToken(profile);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: profile,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function me(req, res, next) {
  try {
    const profile = await buildUserProfile(req.user.id);
    res.json({ success: true, data: profile });
  } catch (err) {
    next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const { identifier } = req.body;
    const lookup = String(identifier || '').trim().toLowerCase();

    const users = await query(
      'SELECT id, email, mobile, full_name FROM users WHERE LOWER(email) = ? OR mobile = ? LIMIT 1',
      [lookup, String(identifier || '').trim()]
    );

    if (!users.length) {
      // Security: generic message, do not leak user existence
      return res.json({
        success: true,
        message: 'If an account matches those details, a password reset code has been dispatched.',
      });
    }

    const user = users[0];
    const rawToken = crypto.randomBytes(3).toString('hex').toUpperCase(); // 6-char reset code
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const now = new Date();
    const expiresAt = toMySqlDateTime(addDays(now, 1));

    await query(
      'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?)',
      [user.id, tokenHash, expiresAt, toMySqlDateTime(now)]
    );

    await notifyUser({
      userId: user.id,
      title: 'Password Reset Verification Code',
      message: `Your CableConnect password reset code is ${rawToken}. It expires in 24 hours.`,
      type: 'system',
      sendEmail: true,
      sendSms: true,
    });

    return res.json({
      success: true,
      message: 'Password reset code generated and dispatched to your registered email & mobile.',
      // Exposed only in non-production for easy local testing
      ...(env.nodeEnv !== 'production' ? { devResetCode: rawToken } : {}),
    });
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { identifier, resetCode, newPassword } = req.body;
    const lookup = String(identifier || '').trim().toLowerCase();

    const users = await query(
      'SELECT id FROM users WHERE LOWER(email) = ? OR mobile = ? LIMIT 1',
      [lookup, String(identifier || '').trim()]
    );
    if (!users.length) {
      throw new AppError('Invalid reset request', 400, 'INVALID_RESET');
    }

    const userId = users[0].id;
    const tokenHash = crypto.createHash('sha256').update(String(resetCode || '').trim().toUpperCase()).digest('hex');

    const tokens = await query(
      `SELECT id, expires_at, used_at FROM password_reset_tokens
       WHERE user_id = ? AND token_hash = ?
       ORDER BY id DESC LIMIT 1`,
      [userId, tokenHash]
    );

    if (!tokens.length || tokens[0].used_at || new Date(tokens[0].expires_at) < new Date()) {
      throw new AppError('Reset code is invalid or expired', 400, 'INVALID_RESET_CODE');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await withTransaction(async (conn) => {
      await conn.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, userId]);
      await conn.query('UPDATE password_reset_tokens SET used_at = ? WHERE id = ?', [toMySqlDateTime(), tokens[0].id]);
    });

    res.json({ success: true, message: 'Password updated successfully. You may now sign in.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listPublicOperators,
  register,
  login,
  me,
  forgotPassword,
  resetPassword,
};
