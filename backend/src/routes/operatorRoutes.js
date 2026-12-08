const express = require('express');
const { body } = require('express-validator');
const operatorController = require('../controllers/operatorController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles, requireOperatorPermission } = require('../middleware/role');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(authenticate, authorizeRoles('operator'));

router.get('/dashboard', operatorController.getDashboard);

router.get('/customers', operatorController.listCustomers);
router.post(
  '/customers',
  [
    body('fullName').trim().notEmpty().withMessage('Full name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('mobile').trim().notEmpty().withMessage('Mobile number is required'),
    body('addressLine').trim().notEmpty().withMessage('Address is required'),
    body('area').trim().notEmpty().withMessage('Area is required'),
    body('city').trim().notEmpty().withMessage('City is required'),
    body('pincode').trim().notEmpty().withMessage('Pincode is required'),
  ],
  validateRequest,
  operatorController.createCustomer
);
router.put('/customers/:id', operatorController.updateCustomer);
router.get('/customers/:id', operatorController.getCustomerDetail);

router.get('/payments', operatorController.listPayments);
router.get(
  '/payments/export',
  requireOperatorPermission('canExportReports'),
  operatorController.exportPaymentsCsv
);

router.get('/subscriptions', operatorController.listSubscriptions);
router.post('/subscriptions/:id/activate', operatorController.confirmStbActivation);

module.exports = router;
