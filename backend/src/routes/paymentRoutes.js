const express = require('express');
const { body } = require('express-validator');
const paymentController = require('../controllers/paymentController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/role');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.post(
  '/create-order',
  authenticate,
  authorizeRoles('customer'),
  [body('subscriptionId').isInt({ min: 1 }).withMessage('Valid subscriptionId is required')],
  validateRequest,
  paymentController.createOrder
);

router.post(
  '/sandbox-simulate',
  authenticate,
  authorizeRoles('customer'),
  [body('orderId').trim().notEmpty().withMessage('orderId is required')],
  validateRequest,
  paymentController.simulateSandbox
);

router.post(
  '/verify',
  authenticate,
  authorizeRoles('customer'),
  [
    body('razorpay_order_id').trim().notEmpty().withMessage('razorpay_order_id is required'),
    body('razorpay_payment_id').trim().notEmpty().withMessage('razorpay_payment_id is required'),
    body('razorpay_signature').trim().notEmpty().withMessage('razorpay_signature is required'),
  ],
  validateRequest,
  paymentController.verifyPayment
);

router.get('/my', authenticate, authorizeRoles('customer'), paymentController.listCustomerPayments);
router.get('/:id/receipt', authenticate, authorizeRoles('customer', 'operator', 'super_admin'), paymentController.downloadReceiptPdf);

module.exports = router;
