const express = require('express');
const customerController = require('../controllers/customerController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/role');

const router = express.Router();

router.use(authenticate, authorizeRoles('customer'));

router.get('/dashboard', customerController.getDashboard);
router.put('/profile', customerController.updateProfile);

module.exports = router;
