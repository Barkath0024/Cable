const express = require('express');
const subscriptionController = require('../controllers/subscriptionController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/role');

const router = express.Router();

router.use(authenticate, authorizeRoles('customer'));

router.post('/preview', subscriptionController.previewPricing);
router.post('/', subscriptionController.saveSelection);
router.get('/my', subscriptionController.listMySubscriptions);

module.exports = router;
