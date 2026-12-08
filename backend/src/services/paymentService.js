const crypto = require('crypto');
const Razorpay = require('razorpay');
const env = require('../config/env');
const { withTransaction } = require('../config/db');
const { generateCode, toMySqlDateTime, AppError } = require('../utils/helpers');
const { getCasAdapter } = require('./casService');
const { notifyUser } = require('./notificationService');

function getRazorpayClient() {
  if (!env.razorpay.isLiveTestConfigured) return null;
  return new Razorpay({
    key_id: env.razorpay.keyId,
    key_secret: env.razorpay.keySecret,
  });
}

function computeRazorpaySignature(orderId, paymentId) {
  return crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
}

function verifySignatureSafe(orderId, paymentId, providedSignature) {
  if (!orderId || !paymentId || !providedSignature) return false;
  const expected = computeRazorpaySignature(orderId, paymentId);
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(String(providedSignature), 'utf8');
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

async function createPaymentOrder({ customerId, subscriptionId }) {
  return withTransaction(async (conn) => {
    const [subRows] = await conn.query(
      `SELECT cs.*, c.connection_id, c.stb_number, u.full_name, u.email, u.mobile
       FROM customer_subscriptions cs
       JOIN customers c ON c.id = cs.customer_id
       JOIN users u ON u.id = c.user_id
       WHERE cs.id = ? AND cs.customer_id = ?
       LIMIT 1 FOR UPDATE`,
      [subscriptionId, customerId]
    );

    if (!subRows.length) {
      throw new AppError('Subscription not found for this customer', 404, 'SUBSCRIPTION_NOT_FOUND');
    }
    const sub = subRows[0];

    if (sub.payment_status === 'paid') {
      throw new AppError('This subscription has already been paid. Duplicate payment blocked.', 409, 'ALREADY_PAID');
    }

    const amountPaise = Math.round(Number(sub.total_amount) * 100);
    if (amountPaise <= 0) {
      throw new AppError('Invalid subscription amount for payment', 400, 'INVALID_AMOUNT');
    }

    const txRef = generateCode('TXN', 8);
    const now = toMySqlDateTime();
    let orderId;
    let gatewayMode = 'sandbox_simulator';

    const rzp = getRazorpayClient();
    if (rzp) {
      const order = await rzp.orders.create({
        amount: amountPaise,
        currency: 'INR',
        receipt: txRef,
        notes: {
          subscription_id: String(sub.id),
          connection_id: sub.connection_id,
          operator_id: String(sub.operator_id),
        },
      });
      orderId = order.id;
      gatewayMode = 'razorpay_live_test';
    } else {
      orderId = `order_test_${crypto.randomBytes(8).toString('hex')}`;
    }

    // Build snapshot of channels & package at time of order
    const [subChannels] = await conn.query(
      `SELECT sc.channel_id, sc.source_type, sc.unit_price, ch.channel_number, ch.name, ch.quality, cc.name AS category_name
       FROM subscription_channels sc
       JOIN channels ch ON ch.id = sc.channel_id
       JOIN channel_categories cc ON cc.id = ch.category_id
       WHERE sc.subscription_id = ?`,
      [sub.id]
    );

    let packageName = null;
    if (sub.package_id) {
      const [pkgRows] = await conn.query('SELECT name FROM channel_packages WHERE id = ? LIMIT 1', [sub.package_id]);
      if (pkgRows.length) packageName = pkgRows[0].name;
    }

    const snapshot = {
      packageName,
      packageSubtotal: Number(sub.package_subtotal),
      channelsSubtotal: Number(sub.channels_subtotal),
      ncfFee: Number(sub.ncf_fee),
      taxPercent: Number(sub.tax_percent),
      taxAmount: Number(sub.tax_amount),
      totalAmount: Number(sub.total_amount),
      channels: subChannels,
    };

    const [insertRes] = await conn.query(
      `INSERT INTO payments (
         transaction_ref, subscription_id, customer_id, operator_id,
         razorpay_order_id, amount, currency, status, gateway_mode, snapshot_json, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, 'INR', 'created', ?, ?, ?)`,
      [
        txRef,
        sub.id,
        customerId,
        sub.operator_id,
        orderId,
        sub.total_amount,
        gatewayMode,
        JSON.stringify(snapshot),
        now,
      ]
    );

    await conn.query(
      "UPDATE customer_subscriptions SET payment_status = 'pending', status = 'pending_payment' WHERE id = ?",
      [sub.id]
    );

    return {
      paymentId: insertRes.insertId,
      transactionRef: txRef,
      orderId,
      amount: Number(sub.total_amount),
      amountPaise,
      currency: 'INR',
      gatewayMode,
      razorpayKeyId: env.razorpay.isLiveTestConfigured ? env.razorpay.keyId : 'rzp_test_sandbox',
      customerPrefill: {
        name: sub.full_name,
        email: sub.email,
        contact: sub.mobile,
      },
      subscriptionId: sub.id,
    };
  });
}

async function verifyAndCompletePayment({
  customerId,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
  paymentMethod = 'UPI / Card',
}) {
  if (!verifySignatureSafe(razorpayOrderId, razorpayPaymentId, razorpaySignature)) {
    throw new AppError('Payment signature verification failed. Transaction rejected.', 400, 'INVALID_SIGNATURE');
  }

  return withTransaction(async (conn) => {
    const [payRows] = await conn.query(
      `SELECT p.*, cs.customer_id AS sub_customer_id, cs.operator_id AS sub_operator_id,
              c.connection_id, c.stb_number, c.user_id AS customer_user_id,
              co.user_id AS operator_user_id, co.company_name
       FROM payments p
       JOIN customer_subscriptions cs ON cs.id = p.subscription_id
       JOIN customers c ON c.id = p.customer_id
       JOIN cable_operators co ON co.id = p.operator_id
       WHERE p.razorpay_order_id = ? AND p.customer_id = ?
       LIMIT 1 FOR UPDATE`,
      [razorpayOrderId, customerId]
    );

    if (!payRows.length) {
      throw new AppError('Payment order not found for this customer', 404, 'PAYMENT_NOT_FOUND');
    }

    const payment = payRows[0];

    // Idempotency / duplicate processing prevention
    if (payment.status === 'paid') {
      throw new AppError('Payment has already been verified and recorded', 409, 'DUPLICATE_PAYMENT');
    }

    // Also guard against duplicate razorpay_payment_id
    const [dupRows] = await conn.query(
      'SELECT id FROM payments WHERE razorpay_payment_id = ? LIMIT 1',
      [razorpayPaymentId]
    );
    if (dupRows.length) {
      throw new AppError('Duplicate gateway payment ID detected', 409, 'DUPLICATE_PAYMENT_ID');
    }

    const now = toMySqlDateTime();
    const receiptNumber = generateCode('RCPT', 7);

    await conn.query(
      `UPDATE payments
       SET razorpay_payment_id = ?, razorpay_signature = ?, payment_method = ?,
           status = 'paid', receipt_number = ?, paid_at = ?
       WHERE id = ?`,
      [razorpayPaymentId, razorpaySignature, paymentMethod, receiptNumber, now, payment.id]
    );

    // Fetch channels for CAS activation queue
    const [subChannels] = await conn.query(
      'SELECT channel_id FROM subscription_channels WHERE subscription_id = ?',
      [payment.subscription_id]
    );

    const casAdapter = getCasAdapter();
    const casResult = await casAdapter.queueActivation({
      subscriptionId: payment.subscription_id,
      stbNumber: payment.stb_number,
      connectionId: payment.connection_id,
      channels: subChannels,
    });

    // Important business logic: online payment marks payment_status = paid and queues STB activation for operator confirmation
    await conn.query(
      `UPDATE customer_subscriptions
       SET payment_status = 'paid',
           status = 'pending_activation',
           activation_status = ?,
           cas_reference_id = ?
       WHERE id = ?`,
      [casResult.activationStatus, casResult.casReferenceId, payment.subscription_id]
    );

    // Notify Customer
    await notifyUser({
      userId: payment.customer_user_id,
      title: 'Payment Successful – Receipt Ready',
      message: `Your payment of INR ${Number(payment.amount).toFixed(2)} (${payment.transaction_ref}) is verified. Your channel plan is queued for Set-Top Box activation by ${payment.company_name}.`,
      type: 'payment',
      relatedEntityType: 'payment',
      relatedEntityId: payment.id,
      sendEmail: true,
      sendSms: true,
      conn,
    });

    // Notify Operator immediately
    await notifyUser({
      userId: payment.operator_user_id,
      title: 'New Customer Payment & STB Activation Required',
      message: `Connection ${payment.connection_id} paid INR ${Number(payment.amount).toFixed(2)} (${payment.transaction_ref}). Please confirm and activate channels on STB ${payment.stb_number}.`,
      type: 'subscription',
      relatedEntityType: 'subscription',
      relatedEntityId: payment.subscription_id,
      sendEmail: true,
      conn,
    });

    return {
      paymentId: payment.id,
      transactionRef: payment.transaction_ref,
      receiptNumber,
      amount: Number(payment.amount),
      status: 'paid',
      subscriptionStatus: 'pending_activation',
      activationStatus: casResult.activationStatus,
      casReferenceId: casResult.casReferenceId,
      paidAt: now,
    };
  });
}

/**
 * Generates an HMAC-signed test payment payload ONLY when running in Sandbox Test Simulator mode.
 * Never exposed if live Razorpay test keys are active.
 */
function simulateSandboxCheckoutPayload(orderId, outcome = 'success') {
  if (env.razorpay.isLiveTestConfigured) {
    throw new AppError('Sandbox simulator is disabled when live Razorpay test keys are configured', 400, 'SIMULATOR_DISABLED');
  }
  if (outcome !== 'success') {
    return {
      outcome: 'failed',
      message: 'Simulated payment failure by user in test mode',
    };
  }
  const razorpayPaymentId = `pay_test_${crypto.randomBytes(7).toString('hex')}`;
  const razorpaySignature = computeRazorpaySignature(orderId, razorpayPaymentId);
  return {
    outcome: 'success',
    razorpay_order_id: orderId,
    razorpay_payment_id: razorpayPaymentId,
    razorpay_signature: razorpaySignature,
  };
}

module.exports = {
  createPaymentOrder,
  verifyAndCompletePayment,
  simulateSandboxCheckoutPayload,
  verifySignatureSafe,
};
