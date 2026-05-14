import userRepository from '../repositories/user.repository.js';
import ApiError from '../utils/ApiError.js';

const userService = {
  /**
   * Get user by login name (username / email)
   */
  async getUserById(userId) {
    if (!userId) throw new ApiError(400, 'userId is required');
    return userRepository.getUserById(userId);
  },

  async getUserByLogin(loginName) {
    if (!loginName) {
      throw new ApiError(400, 'Login name is required');
    }

    const user = await userRepository.getUserByLogin(loginName);

    return user; // can be null → handled in auth.service
  },

  /**
   * Optional: Validate if user account is active
   * (future-ready, industry practice)
   */
  validateUserStatus(user) {
    if (!user) {
      throw new ApiError(401, 'Invalid credentials');
    }

    if (user.IsActive === 0) {
      throw new ApiError(403, 'User account is inactive');
    }

    return true;
  },

  /**
   * Optional: Check if MFA is enabled
   */
  isMfaEnabled(user) {
    return user?.ISMfa === 1;
  }
};

export default userService;
