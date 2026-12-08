const { pool, query, withTransaction } = require('../config/db');
const { calculateSubscriptionPricing } = require('../services/pricingService');
const { toMySqlDateTime, AppError } = require('../utils/helpers');

async function previewPricing(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    if (!operatorId) {
      throw new AppError('No operator linked to your customer profile', 400, 'NO_OPERATOR');
    }
    const { packageId = null, channelIds = [] } = req.body;
    const conn = await pool.getConnection();
    try {
      const calc = await calculateSubscriptionPricing(conn, { operatorId, packageId, channelIds });
      res.json({ success: true, data: calc });
    } finally {
      conn.release();
    }
  } catch (err) {
    next(err);
  }
}

async function saveSelection(req, res, next) {
  try {
    const customerId = req.user.customerId;
    const operatorId = req.user.operatorId;
    if (!customerId || !operatorId) {
      throw new AppError('Customer operator mapping is missing', 400, 'NO_OPERATOR');
    }
    const { packageId = null, channelIds = [] } = req.body;

    const result = await withTransaction(async (conn) => {
      const calc = await calculateSubscriptionPricing(conn, { operatorId, packageId, channelIds });
      const now = toMySqlDateTime();

      // Reuse unpaid draft/pending_payment subscription if present, else insert new
      const [existingUnpaid] = await conn.query(
        `SELECT id FROM customer_subscriptions
         WHERE customer_id = ? AND payment_status IN ('unpaid', 'pending', 'failed') AND status IN ('draft', 'pending_payment')
         ORDER BY id DESC LIMIT 1 FOR UPDATE`,
        [customerId]
      );

      let subscriptionId;
      if (existingUnpaid.length) {
        subscriptionId = existingUnpaid[0].id;
        await conn.query(
          `UPDATE customer_subscriptions
           SET operator_id = ?, package_id = ?, channels_subtotal = ?, package_subtotal = ?,
               ncf_fee = ?, tax_percent = ?, tax_amount = ?, total_amount = ?,
               status = 'pending_payment', payment_status = 'unpaid', activation_status = 'not_requested'
           WHERE id = ?`,
          [
            operatorId,
            calc.selectedPackage ? calc.selectedPackage.id : null,
            calc.breakdown.channelsSubtotal,
            calc.breakdown.packageSubtotal,
            calc.breakdown.ncfFee,
            calc.breakdown.taxPercent,
            calc.breakdown.taxAmount,
            calc.breakdown.totalAmount,
            subscriptionId,
          ]
        );
        await conn.query('DELETE FROM subscription_channels WHERE subscription_id = ?', [subscriptionId]);
      } else {
        const [ins] = await conn.query(
          `INSERT INTO customer_subscriptions (
             customer_id, operator_id, package_id, billing_cycle_days,
             channels_subtotal, package_subtotal, ncf_fee, tax_percent, tax_amount, total_amount,
             status, payment_status, activation_status, created_at
           ) VALUES (?, ?, ?, 30, ?, ?, ?, ?, ?, ?, 'pending_payment', 'unpaid', 'not_requested', ?)`,
          [
            customerId,
            operatorId,
            calc.selectedPackage ? calc.selectedPackage.id : null,
            calc.breakdown.channelsSubtotal,
            calc.breakdown.packageSubtotal,
            calc.breakdown.ncfFee,
            calc.breakdown.taxPercent,
            calc.breakdown.taxAmount,
            calc.breakdown.totalAmount,
            now,
          ]
        );
        subscriptionId = ins.insertId;
      }

      for (const ch of calc.resolvedChannels) {
        await conn.query(
          `INSERT INTO subscription_channels (subscription_id, channel_id, source_type, unit_price, created_at)
           VALUES (?, ?, ?, ?, ?)`,
          [subscriptionId, ch.id, ch.source_type, ch.unit_price, now]
        );
      }

      return { subscriptionId, ...calc };
    });

    res.status(201).json({
      success: true,
      message: 'Channel selection saved. Proceed to online payment.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function listMySubscriptions(req, res, next) {
  try {
    const customerId = req.user.customerId;
    const subs = await query(
      `SELECT cs.*, cp.name AS package_name
       FROM customer_subscriptions cs
       LEFT JOIN channel_packages cp ON cp.id = cs.package_id
       WHERE cs.customer_id = ?
       ORDER BY cs.id DESC`,
      [customerId]
    );

    for (const sub of subs) {
      sub.channels = await query(
        `SELECT sc.channel_id, sc.source_type, sc.unit_price,
                c.channel_number, c.name, c.quality, cc.name AS category_name
         FROM subscription_channels sc
         JOIN channels c ON c.id = sc.channel_id
         JOIN channel_categories cc ON cc.id = c.category_id
         WHERE sc.subscription_id = ?
         ORDER BY c.channel_number ASC`,
        [sub.id]
      );
    }

    res.json({ success: true, data: subs });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  previewPricing,
  saveSelection,
  listMySubscriptions,
};
