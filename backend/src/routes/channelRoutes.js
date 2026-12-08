const express = require('express');
const { body } = require('express-validator');
const channelController = require('../controllers/channelController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles, requireOperatorPermission } = require('../middleware/role');
const { channelLogoUpload } = require('../middleware/upload');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

// Public categories list (used on landing preview & browsing)
router.get('/categories', channelController.listCategories);

// Customer scoped catalog (only channels/packages supported by their assigned cable operator)
router.get('/catalog', authenticate, authorizeRoles('customer'), channelController.listCustomerCatalog);

// Operator Channel Management
router.get('/operator', authenticate, authorizeRoles('operator'), channelController.listOperatorChannels);

router.post(
  '/operator',
  authenticate,
  authorizeRoles('operator'),
  requireOperatorPermission('canManageChannels'),
  channelLogoUpload.single('logo'),
  [
    body('channelNumber').isInt({ min: 1 }).withMessage('Valid channel number is required'),
    body('name').trim().notEmpty().withMessage('Channel name is required'),
    body('categoryId').isInt({ min: 1 }).withMessage('Category is required'),
    body('monthlyPrice').isFloat({ min: 0 }).withMessage('Valid monthly price is required'),
  ],
  validateRequest,
  channelController.createChannel
);

router.put(
  '/operator/:id',
  authenticate,
  authorizeRoles('operator'),
  requireOperatorPermission('canManageChannels'),
  channelLogoUpload.single('logo'),
  channelController.updateChannel
);

router.patch(
  '/operator/:id/toggle',
  authenticate,
  authorizeRoles('operator'),
  requireOperatorPermission('canManageChannels'),
  channelController.toggleChannelStatus
);

// Operator Package Management
router.get('/packages/operator', authenticate, authorizeRoles('operator'), channelController.listOperatorPackages);

router.post(
  '/packages/operator',
  authenticate,
  authorizeRoles('operator'),
  requireOperatorPermission('canCreatePackages'),
  [
    body('name').trim().notEmpty().withMessage('Package name is required'),
    body('packagePrice').isFloat({ min: 0 }).withMessage('Valid package price is required'),
    body('channelIds').isArray({ min: 1 }).withMessage('Select at least one channel'),
  ],
  validateRequest,
  channelController.createPackage
);

router.put(
  '/packages/operator/:id',
  authenticate,
  authorizeRoles('operator'),
  requireOperatorPermission('canCreatePackages'),
  channelController.updatePackage
);

router.patch(
  '/packages/operator/:id/toggle',
  authenticate,
  authorizeRoles('operator'),
  requireOperatorPermission('canCreatePackages'),
  channelController.togglePackageStatus
);

module.exports = router;
