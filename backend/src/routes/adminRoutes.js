const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/role');

const router = express.Router();

router.use(authenticate, authorizeRoles('super_admin'));

router.get('/dashboard', adminController.getDashboard);
router.get('/operators', adminController.listOperators);
router.patch('/operators/:id', adminController.updateOperator);

router.get('/customers', adminController.listCustomers);
router.patch('/users/:userId/toggle-active', adminController.toggleUserActive);

router.get('/transactions', adminController.listTransactions);
router.get('/complaints', adminController.listComplaints);

router.get('/settings', adminController.getSettings);
router.put('/settings', adminController.updateSettings);

module.exports = router;
