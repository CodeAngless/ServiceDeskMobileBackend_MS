import deviceService from '../services/device.service.js';

const adminController = {

  /** GET /admin/users?role=Reliance&page=1&limit=20 */
  async listUsers(req, res, next) {
    try {
      const { role, page = 1, limit = 20 } = req.query;
      const orgId = req.user?.orgId || null;

      const result = await deviceService.listUsers({
        role,
        orgId,
        page:  parseInt(page,  10),
        limit: parseInt(limit, 10),
      });

      return res.status(200).json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  },

  /** POST /admin/users/:userId/block */
  async blockUser(req, res, next) {
    try {
      const userId = parseInt(req.params.userId, 10);
      await deviceService.blockUser(userId);
      return res.status(200).json({ success: true, message: `User ${userId} has been blocked and logged out.` });
    } catch (err) {
      next(err);
    }
  },

  /** POST /admin/users/:userId/unblock */
  async unblockUser(req, res, next) {
    try {
      const userId = parseInt(req.params.userId, 10);
      await deviceService.unblockUser(userId);
      return res.status(200).json({ success: true, message: `User ${userId} has been unblocked.` });
    } catch (err) {
      next(err);
    }
  },

};

export default adminController;
