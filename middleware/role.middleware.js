// middleware/role.middleware.js
// Role-based access control — wraps authMiddleware, checks req.user.role

// Roles that map to each category (mirrors SD_UserScope names)
export const TECHNICIAN_ROLES = ['Technician'];
export const APPROVER_ROLES   = ['Master', 'Manager', 'Admin', 'Supervisor', 'HOD'];
export const ENDUSER_ROLES    = ['User'];

/**
 * getRoleCategory — maps a raw DB role string to a category
 * @param {string} role  e.g. 'Technician', 'User', 'Admin'
 * @returns {'technician'|'approver'|'enduser'}
 */
export const getRoleCategory = (role) => {
  if (!role) return 'enduser';
  if (TECHNICIAN_ROLES.includes(role)) return 'technician';
  if (APPROVER_ROLES.includes(role))   return 'approver';
  return 'enduser';
};

/**
 * checkRole — middleware factory
 * Usage: checkRole('Technician')  OR  checkRole(...APPROVER_ROLES)
 *
 * Expects authMiddleware to have already run (req.user populated).
 */
export const checkRole = (...allowedRoles) => (req, res, next) => {
  const role = req.user?.role;
  if (!role || !allowedRoles.includes(role)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
    });
  }
  next();
};

export default { checkRole, getRoleCategory, TECHNICIAN_ROLES, APPROVER_ROLES };
