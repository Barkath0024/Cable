const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const env = require('../src/config/env');
const { verifySignatureSafe, simulateSandboxCheckoutPayload } = require('../src/services/paymentService');
const { calculateSubscriptionPricing } = require('../src/services/pricingService');
const { buildCsv } = require('../src/utils/helpers');
const app = require('../src/app');

test('HMAC-SHA256 payment signature verification rejects tampered signatures and accepts valid ones', () => {
  const orderId = 'order_test_abc123';
  const paymentId = 'pay_test_xyz789';
  const validSig = crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  assert.equal(verifySignatureSafe(orderId, paymentId, validSig), true);
  assert.equal(verifySignatureSafe(orderId, paymentId, 'tampered_signature_000'), false);
  assert.equal(verifySignatureSafe(orderId, 'pay_other', validSig), false);
});

test('Sandbox checkout simulator creates verifiable signed payload', () => {
  const payload = simulateSandboxCheckoutPayload('order_test_demo99', 'success');
  assert.equal(payload.outcome, 'success');
  assert.equal(
    verifySignatureSafe(payload.razorpay_order_id, payload.razorpay_payment_id, payload.razorpay_signature),
    true
  );

  const failPayload = simulateSandboxCheckoutPayload('order_test_demo99', 'failed');
  assert.equal(failPayload.outcome, 'failed');
});

test('Pricing calculator deduplicates channels already in package and computes GST accurately', async () => {
  // Mock MySQL connection implementing query()
  const mockConn = {
    async query(sql) {
      if (sql.includes('FROM cable_operators')) {
        return [[{ id: 1, ncf_fee: 130, company_name: 'Kaveri Digital' }]];
      }
      if (sql.includes("setting_key = 'gst_percent'")) {
        return [[{ setting_value: '18' }]];
      }
      if (sql.includes('FROM channel_packages')) {
        return [[{ id: 1, name: 'Tamil Pack', description: 'Pack', package_price: 79 }]];
      }
      if (sql.includes('FROM package_channels')) {
        return [[
          { id: 1, channel_number: 101, name: 'Sun TV HD', monthly_price: 22, quality: 'HD', language: 'Tamil', category_name: 'Tamil Entertainment' },
          { id: 2, channel_number: 102, name: 'Star Vijay HD', monthly_price: 22, quality: 'HD', language: 'Tamil', category_name: 'Tamil Entertainment' },
        ]];
      }
      if (sql.includes('FROM channels c')) {
        // Channel 11 only (Channel 1 was deduplicated out because it's already in package!)
        return [[
          { id: 11, channel_number: 401, name: 'Star Sports 1 Tamil', monthly_price: 19, quality: 'SD', language: 'Tamil', category_name: 'Sports' },
        ]];
      }
      return [[]];
    },
  };

  // Pass channel 1 (already in package) twice and channel 11 twice
  const res = await calculateSubscriptionPricing(mockConn, {
    operatorId: 1,
    packageId: 1,
    channelIds: [1, 1, 11, 11],
  });

  // Base = 130 (NCF) + 79 (Pack) + 19 (Channel 11 only) = 228.00
  // GST 18% of 228 = 41.04
  // Total = 269.04
  assert.equal(res.breakdown.ncfFee, 130);
  assert.equal(res.breakdown.packageSubtotal, 79);
  assert.equal(res.breakdown.channelsSubtotal, 19);
  assert.equal(res.breakdown.taxAmount, 41.04);
  assert.equal(res.breakdown.totalAmount, 269.04);
  assert.equal(res.resolvedChannels.length, 3); // Channels 1, 2 (from pkg) + 11 (individual)
});

test('CSV builder safely quotes commas and quotes', () => {
  const csv = buildCsv(
    [{ key: 'name', label: 'Customer' }, { key: 'amount', label: 'Amount' }],
    [{ name: 'Arjun, "Jr"', amount: 269.04 }]
  );
  assert.equal(csv, 'Customer,Amount\r\n"Arjun, ""Jr""",269.04');
});

test('Express app mounts health endpoint and protected routes cleanly', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  try {
    const healthRes = await fetch(`http://localhost:${port}/api/health`);
    assert.equal(healthRes.status, 200);
    const body = await healthRes.json();
    assert.equal(body.success, true);

    const unauthRes = await fetch(`http://localhost:${port}/api/customer/dashboard`);
    assert.equal(unauthRes.status, 401);
  } finally {
    server.close();
  }
});
