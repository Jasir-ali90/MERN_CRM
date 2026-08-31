// Role-based authorization middleware
// Usage: authorize('Admin', 'Sales Manager')
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res
        .status(401)
        .json({ success: false, message: "Not authorized, no user" });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Role "${req.user.role}" is not permitted for this action.`,
      });
    }
    next();
  };
};

module.exports = { authorize };
