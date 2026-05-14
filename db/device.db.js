import sql from 'mssql';
import { poolPromise } from '../config/dbConnections.js';

// ─── Device Management ────────────────────────────────────────────────────────

/**
 * Find the primary device for a user.
 */
export const getUserPrimaryDevice = async (userId) => {
  const pool = await poolPromise;
  const result = await pool.request()
    .input('userId', sql.Numeric(18, 0), userId)
    .query(`
      SELECT TOP 1 id, deviceId, deviceType, deviceName, isPrimaryDevice, isActive, lastLogin
      FROM   Mobile_User_Device
      WHERE  userId          = @userId
        AND  isPrimaryDevice = 1
        AND  isActive        = 1
    `);
  return result.recordset[0] ?? null;
};

/**
 * Find any active device record for a specific deviceId + userId combo.
 */
export const getUserDevice = async (userId, deviceId) => {
  const pool = await poolPromise;
  const result = await pool.request()
    .input('userId',   sql.Numeric(18, 0), userId)
    .input('deviceId', sql.VarChar(100),   deviceId)
    .query(`
      SELECT id, deviceId, deviceType, deviceName, isPrimaryDevice, isActive
      FROM   Mobile_User_Device
      WHERE  userId   = @userId
        AND  deviceId = @deviceId
    `);
  return result.recordset[0] ?? null;
};

/**
 * Register a new device as the primary device for a user.
 * Deactivates any previous primary device.
 */
export const registerPrimaryDevice = async ({ userId, deviceId, deviceType, deviceName }) => {
  const pool = await poolPromise;

  // Deactivate old primary devices
  await pool.request()
    .input('userId', sql.Numeric(18, 0), userId)
    .query(`
      UPDATE Mobile_User_Device
      SET    isPrimaryDevice = 0, isActive = 0, updatedAt = GETDATE()
      WHERE  userId = @userId
    `);

  await pool.request()
    .input('userId',     sql.Numeric(18, 0), userId)
    .input('deviceId',   sql.VarChar(100),   deviceId)
    .input('deviceType', sql.VarChar(10),    deviceType || 'unknown')
    .input('deviceName', sql.VarChar(100),   deviceName || null)
    .query(`
      MERGE Mobile_User_Device AS target
      USING (SELECT @userId AS userId, @deviceId AS deviceId) AS src
        ON target.userId = src.userId AND target.deviceId = src.deviceId
      WHEN MATCHED THEN
        UPDATE SET isPrimaryDevice = 1, isActive = 1, updatedAt = GETDATE(), lastLogin = GETDATE()
      WHEN NOT MATCHED THEN
        INSERT (userId, deviceId, deviceType, deviceName, isPrimaryDevice, isActive, lastLogin, createdAt, updatedAt)
        VALUES (@userId, @deviceId, @deviceType, @deviceName, 1, 1, GETDATE(), GETDATE(), GETDATE());
    `);
};

/**
 * Update lastLogin timestamp for a device.
 */
export const touchDeviceLogin = async (userId, deviceId) => {
  const pool = await poolPromise;
  await pool.request()
    .input('userId',   sql.Numeric(18, 0), userId)
    .input('deviceId', sql.VarChar(100),   deviceId)
    .query(`
      UPDATE Mobile_User_Device
      SET    lastLogin = GETDATE(), updatedAt = GETDATE()
      WHERE  userId = @userId AND deviceId = @deviceId
    `);
};

// ─── Session Management ───────────────────────────────────────────────────────

/**
 * Create a new session record on login.
 */
export const createSession = async ({ userId, deviceId, sessionToken, ipAddress }) => {
  const pool = await poolPromise;
  await pool.request()
    .input('userId',       sql.Numeric(18, 0), userId)
    .input('deviceId',     sql.VarChar(100),   deviceId    || null)
    .input('sessionToken', sql.VarChar(255),   sessionToken || null)
    .input('ipAddress',    sql.VarChar(50),    ipAddress   || null)
    .query(`
      INSERT INTO Mobile_User_Session (userId, deviceId, sessionToken, loginTime, isActive, ipAddress)
      VALUES (@userId, @deviceId, @sessionToken, GETDATE(), 1, @ipAddress)
    `);
};

/**
 * Close all active sessions for a user (logout / force-logout on block).
 */
export const closeUserSessions = async (userId) => {
  const pool = await poolPromise;
  await pool.request()
    .input('userId', sql.Numeric(18, 0), userId)
    .query(`
      UPDATE Mobile_User_Session
      SET    isActive = 0, logoutTime = GETDATE()
      WHERE  userId = @userId AND isActive = 1
    `);
};

/**
 * Close a specific session by token (on normal logout from the device).
 */
export const closeSession = async (sessionToken) => {
  const pool = await poolPromise;
  await pool.request()
    .input('sessionToken', sql.VarChar(255), sessionToken)
    .query(`
      UPDATE Mobile_User_Session
      SET    isActive = 0, logoutTime = GETDATE()
      WHERE  sessionToken = @sessionToken AND isActive = 1
    `);
};

// ─── Admin: Block / Unblock ───────────────────────────────────────────────────

/**
 * Get block status for a user (reads IsLocked from SD_User_Master).
 */
export const getUserStatus = async (userId) => {
  const pool = await poolPromise;
  const result = await pool.request()
    .input('userId', sql.Numeric(18, 0), userId)
    .query(`
      SELECT UserID, UserName, LoginName, EmailID, Status
      FROM   SD_User_Master
      WHERE  UserID = @userId
    `);
  return result.recordset[0] ?? null;
};

/**
 * Block a user: set Status = 0 and close all their sessions.
 */
export const blockUser = async (userId) => {
  const pool = await poolPromise;
  await pool.request()
    .input('userId', sql.Numeric(18, 0), userId)
    .query(`UPDATE SD_User_Master SET Status = 0 WHERE UserID = @userId`);
  await closeUserSessions(userId);
};

/**
 * Unblock a user: set Status = 1.
 */
export const unblockUser = async (userId) => {
  const pool = await poolPromise;
  await pool.request()
    .input('userId', sql.Numeric(18, 0), userId)
    .query(`UPDATE SD_User_Master SET Status = 1 WHERE UserID = @userId`);
};

/**
 * List users with optional role filter — used by Admin screen.
 */
export const listUsersByRole = async ({ role, orgId, page = 1, limit = 20 }) => {
  const pool = await poolPromise;
  const offset = (page - 1) * limit;

  const request = pool.request()
    .input('limit',  sql.Int, limit)
    .input('offset', sql.Int, offset);

  let whereClause = 'WHERE 1=1';
  if (role) {
    request.input('role', sql.VarChar(50), role);
    whereClause += ' AND UserRole = @role';
  }
  if (orgId) {
    request.input('orgId', sql.Numeric(18, 0), orgId);
    whereClause += ' AND Org_ID = @orgId';
  }

  const result = await request.query(`
    SELECT UserID, UserName, LoginName, EmailID, UserRole, Status, Org_ID
    FROM   SD_User_Master
    ${whereClause}
    ORDER BY UserName
    OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
  `);

  const countResult = await pool.request().query(`
    SELECT COUNT(*) AS total FROM SD_User_Master ${whereClause.replace('@role', `'${role || ''}'`).replace('@orgId', orgId || 'NULL')}
  `);

  return {
    data:  result.recordset,
    total: countResult.recordset[0]?.total ?? 0,
  };
};
