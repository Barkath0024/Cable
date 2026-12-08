const { query, withTransaction } = require('../config/db');
const { generateCode, toMySqlDateTime, AppError } = require('../utils/helpers');
const { notifyUser } = require('../services/notificationService');

const VALID_CATEGORIES = [
  'No Signal',
  'Channels Not Working',
  'Selected Channel Missing',
  'Poor Picture Quality',
  'Set-top Box Problem',
  'Payment Issue',
  'Other Technical Issues',
];

const VALID_STATUSES = ['Submitted', 'Assigned', 'In Progress', 'Resolved', 'Closed'];

async function createComplaint(req, res, next) {
  try {
    const customerId = req.user.customerId;
    const operatorId = req.user.operatorId;
    if (!customerId || !operatorId) {
      throw new AppError('Customer operator link missing', 400, 'NO_OPERATOR');
    }

    const { category, subject, description, priority = 'medium' } = req.body;
    if (!VALID_CATEGORIES.includes(category)) {
      throw new AppError('Invalid complaint category', 400, 'INVALID_CATEGORY');
    }

    const trackingId = generateCode('TKT', 7);
    const now = toMySqlDateTime();

    const complaintId = await withTransaction(async (conn) => {
      const [resIns] = await conn.query(
        `INSERT INTO complaints (tracking_id, customer_id, operator_id, category, subject, description, priority, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'Submitted', ?)`,
        [trackingId, customerId, operatorId, category, subject.trim(), description.trim(), priority, now]
      );
      const newId = resIns.insertId;

      if (Array.isArray(req.files) && req.files.length > 0) {
        for (const file of req.files) {
          await conn.query(
            `INSERT INTO complaint_attachments (complaint_id, file_name, file_path, mime_type, file_size, created_at)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
              newId,
              file.originalname,
              `/uploads/complaints/${file.filename}`,
              file.mimetype,
              file.size,
              now,
            ]
          );
        }
      }

      const [opUsers] = await conn.query('SELECT user_id FROM cable_operators WHERE id = ? LIMIT 1', [operatorId]);
      if (opUsers.length) {
        await notifyUser({
          userId: opUsers[0].user_id,
          title: `New Complaint ${trackingId} (${category})`,
          message: `Connection ${req.user.connectionId} reported: "${subject.trim()}"`,
          type: 'complaint',
          relatedEntityType: 'complaint',
          relatedEntityId: newId,
          sendEmail: true,
          conn,
        });
      }

      await notifyUser({
        userId: req.user.id,
        title: `Complaint ${trackingId} Submitted`,
        message: `Your complaint regarding "${category}" has been received and routed to your cable operator.`,
        type: 'complaint',
        relatedEntityType: 'complaint',
        relatedEntityId: newId,
        conn,
      });

      return newId;
    });

    res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully',
      data: { id: complaintId, trackingId, status: 'Submitted' },
    });
  } catch (err) {
    next(err);
  }
}

async function attachComplaintDetails(complaints) {
  for (const c of complaints) {
    c.attachments = await query(
      'SELECT id, file_name, file_path, mime_type, file_size, created_at FROM complaint_attachments WHERE complaint_id = ?',
      [c.id]
    );
    c.assignments = await query(
      'SELECT * FROM complaint_assignments WHERE complaint_id = ? ORDER BY id DESC',
      [c.id]
    );
  }
  return complaints;
}

async function listCustomerComplaints(req, res, next) {
  try {
    const customerId = req.user.customerId;
    const rows = await query(
      `SELECT cmp.*, co.company_name AS operator_name, co.support_phone AS operator_phone
       FROM complaints cmp
       JOIN cable_operators co ON co.id = cmp.operator_id
       WHERE cmp.customer_id = ?
       ORDER BY cmp.id DESC`,
      [customerId]
    );
    await attachComplaintDetails(rows);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

async function listOperatorComplaints(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    const { status, category, search } = req.query;
    const params = [operatorId];
    let sql = `
      SELECT cmp.*, c.connection_id, c.stb_number, c.area, c.address_line,
             u.full_name AS customer_name, u.mobile AS customer_mobile
      FROM complaints cmp
      JOIN customers c ON c.id = cmp.customer_id
      JOIN users u ON u.id = c.user_id
      WHERE cmp.operator_id = ?
    `;

    if (status && VALID_STATUSES.includes(status)) {
      sql += ' AND cmp.status = ?';
      params.push(status);
    }
    if (category && VALID_CATEGORIES.includes(category)) {
      sql += ' AND cmp.category = ?';
      params.push(category);
    }
    if (search && search.trim()) {
      sql += ' AND (cmp.tracking_id LIKE ? OR u.full_name LIKE ? OR c.connection_id LIKE ? OR cmp.subject LIKE ?)';
      const like = `%${search.trim()}%`;
      params.push(like, like, like, like);
    }
    sql += ' ORDER BY cmp.id DESC';

    const rows = await query(sql, params);
    await attachComplaintDetails(rows);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

async function assignTechnician(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    const complaintId = parseInt(req.params.id, 10);
    const { technicianName, technicianPhone, visitScheduledAt, assignmentNotes } = req.body;

    await withTransaction(async (conn) => {
      const [cmpRows] = await conn.query(
        `SELECT cmp.id, cmp.tracking_id, cmp.status, c.user_id AS customer_user_id
         FROM complaints cmp
         JOIN customers c ON c.id = cmp.customer_id
         WHERE cmp.id = ? AND cmp.operator_id = ? LIMIT 1`,
        [complaintId, operatorId]
      );
      if (!cmpRows.length) {
        throw new AppError('Complaint not found for this operator', 404, 'COMPLAINT_NOT_FOUND');
      }
      const cmp = cmpRows[0];
      const now = toMySqlDateTime();

      await conn.query(
        `INSERT INTO complaint_assignments (complaint_id, operator_id, technician_name, technician_phone, visit_scheduled_at, assignment_notes, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'assigned', ?)`,
        [
          complaintId,
          operatorId,
          technicianName.trim(),
          technicianPhone.trim(),
          visitScheduledAt ? toMySqlDateTime(new Date(visitScheduledAt)) : null,
          assignmentNotes || null,
          now,
        ]
      );

      const nextStatus = cmp.status === 'Submitted' ? 'Assigned' : cmp.status;
      await conn.query('UPDATE complaints SET status = ? WHERE id = ?', [nextStatus, complaintId]);

      await notifyUser({
        userId: cmp.customer_user_id,
        title: `Technician Assigned – ${cmp.tracking_id}`,
        message: `Technician ${technicianName.trim()} (${technicianPhone.trim()}) has been assigned to your complaint ${cmp.tracking_id}.`,
        type: 'complaint',
        relatedEntityType: 'complaint',
        relatedEntityId: complaintId,
        sendEmail: true,
        sendSms: true,
        conn,
      });
    });

    res.json({ success: true, message: 'Technician assigned and customer notified' });
  } catch (err) {
    next(err);
  }
}

async function updateComplaintStatus(req, res, next) {
  try {
    const operatorId = req.user.operatorId;
    const complaintId = parseInt(req.params.id, 10);
    const { status, operatorReply, resolutionNotes } = req.body;

    if (status && !VALID_STATUSES.includes(status)) {
      throw new AppError('Invalid complaint status', 400, 'INVALID_STATUS');
    }

    await withTransaction(async (conn) => {
      const [cmpRows] = await conn.query(
        `SELECT cmp.*, c.user_id AS customer_user_id
         FROM complaints cmp
         JOIN customers c ON c.id = cmp.customer_id
         WHERE cmp.id = ? AND cmp.operator_id = ? LIMIT 1`,
        [complaintId, operatorId]
      );
      if (!cmpRows.length) {
        throw new AppError('Complaint not found', 404, 'COMPLAINT_NOT_FOUND');
      }
      const cmp = cmpRows[0];
      const nextStatus = status || cmp.status;
      const resolvedAt = ['Resolved', 'Closed'].includes(nextStatus) ? cmp.resolved_at || toMySqlDateTime() : cmp.resolved_at;

      await conn.query(
        `UPDATE complaints
         SET status = ?,
             operator_reply = COALESCE(?, operator_reply),
             resolution_notes = COALESCE(?, resolution_notes),
             resolved_at = ?
         WHERE id = ?`,
        [nextStatus, operatorReply !== undefined ? operatorReply : null, resolutionNotes !== undefined ? resolutionNotes : null, resolvedAt, complaintId]
      );

      if (['Resolved', 'Closed'].includes(nextStatus)) {
        await conn.query(
          "UPDATE complaint_assignments SET status = 'completed' WHERE complaint_id = ? AND status IN ('assigned', 'en_route')",
          [complaintId]
        );
      }

      await notifyUser({
        userId: cmp.customer_user_id,
        title: `Complaint ${cmp.tracking_id} Updated: ${nextStatus}`,
        message: operatorReply
          ? `Status changed to ${nextStatus}. Operator note: "${operatorReply}"`
          : `Your complaint ${cmp.tracking_id} status is now ${nextStatus}.`,
        type: 'complaint',
        relatedEntityType: 'complaint',
        relatedEntityId: complaintId,
        sendEmail: true,
        sendSms: true,
        conn,
      });
    });

    res.json({ success: true, message: 'Complaint updated and customer notified' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  VALID_CATEGORIES,
  VALID_STATUSES,
  createComplaint,
  listCustomerComplaints,
  listOperatorComplaints,
  assignTechnician,
  updateComplaintStatus,
};
