import { poolPromise, sql } from '../config/dbConnections.js';

const logService = async ({ userId, action, source, endpoint }) => {
    const pool = await poolPromise;
  await pool.query(`
    INSERT INTO API_Logs
    (UserId, Action, Source, Endpoint, CreatedAt)
    VALUES (?, ?, ?, ?, GETDATE())
  `, [userId, action, source, endpoint]);
};

export default logService;
