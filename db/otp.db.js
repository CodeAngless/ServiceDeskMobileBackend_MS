import sql from 'mssql';
import { poolPromise } from '../config/dbConnections.js';

const OTP_TTL_MINUTES = 10;
const MAX_ATTEMPTS    = 5;

/**
 * Insert a new OTP record (invalidates any previous unused OTPs for same user+purpose).
 */
export const createOtp = async ({ userId, email, otp, purpose = 'LOGIN' }) => {
  const pool = await poolPromise;

  // Invalidate previous unused OTPs for this user+purpose
  await pool.request()
    .input('userId',  sql.Numeric(18, 0), userId)
    .input('purpose', sql.VarChar(20),    purpose)
    .query(`
      UPDATE Mobile_OTP
      SET    usedAt = GETDATE()
      WHERE  userId  = @userId
        AND  purpose = @purpose
        AND  usedAt  IS NULL
        AND  expiresAt > GETDATE()
    `);

  await pool.request()
    .input('userId',    sql.Numeric(18, 0), userId)
    .input('email',     sql.VarChar(100),   email)
    .input('otp',       sql.VarChar(6),     otp)
    .input('purpose',   sql.VarChar(20),    purpose)
    .input('expiresAt', sql.DateTime,       new Date(Date.now() + OTP_TTL_MINUTES * 60_000))
    .query(`
      INSERT INTO Mobile_OTP (userId, email, otp, purpose, expiresAt)
      VALUES (@userId, @email, @otp, @purpose, @expiresAt)
    `);
};

/**
 * Find a valid (unexpired, unused) OTP for the given user + purpose.
 * Increments attempts on each call.
 */
export const findValidOtp = async ({ userId, purpose = 'LOGIN' }) => {
  const pool = await poolPromise;

  const result = await pool.request()
    .input('userId',  sql.Numeric(18, 0), userId)
    .input('purpose', sql.VarChar(20),    purpose)
    .query(`
      SELECT TOP 1 id, otp, attempts
      FROM   Mobile_OTP
      WHERE  userId    = @userId
        AND  purpose   = @purpose
        AND  usedAt    IS NULL
        AND  expiresAt > GETDATE()
      ORDER BY createdAt DESC
    `);

  return result.recordset[0] ?? null;
};

/**
 * Increment the attempt counter for an OTP row.
 * Returns true if the row is now locked (>= MAX_ATTEMPTS).
 */
export const incrementOtpAttempts = async (id) => {
  const pool = await poolPromise;
  const result = await pool.request()
    .input('id', sql.Int, id)
    .query(`
      UPDATE Mobile_OTP
      SET    attempts = attempts + 1
      OUTPUT INSERTED.attempts
      WHERE  id = @id
    `);
  return (result.recordset[0]?.attempts ?? 0) >= MAX_ATTEMPTS;
};

/**
 * Mark an OTP as used.
 */
export const consumeOtp = async (id) => {
  const pool = await poolPromise;
  await pool.request()
    .input('id', sql.Int, id)
    .query(`UPDATE Mobile_OTP SET usedAt = GETDATE() WHERE id = @id`);
};

/**
 * Delete expired / old OTP rows (housekeeping — call occasionally).
 */
export const cleanupExpiredOtps = async () => {
  const pool = await poolPromise;
  await pool.request().query(`
    DELETE FROM Mobile_OTP
    WHERE expiresAt < DATEADD(HOUR, -24, GETDATE())
  `);
};
