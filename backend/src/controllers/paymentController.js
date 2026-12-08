const { query } = require('../config/db');
const paymentService = require('../services/paymentService');
const { streamReceiptPdf } = require('../services/pdfService');
const { AppError } = require('../utils/helpers');

async function createOrder(req, res, next) {
  try {
    const customerId = req.user.customerId;
    const { subscriptionId } = req.body;
    const order = await paymentService.createPaymentOrder({
      customerId,
      subscriptionId: parseInt(subscriptionId, 10),
    });
    res.status(201).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
}

async function simulateSandbox(req, res, next) {
  try {
    const { orderId, outcome = 'success' } = req.body;
    // Ensure the order belongs to this customer
    const rows = await query(
      'SELECT id FROM payments WHERE razorpay_order_id = ? AND customer_id = ? LIMIT 1',
      [orderId, req.user.customerId]
    );
    if (!rows.length) {
      throw new AppError('Order not found for this customer', 404, 'ORDER_NOT_FOUND');
    }
    const payload = paymentService.simulateSandboxCheckoutPayload(orderId, outcome);
    res.json({ success: true, data: payload });
  } catch (err) {
    next(err);
  }
}

async function verifyPayment(req, res, next) {
  try {
    const customerId = req.user.customerId;
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, paymentMethod } = req.body;
    const result = await paymentService.verifyAndCompletePayment({
      customerId,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      paymentMethod: paymentMethod || 'Online (Razorpay)',
    });
    res.json({
      success: true,
      message: 'Payment verified and recorded successfully',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function listCustomerPayments(req, res, next) {
  try {
    const customerId = req.user.customerId;
    const payments = await query(
      `SELECT p.*, cs.status AS subscription_status, cs.activation_status, cs.validity_start, cs.validity_end
       FROM payments p
       JOIN customer_subscriptions cs ON cs.id = p.subscription_id
       WHERE p.customer_id = ?
       ORDER BY p.id DESC`,
      [customerId]
    );
    res.json({ success: true, data: payments });
  } catch (err) {
    next(err);
  }
}

async function downloadReceiptPdf(req, res, next) {
  try {
    const paymentId = parseInt(req.params.id, 10);
    const rows = await query(
      `SELECT p.*, u.full_name AS customer_name, c.connection_id, c.stb_number,
              co.company_name AS operator_name,
              cs.channels_subtotal, cs.package_subtotal, cs.ncf_fee, cs.tax_percent, cs.tax_amount,
              cp.name AS package_name
       FROM payments p
       JOIN customers c ON c.id = p.customer_id
       JOIN users u ON u.id = c.user_id
       JOIN cable_operators co ON co.id = p.operator_id
       JOIN customer_subscriptions cs ON cs.id = p.subscription_id
       LEFT JOIN channel_packages cp ON cp.id = cs.package_id
       WHERE p.id = ? LIMIT 1`,
      [paymentId]
    );

    if (!rows.length) {
      throw new AppError('Payment record not found', 404, 'PAYMENT_NOT_FOUND');
    }

    const pay = rows[0];
    if (req.user.role === 'customer' && pay.customer_id !== req.user.customerId) {
      throw new AppError('Forbidden', 403, 'FORBIDDEN');
    }
    if (req.user.role === 'operator' && pay.operator_id !== req.user.operatorId) {
      throw new AppError('Forbidden', 403, 'FORBIDDEN');
    }
    if (pay.status !== 'paid') {
      throw new AppError('Receipt is only available for completed payments', 400, 'PAYMENT_NOT_COMPLETED');
    }

    let snapshot = null;
    if (pay.snapshot_json) {
      try {
        snapshot = JSON.parse(pay.snapshot_json);
      } catch {
        snapshot = null;
      }
    }

    let channels = snapshot?.channels || [];
    if (!channels.length) {
      channels = await query(
        `SELECT sc.channel_id, sc.source_type, sc.unit_price, ch.channel_number, ch.name, ch.quality, cc.name AS category_name
         FROM subscription_channels sc
         JOIN channels ch ON ch.id = sc.channel_id
         JOIN channel_categories cc ON cc.id = ch.category_id
         WHERE sc.subscription_id = ?
         ORDER BY ch.channel_number ASC`,
        [pay.subscription_id]
      );
    }

    streamReceiptPdf(res, {
      customerName: pay.customer_name,
      connectionId: pay.connection_id,
      stbNumber: pay.stb_number,
      operatorName: pay.operator_name,
      transactionRef: pay.transaction_ref,
      receiptNumber: pay.receipt_number,
      paymentMethod: pay.payment_method,
      paymentStatus: pay.status,
      paidAt: pay.paid_at,
      packageName: snapshot?.packageName || pay.package_name,
      packageSubtotal: snapshot?.packageSubtotal ?? pay.package_subtotal,
      channelsSubtotal: snapshot?.channelsSubtotal ?? pay.channels_subtotal,
      ncfFee: snapshot?.ncfFee ?? pay.ncf_fee,
      taxPercent: snapshot?.taxPercent ?? pay.tax_percent,
      taxAmount: snapshot?.taxAmount ?? pay.tax_amount,
      totalAmount: pay.amount,
      channels,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createOrder,
  simulateSandbox,
  verifyPayment,
  listCustomerPayments,
  downloadReceiptPdf,
};
