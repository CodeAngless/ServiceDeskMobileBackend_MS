import authService from '../services/auth.service.js';

const authController = {

  /** POST /auth/login  (also /dashLogin for legacy) */
  async login(req, res, next) {
    try {
      const {
        user, password,
        deviceId, deviceType, deviceName,
      } = req.body;

      const ipAddress = req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;

      const result = await authService.login({
        user, password,
        deviceId, deviceType, deviceName,
        ipAddress,
      });

      if (result.step === 'otp_required') {
        // Don't issue real JWT yet — return temp token for OTP step
        return res.status(200).json({
          success:      true,
          step:         'otp_required',
          userId:       result.userId,
          tempToken:    result.tempToken,
          email:        result.email,
          phone:        result.phone,
          purpose:      result.purpose,
          deviceStatus: result.deviceStatus,
          message:      'OTP sent to your registered email and mobile.',
        });
      }

      // Known device — login complete
      return res.status(200).json({
        success:      true,
        step:         'complete',
        access_token: result.token,
        details:      result.user,
        message:      'Login successful',
      });
    } catch (err) {
      next(err);
    }
  },

  /** POST /auth/verify-otp */
  async verifyOtp(req, res, next) {
    try {
      const {
        userId, otp, purpose,
        deviceId, deviceType, deviceName,
      } = req.body;

      const ipAddress = req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;

      const result = await authService.verifyOtpAndLogin({
        userId: Number(userId),
        otp,
        purpose,
        deviceId, deviceType, deviceName,
        ipAddress,
      });

      return res.status(200).json({
        success:      true,
        step:         'complete',
        access_token: result.token,
        details:      result.user,
        message:      'OTP verified. Login successful.',
      });
    } catch (err) {
      next(err);
    }
  },

  /** POST /auth/resend-otp */
  async resendOtp(req, res, next) {
    try {
      const { userId, purpose } = req.body;
      if (!userId) return res.status(400).json({ success: false, message: 'userId is required' });

      // Look up user to get current email + phone from DB
      const userService = await import('../services/user.service.js').then(m => m.default);
      const dbUser = await userService.getUserById(Number(userId));
      if (!dbUser) return res.status(404).json({ success: false, message: 'User not found' });

      const otpService = await import('../services/otp.service.js').then(m => m.default);
      const result = await otpService.sendOtp({
        userId:   dbUser.UserID,
        email:    dbUser.EmailID,
        phone:    dbUser.ContactNo,
        userName: dbUser.UserName,
        purpose:  purpose || 'LOGIN',
      });
      return res.status(200).json({ success: true, email: result.email, phone: result.phone, message: 'OTP resent.' });
    } catch (err) {
      next(err);
    }
  },

  /** GET /auth/session — lightweight session validity check (requires auth middleware) */
  async sessionCheck(req, res) {
    return res.status(200).json({ success: true, userId: req.user.userId });
  },

  /** POST /auth/logout */
  async logout(req, res, next) {
    try {
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
      await authService.logout(token);
      return res.status(200).json({ success: true, message: 'Logged out successfully.' });
    } catch (err) {
      next(err);
    }
  },

};

export default authController;
