import sql from 'mssql';
import { poolPromise } from '../config/dbConnections.js';

/**
 * Get user by login name
 */
export const getUser = async (loginName) => {
  const pool = await poolPromise;
console.log("login", loginName)
  return pool.request()
    .input('LoginName', sql.VarChar, loginName)
    .query(`
      SELECT
        UserID,
        UserName,
        LoginName,
        Pass,
        UserRole,
        UserType,
        Org_ID,
        EmailID,
        ContactNo,
        EmpID,
        Status
      FROM dbo.SD_User_Master
      WHERE LoginName = @LoginName
    `);
};

/**
 * Get user by UserID (used after OTP verification)
 */
export const getUserById = async (userId) => {
  const pool = await poolPromise;
  return pool.request()
    .input('UserID', sql.Numeric(18, 0), userId)
    .query(`
      SELECT
        UserID,
        UserName,
        LoginName,
        Pass,
        UserRole,
        UserType,
        Org_ID,
        EmailID,
        ContactNo,
        EmpID,
        Status
      FROM dbo.SD_User_Master
      WHERE UserID = @UserID
    `);
}; 