import userService from "./user.service.js";
import { generateAccessToken } from "./token.service.js";
import cryptoService from "./crypto.service.js";
import otpService from "./otp.service.js";
import deviceService from "./device.service.js";
import ApiError from "../utils/ApiError.js";
import crypto from "crypto";

const authService = {
  /**
   * Step 1 — validate credentials and decide whether to:
   *   a) complete login immediately (known device)
   *   b) trigger OTP and require verification (new / first device)
   *
   * Returns:
   *   { step: 'complete', token, user }       — login done, JWT issued
   *   { step: 'otp_required', tempToken, email, purpose }
   */
  async login({ user, password, deviceId, deviceType, deviceName, ipAddress }) {
    if (!user || !password) {
      throw new ApiError(401, "Username and password are required");
    }

    const dbUser = await userService.getUserByLogin(user);
    if (!dbUser) throw new ApiError(401, "Invalid credentials");

    // Block check (Status=0 means blocked)
    if (dbUser.Status === 0) {
      throw new ApiError(403, "Your account has been blocked. Please contact your administrator.");
    }

    // Password check
    const encrypted = cryptoService.encrypt(password);
    if (encrypted !== dbUser.Pass) {
      throw new ApiError(401, "Invalid credentials");
    }

    // Device check
    const deviceCheck = await deviceService.checkDevice(dbUser.UserID, deviceId);

    if (deviceCheck.status === 'known') {
      // Trusted device — issue token immediately
      const token = generateAccessToken({
        userId:  dbUser.UserID,
        username: dbUser.LoginName,
        role:    dbUser.UserRole,
        email:   dbUser.EmailID,
        empCode: dbUser.EmpID,
        orgId:   dbUser.Org_ID,
      });

      // Record session
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex').slice(0, 64);
      await deviceService.recordLogin({
        userId:       dbUser.UserID,
        deviceId,
        sessionToken: tokenHash,
        ipAddress,
      });

      return {
        step: 'complete',
        token,
        user: buildUserPayload(dbUser),
      };
    }

    // New or first device — send OTP
    const purpose = deviceCheck.status === 'first' ? 'LOGIN' : 'DEVICE_CHANGE';
    const otpResult = await otpService.sendOtp({
      userId:   dbUser.UserID,
      email:    dbUser.EmailID,
      phone:    dbUser.ContactNo,
      userName: dbUser.UserName,
      purpose,
    });

    // Issue a short-lived temp token (no role, used only to carry userId to verify-otp)
    const tempToken = generateAccessToken({
      userId:  dbUser.UserID,
      email:   dbUser.EmailID,
      temp:    true,
    });

    return {
      step:         'otp_required',
      userId:       dbUser.UserID,
      tempToken,
      email:        otpResult.email,
      phone:        otpResult.phone,
      purpose,
      deviceStatus: deviceCheck.status,
    };
  },

  /**
   * Step 2 — verify OTP and, on success:
   *   - bind the device as primary
   *   - issue the real JWT
   */
  async verifyOtpAndLogin({ userId, otp, purpose, deviceId, deviceType, deviceName, ipAddress }) {
    if (!userId || !otp) throw new ApiError(400, 'userId and otp are required');

    await otpService.verifyOtp({ userId, otp, purpose: purpose || 'LOGIN' });

    const dbUser = await userService.getUserById(userId);
    if (!dbUser) throw new ApiError(404, 'User not found');

    if (deviceId) {
      // Close ALL existing sessions before binding new device — enforces one-device-per-user
      await deviceService.forceLogoutAll(userId);
      await deviceService.bindDevice(userId, { deviceId, deviceType, deviceName });
    }

    const token = generateAccessToken({
      userId:   dbUser.UserID,
      username: dbUser.LoginName,
      role:     dbUser.UserRole,
      email:    dbUser.EmailID,
      empCode:  dbUser.EmpID,
      orgId:    dbUser.Org_ID,
    });

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex').slice(0, 64);
    await deviceService.recordLogin({
      userId,
      deviceId,
      sessionToken: tokenHash,
      ipAddress,
    });

    return {
      token,
      user: buildUserPayload(dbUser),
    };
  },

  /** Logout — close the session for the given token. */
  async logout(token) {
    if (!token) return;
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex').slice(0, 64);
    await deviceService.logout(tokenHash);
  },
};

function buildUserPayload(dbUser) {
  return {
    UserName:  dbUser.UserName,
    LoginName: dbUser.LoginName,
    UserID:    dbUser.UserID,
    UserRole:  dbUser.UserRole,
    UserType:  dbUser.UserType,
    OrgID:     dbUser.Org_ID,
    EmailID:   dbUser.EmailID,
    ContactNo: dbUser.ContactNo,
    IsActive:  dbUser.Status === 1,
  };
}

export default authService;
