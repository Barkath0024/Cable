const { query, withTransaction } = require('../config/db');
const { toMySqlDateTime, AppError } = require('../utils/helpers');

async function listCategories(_req, res, next) {
  try {
    const categories = await query(
      'SELECT id, name, slug, description, display_order FROM channel_categories ORDER BY display_order ASC, name ASC'
    );
    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
}

async function listCustomerCatalog(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    if (!operatorId) {
      throw new AppError('No cable operator assigned to this customer', 400, 'NO_OPERATOR_ASSIGNED');
    }

    const { categoryId, search, quality } = req.query;
    const params = [operatorId];
    let sql = `
      SELECT c.id, c.channel_number, c.name, c.language, c.quality, c.monthly_price, c.logo_url, c.description,
             cc.id AS category_id, cc.name AS category_name, cc.slug AS category_slug
      FROM channels c
      JOIN channel_categories cc ON cc.id = c.category_id
      WHERE c.operator_id = ? AND c.is_active = 1
    `;

    if (categoryId) {
      sql += ' AND c.category_id = ?';
      params.push(parseInt(categoryId, 10));
    }
    if (quality && ['SD', 'HD'].includes(quality)) {
      sql += ' AND c.quality = ?';
      params.push(quality);
    }
    if (search && search.trim()) {
      sql += ' AND (c.name LIKE ? OR c.language LIKE ? OR CAST(c.channel_number AS CHAR) LIKE ?)';
      const like = `%${search.trim()}%`;
      params.push(like, like, like);
    }
    sql += ' ORDER BY c.channel_number ASC, c.name ASC';

    const channels = await query(sql, params);

    const packages = await query(
      `SELECT id, name, description, package_price, badge_text
       FROM channel_packages
       WHERE operator_id = ? AND is_active = 1
       ORDER BY package_price ASC`,
      [operatorId]
    );

    for (const pkg of packages) {
      const pkgChannels = await query(
        `SELECT c.id, c.channel_number, c.name, c.quality, c.monthly_price, cc.name AS category_name
         FROM package_channels pc
         JOIN channels c ON c.id = pc.channel_id
         JOIN channel_categories cc ON cc.id = c.category_id
         WHERE pc.package_id = ? AND c.is_active = 1
         ORDER BY c.channel_number ASC`,
        [pkg.id]
      );
      pkg.channels = pkgChannels;
      pkg.channelIds = pkgChannels.map((c) => c.id);
    }

    const opRows = await query('SELECT id, company_name, ncf_fee FROM cable_operators WHERE id = ? LIMIT 1', [operatorId]);
    const taxRows = await query("SELECT setting_value FROM platform_settings WHERE setting_key = 'gst_percent' LIMIT 1");

    res.json({
      success: true,
      data: {
        operator: opRows[0] || null,
        gstPercent: taxRows.length ? parseFloat(taxRows[0].setting_value) || 18 : 18,
        channels,
        packages,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listOperatorChannels(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    const { categoryId, search, activeOnly } = req.query;
    const params = [operatorId];
    let sql = `
      SELECT c.*, cc.name AS category_name
      FROM channels c
      JOIN channel_categories cc ON cc.id = c.category_id
      WHERE c.operator_id = ?
    `;

    if (categoryId) {
      sql += ' AND c.category_id = ?';
      params.push(parseInt(categoryId, 10));
    }
    if (activeOnly === 'true') {
      sql += ' AND c.is_active = 1';
    }
    if (search && search.trim()) {
      sql += ' AND (c.name LIKE ? OR CAST(c.channel_number AS CHAR) LIKE ?)';
      const like = `%${search.trim()}%`;
      params.push(like, like);
    }
    sql += ' ORDER BY c.channel_number ASC';

    const rows = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

async function createChannel(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    const { channelNumber, name, categoryId, language = 'Tamil', quality = 'SD', monthlyPrice, description, logoUrl } = req.body;

    const finalLogoUrl = req.file ? `/uploads/logos/${req.file.filename}` : logoUrl || null;
    const now = toMySqlDateTime();

    const result = await query(
      `INSERT INTO channels (operator_id, category_id, channel_number, name, language, quality, monthly_price, logo_url, description, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        operatorId,
        parseInt(categoryId, 10),
        parseInt(channelNumber, 10),
        name.trim(),
        language.trim(),
        quality,
        parseFloat(monthlyPrice),
        finalLogoUrl,
        description || null,
        now,
      ]
    );

    const created = await query(
      `SELECT c.*, cc.name AS category_name
       FROM channels c JOIN channel_categories cc ON cc.id = c.category_id
       WHERE c.id = ? LIMIT 1`,
      [result.insertId]
    );

    res.status(201).json({ success: true, message: 'Channel created successfully', data: created[0] });
  } catch (err) {
    next(err);
  }
}

async function updateChannel(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    const channelId = parseInt(req.params.id, 10);
    const { channelNumber, name, categoryId, language, quality, monthlyPrice, description, isActive, logoUrl } = req.body;

    const existing = await query('SELECT id, logo_url FROM channels WHERE id = ? AND operator_id = ? LIMIT 1', [
      channelId,
      operatorId,
    ]);
    if (!existing.length) {
      throw new AppError('Channel not found for this operator', 404, 'CHANNEL_NOT_FOUND');
    }

    const finalLogoUrl = req.file ? `/uploads/logos/${req.file.filename}` : logoUrl !== undefined ? logoUrl : existing[0].logo_url;

    await query(
      `UPDATE channels
       SET channel_number = COALESCE(?, channel_number),
           name = COALESCE(?, name),
           category_id = COALESCE(?, category_id),
           language = COALESCE(?, language),
           quality = COALESCE(?, quality),
           monthly_price = COALESCE(?, monthly_price),
           description = COALESCE(?, description),
           logo_url = ?,
           is_active = COALESCE(?, is_active)
       WHERE id = ? AND operator_id = ?`,
      [
        channelNumber ? parseInt(channelNumber, 10) : null,
        name ? name.trim() : null,
        categoryId ? parseInt(categoryId, 10) : null,
        language ? language.trim() : null,
        quality || null,
        monthlyPrice !== undefined ? parseFloat(monthlyPrice) : null,
        description !== undefined ? description : null,
        finalLogoUrl,
        isActive !== undefined ? (isActive === true || isActive === 'true' || isActive === 1 ? 1 : 0) : null,
        channelId,
        operatorId,
      ]
    );

    const updated = await query(
      `SELECT c.*, cc.name AS category_name
       FROM channels c JOIN channel_categories cc ON cc.id = c.category_id
       WHERE c.id = ? LIMIT 1`,
      [channelId]
    );

    res.json({ success: true, message: 'Channel updated successfully', data: updated[0] });
  } catch (err) {
    next(err);
  }
}

async function toggleChannelStatus(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    const channelId = parseInt(req.params.id, 10);
    const rows = await query('SELECT id, is_active FROM channels WHERE id = ? AND operator_id = ? LIMIT 1', [
      channelId,
      operatorId,
    ]);
    if (!rows.length) {
      throw new AppError('Channel not found', 404, 'CHANNEL_NOT_FOUND');
    }
    const nextState = rows[0].is_active ? 0 : 1;
    await query('UPDATE channels SET is_active = ? WHERE id = ?', [nextState, channelId]);
    res.json({
      success: true,
      message: `Channel ${nextState ? 'activated' : 'deactivated'}`,
      data: { id: channelId, isActive: Boolean(nextState) },
    });
  } catch (err) {
    next(err);
  }
}

async function listOperatorPackages(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    const packages = await query(
      'SELECT * FROM channel_packages WHERE operator_id = ? ORDER BY id DESC',
      [operatorId]
    );
    for (const pkg of packages) {
      const chans = await query(
        `SELECT c.id, c.channel_number, c.name, c.monthly_price, c.quality
         FROM package_channels pc JOIN channels c ON c.id = pc.channel_id
         WHERE pc.package_id = ? ORDER BY c.channel_number ASC`,
        [pkg.id]
      );
      pkg.channels = chans;
      pkg.channelIds = chans.map((c) => c.id);
    }
    res.json({ success: true, data: packages });
  } catch (err) {
    next(err);
  }
}

async function createPackage(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    const { name, description, packagePrice, badgeText, channelIds = [] } = req.body;
    const uniqueIds = Array.from(new Set((channelIds || []).map((id) => parseInt(id, 10)).filter(Boolean)));
    if (!uniqueIds.length) {
      throw new AppError('Select at least one channel for the package', 400, 'EMPTY_PACKAGE');
    }

    const now = toMySqlDateTime();
    const pkgId = await withTransaction(async (conn) => {
      const placeholders = uniqueIds.map(() => '?').join(',');
      const [validChans] = await conn.query(
        `SELECT id FROM channels WHERE id IN (${placeholders}) AND operator_id = ?`,
        [...uniqueIds, operatorId]
      );
      if (validChans.length !== uniqueIds.length) {
        throw new AppError('One or more channels do not belong to your operator catalog', 400, 'INVALID_CHANNELS');
      }

      const [resPkg] = await conn.query(
        `INSERT INTO channel_packages (operator_id, name, description, package_price, badge_text, is_active, created_at)
         VALUES (?, ?, ?, ?, ?, 1, ?)`,
        [operatorId, name.trim(), description || null, parseFloat(packagePrice), badgeText || null, now]
      );
      const newPkgId = resPkg.insertId;

      for (const chId of uniqueIds) {
        await conn.query(
          'INSERT INTO package_channels (package_id, channel_id, created_at) VALUES (?, ?, ?)',
          [newPkgId, chId, now]
        );
      }
      return newPkgId;
    });

    res.status(201).json({ success: true, message: 'Channel package created successfully', data: { id: pkgId } });
  } catch (err) {
    next(err);
  }
}

async function updatePackage(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    const pkgId = parseInt(req.params.id, 10);
    const { name, description, packagePrice, badgeText, isActive, channelIds } = req.body;

    await withTransaction(async (conn) => {
      const [existing] = await conn.query(
        'SELECT id FROM channel_packages WHERE id = ? AND operator_id = ? LIMIT 1',
        [pkgId, operatorId]
      );
      if (!existing.length) {
        throw new AppError('Package not found', 404, 'PACKAGE_NOT_FOUND');
      }

      await conn.query(
        `UPDATE channel_packages
         SET name = COALESCE(?, name),
             description = COALESCE(?, description),
             package_price = COALESCE(?, package_price),
             badge_text = COALESCE(?, badge_text),
             is_active = COALESCE(?, is_active)
         WHERE id = ?`,
        [
          name ? name.trim() : null,
          description !== undefined ? description : null,
          packagePrice !== undefined ? parseFloat(packagePrice) : null,
          badgeText !== undefined ? badgeText : null,
          isActive !== undefined ? (isActive ? 1 : 0) : null,
          pkgId,
        ]
      );

      if (Array.isArray(channelIds)) {
        const uniqueIds = Array.from(new Set(channelIds.map((id) => parseInt(id, 10)).filter(Boolean)));
        await conn.query('DELETE FROM package_channels WHERE package_id = ?', [pkgId]);
        const now = toMySqlDateTime();
        for (const chId of uniqueIds) {
          await conn.query(
            'INSERT INTO package_channels (package_id, channel_id, created_at) VALUES (?, ?, ?)',
            [pkgId, chId, now]
          );
        }
      }
    });

    res.json({ success: true, message: 'Package updated successfully' });
  } catch (err) {
    next(err);
  }
}

async function togglePackageStatus(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    const pkgId = parseInt(req.params.id, 10);
    const rows = await query('SELECT id, is_active FROM channel_packages WHERE id = ? AND operator_id = ? LIMIT 1', [
      pkgId,
      operatorId,
    ]);
    if (!rows.length) {
      throw new AppError('Package not found', 404, 'PACKAGE_NOT_FOUND');
    }
    const nextState = rows[0].is_active ? 0 : 1;
    await query('UPDATE channel_packages SET is_active = ? WHERE id = ?', [nextState, pkgId]);
    res.json({ success: true, message: `Package ${nextState ? 'activated' : 'deactivated'}`, data: { isActive: Boolean(nextState) } });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listCategories,
  listCustomerCatalog,
  listOperatorChannels,
  createChannel,
  updateChannel,
  toggleChannelStatus,
  listOperatorPackages,
  createPackage,
  updatePackage,
  togglePackageStatus,
};
