import crypto from 'crypto';
import { verifyAccessToken } from '../services/token.service.js';
import { poolPromise } from '../config/dbConnections.js';
import sql from 'mssql';

/**
 * Check that the session token is still active in Mobile_User_Session.
 * Returns true if active, false if closed/not found.
 */
const isSessionActive = async (token) => {
  try {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex').slice(0, 64);
    const pool      = await poolPromise;
    const result    = await pool.request()
      .input('sessionToken', sql.VarChar(255), tokenHash)
      .query(`
        SELECT TOP 1 isActive
        FROM   Mobile_User_Session
        WHERE  sessionToken = @sessionToken
      `);
    // If no row found — legacy token before session tracking was added, allow it
    if (!result.recordset.length) return true;
    return result.recordset[0].isActive === true || result.recordset[0].isActive === 1;
  } catch {
    // DB error — fail open so a DB blip doesn't log everyone out
    return true;
  }
};

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Authorization token missing or malformed' });
    }

    const token   = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    // Session still active? (covers force-logout when new device takes over)
    const active = await isSessionActive(token);
    if (!active) {
      return res.status(401).json({
        success: false,
        code:    'SESSION_EXPIRED',
        message: 'Your session has ended. Please log in again.',
      });
    }

    req.user = {
      userId:   decoded.userId,
      role:     decoded.role,
      username: decoded.username,
      email:    decoded.email,
      empCode:  decoded.empCode,
      orgId:    decoded.orgId,
    };

    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Unauthorized: invalid or expired token' });
  }
};

export default authMiddleware;
