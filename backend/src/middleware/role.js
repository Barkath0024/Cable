const { AppError } = require('../utils/helpers');

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action', 403, 'FORBIDDEN'));
    }
    if (req.user.role === 'operator' && req.user.approvalStatus !== 'approved') {
      return next(
        new AppError(
          `Your operator account is currently ${req.user.approvalStatus || 'pending'}. Super Admin approval is required.`,
          403,
          'OPERATOR_NOT_APPROVED'
        )
      );
    }
    return next();
  };
}

function requireOperatorPermission(permissionKey) {
  return (req, res, next) => {
    if (req.user.role === 'super_admin') return next();
    if (req.user.role !== 'operator') {
      return next(new AppError('Operator role required', 403, 'FORBIDDEN'));
    }
    if (!req.user.permissions || !req.user.permissions[permissionKey]) {
      return next(new AppError(`Operator permission '${permissionKey}' is disabled by Super Admin`, 403, 'PERMISSION_DISABLED'));
    }
    return next();
  };
}

module.exports = {
  authorizeRoles,
  requireOperatorPermission,
};
