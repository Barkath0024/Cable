const { AppError } = require('../utils/helpers');

function round2(num) {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
}

/**
 * Authoritative server-side subscription price calculator.
 * Enforces:
 * 1. Only channels & packages belonging to the customer's assigned operator and marked active.
 * 2. Deduplication of channels (if a channel is part of the selected package, it is not double-billed).
 * 3. NCF (Network Capacity Fee) + GST (18% default from platform_settings).
 */
async function calculateSubscriptionPricing(conn, { operatorId, packageId = null, channelIds = [] }) {
  const [opRows] = await conn.query(
    'SELECT id, ncf_fee, company_name FROM cable_operators WHERE id = ? LIMIT 1',
    [operatorId]
  );
  if (!opRows.length) {
    throw new AppError('Assigned cable operator not found', 404, 'OPERATOR_NOT_FOUND');
  }
  const operator = opRows[0];

  const [taxRows] = await conn.query(
    "SELECT setting_value FROM platform_settings WHERE setting_key = 'gst_percent' LIMIT 1"
  );
  const taxPercent = taxRows.length ? parseFloat(taxRows[0].setting_value) || 18 : 18;
  const ncfFee = round2(operator.ncf_fee || 130);

  let selectedPackage = null;
  let packageSubtotal = 0;
  const packageChannelMap = new Map();

  if (packageId) {
    const [pkgRows] = await conn.query(
      'SELECT id, name, description, package_price FROM channel_packages WHERE id = ? AND operator_id = ? AND is_active = 1 LIMIT 1',
      [packageId, operatorId]
    );
    if (!pkgRows.length) {
      throw new AppError('Selected package is invalid or unavailable for your operator', 400, 'INVALID_PACKAGE');
    }
    selectedPackage = pkgRows[0];
    packageSubtotal = round2(selectedPackage.package_price);

    const [pkgChans] = await conn.query(
      `SELECT c.id, c.channel_number, c.name, c.monthly_price, c.quality, c.language, cc.name AS category_name
       FROM package_channels pc
       JOIN channels c ON c.id = pc.channel_id
       JOIN channel_categories cc ON cc.id = c.category_id
       WHERE pc.package_id = ? AND c.operator_id = ? AND c.is_active = 1`,
      [packageId, operatorId]
    );
    for (const ch of pkgChans) {
      packageChannelMap.set(ch.id, {
        ...ch,
        source_type: 'package',
        unit_price: 0, // Included in package_price
      });
    }
  }

  // Deduplicate incoming individual channel IDs
  const uniqueIndividualIds = Array.from(
    new Set((channelIds || []).map((id) => parseInt(id, 10)).filter((id) => Number.isInteger(id) && id > 0))
  ).filter((id) => !packageChannelMap.has(id));

  const individualChannels = [];
  let channelsSubtotal = 0;

  if (uniqueIndividualIds.length > 0) {
    const placeholders = uniqueIndividualIds.map(() => '?').join(',');
    const [chanRows] = await conn.query(
      `SELECT c.id, c.channel_number, c.name, c.monthly_price, c.quality, c.language, cc.name AS category_name
       FROM channels c
       JOIN channel_categories cc ON cc.id = c.category_id
       WHERE c.id IN (${placeholders}) AND c.operator_id = ? AND c.is_active = 1`,
      [...uniqueIndividualIds, operatorId]
    );

    if (chanRows.length !== uniqueIndividualIds.length) {
      throw new AppError(
        'One or more selected channels are inactive or not supported by your assigned cable operator',
        400,
        'UNSUPPORTED_CHANNELS'
      );
    }

    for (const ch of chanRows) {
      const price = round2(ch.monthly_price);
      channelsSubtotal = round2(channelsSubtotal + price);
      individualChannels.push({
        ...ch,
        source_type: 'individual',
        unit_price: price,
      });
    }
  }

  if (!selectedPackage && individualChannels.length === 0) {
    throw new AppError('Please select at least one channel or a channel package', 400, 'EMPTY_SELECTION');
  }

  const taxableBase = round2(ncfFee + packageSubtotal + channelsSubtotal);
  const taxAmount = round2((taxableBase * taxPercent) / 100);
  const totalAmount = round2(taxableBase + taxAmount);

  const resolvedChannels = [
    ...Array.from(packageChannelMap.values()),
    ...individualChannels,
  ];

  return {
    operatorId,
    operatorName: operator.company_name,
    selectedPackage,
    resolvedChannels,
    breakdown: {
      ncfFee,
      packageSubtotal,
      channelsSubtotal,
      taxableBase,
      taxPercent,
      taxAmount,
      totalAmount,
      channelCount: resolvedChannels.length,
    },
  };
}

module.exports = {
  calculateSubscriptionPricing,
  round2,
};
