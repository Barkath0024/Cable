const express = require('express');
const { body } = require('express-validator');
const complaintController = require('../controllers/complaintController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/role');
const { complaintImageUpload } = require('../middleware/upload');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.post(
  '/',
  authenticate,
  authorizeRoles('customer'),
  complaintImageUpload.array('attachments', 3),
  [
    body('category').trim().notEmpty().withMessage('Complaint category is required'),
    body('subject').trim().isLength({ min: 3, max: 160 }).withMessage('Subject is required'),
    body('description').trim().isLength({ min: 5 }).withMessage('Detailed description is required'),
  ],
  validateRequest,
  complaintController.createComplaint
);

router.get('/my', authenticate, authorizeRoles('customer'), complaintController.listCustomerComplaints);

router.get('/operator', authenticate, authorizeRoles('operator'), complaintController.listOperatorComplaints);

router.post(
  '/:id/assign',
  authenticate,
  authorizeRoles('operator'),
  [
    body('technicianName').trim().notEmpty().withMessage('Technician name is required'),
    body('technicianPhone').trim().notEmpty().withMessage('Technician phone is required'),
  ],
  validateRequest,
  complaintController.assignTechnician
);

router.patch(
  '/:id/status',
  authenticate,
  authorizeRoles('operator'),
  complaintController.updateComplaintStatus
);

module.exports = router;
