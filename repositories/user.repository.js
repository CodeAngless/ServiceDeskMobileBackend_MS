import { getUser, getUserById as getUserByIdDb } from '../db/user.db.js';

const userRepository = {
  async getUserByLogin(loginName) {
    const result = await getUser(loginName);
    return result?.recordset?.[0] || null;
  },

  async getUserById(userId) {
    const result = await getUserByIdDb(userId);
    return result?.recordset?.[0] || null;
  },
};

export default userRepository;
