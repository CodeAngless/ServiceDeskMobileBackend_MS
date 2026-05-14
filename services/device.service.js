import {
  getUserPrimaryDevice,
  getUserDevice,
  registerPrimaryDevice,
  touchDeviceLogin,
  createSession,
  closeSession,
  closeUserSessions,
  blockUser as dbBlockUser,
  unblockUser as dbUnblockUser,
  getUserStatus,
  listUsersByRole,
} from '../db/device.db.js';
import ApiError from '../utils/ApiError.js';

const deviceService = {
  /**
   * Check whether the incoming device is the registered primary device.
   * Returns:
   *   { status: 'known' }          — device matches, proceed
   *   { status: 'new',  ... }      — no primary device OR different device
   *   { status: 'first' }          — user has never registered a device
   */
  async checkDevice(userId, incomingDeviceId) {
    if (!incomingDeviceId) return { status: 'first' };

    const primary = await getUserPrimaryDevice(userId);

    if (!primary) return { status: 'first' };

    if (primary.deviceId === incomingDeviceId) return { status: 'known' };

    return { status: 'new', registeredDevice: primary.deviceName || primary.deviceId };
  },

  /**
   * Register a device as the user's primary device.
   */
  async bindDevice(userId, { deviceId, deviceType, deviceName }) {
    if (!deviceId) throw new ApiError(400, 'deviceId is required to bind a device');
    await registerPrimaryDevice({ userId, deviceId, deviceType, deviceName });
  },

  /**
   * Record a successful login — update device lastLogin + create session row.
   */
  async recordLogin({ userId, deviceId, sessionToken, ipAddress }) {
    if (deviceId) {
      await touchDeviceLogin(userId, deviceId);
    }
    await createSession({ userId, deviceId, sessionToken, ipAddress });
  },

  /**
   * Close the session identified by the JWT token hash.
   */
  async logout(sessionToken) {
    if (!sessionToken) return;
    await closeSession(sessionToken);
  },

  /**
   * Force-logout all sessions (used on block).
   */
  async forceLogoutAll(userId) {
    await closeUserSessions(userId);
  },

  // ── Admin operations ─────────────────────────────────────────────────────────

  async blockUser(userId) {
    const user = await getUserStatus(userId);
    if (!user) throw new ApiError(404, 'User not found');
    await dbBlockUser(userId);
  },

  async unblockUser(userId) {
    const user = await getUserStatus(userId);
    if (!user) throw new ApiError(404, 'User not found');
    await dbUnblockUser(userId);
  },

  async listUsers({ role, orgId, page, limit }) {
    return listUsersByRole({ role, orgId, page, limit });
  },
};

export default deviceService;
