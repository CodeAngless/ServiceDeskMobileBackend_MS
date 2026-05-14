import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { createOtp, findValidOtp, incrementOtpAttempts, consumeOtp } from '../db/otp.db.js';
import ApiError from '../utils/ApiError.js';

/** Generate a 6-digit numeric OTP. */
const generateOtpCode = () => String(crypto.randomInt(100_000, 999_999));

// ─── Email ────────────────────────────────────────────────────────────────────

const getTransporter = () =>
  nodemailer.createTransport({
    host:   process.env.EMAIL_HOST   || 'smtp.office365.com',
    port:   parseInt(process.env.EMAIL_PORT || '587', 10),
    secure: process.env.EMAIL_SECURE === 'true',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    tls: { rejectUnauthorized: false },
  });
const sendOtpEmail = async ({ to, otp, purpose, userName }) => {
  const subject = purpose === 'DEVICE_CHANGE'
    ? 'New Device Login — Verification Code'
    : 'Your Service Desk Login Code';

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:32px;border:1px solid #e5e7eb;border-radius:12px">
      <div style="text-align:center;margin-bottom:24px">
        <div style="display:inline-block;background:#0A1F5C;color:#fff;padding:8px 20px;border-radius:8px;font-size:14px;font-weight:700;letter-spacing:1px">
          HITACHI SERVICE DESK
        </div>
      </div>
      <h2 style="color:#111318;margin:0 0 8px">Hi ${userName || 'there'},</h2>
      <p style="color:#5C6478;line-height:1.6;margin:0 0 24px">
        ${purpose === 'DEVICE_CHANGE'
          ? "A new device is trying to log into your account. Use this code to verify it's you."
          : 'Use the code below to complete your login. It expires in 10 minutes.'}
      </p>
      <div style="text-align:center;margin:32px 0">
        <span style="font-size:36px;font-weight:800;letter-spacing:10px;color:#0A1F5C;background:#EFF6FF;padding:16px 28px;border-radius:12px;display:inline-block">
          ${otp}
        </span>
      </div>
      <p style="color:#92400E;font-size:13px;background:#FEF3C7;padding:12px 16px;border-radius:8px;margin:0 0 16px">
        ⚠️ This code expires in <strong>10 minutes</strong>. Do not share it with anyone.
      </p>
      <p style="color:#9CA3AF;font-size:12px;text-align:center;margin:0">
        If you didn't request this, please ignore this email or contact support.
      </p>
    </div>
  `;

  const transporter = getTransporter();
  await transporter.sendMail({
    from:    `"Hitachi Service Desk" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
  });
};

// ─── SMS (SMSCountry) ─────────────────────────────────────────────────────────

/**
 * Send OTP via SMSCountry REST API.
 * POST https://restapi.smscountry.com/v0.1/Accounts/{AccountSID}/SMSes/
 * Auth: Basic (username = AccountSID, password = AuthToken)
 */
const sendOtpSms = async ({ to, otp, purpose }) => {
  const smsUser = process.env.SMS_COUNTRY_USER;
  const smsPass = process.env.SMS_COUNTRY_PASS;
  const sender  = process.env.SMS_COUNTRY_SENDER || 'HITSYS';

  if (!smsUser || !smsPass) {
    console.warn('[OTP SMS] SMSCountry credentials not configured — skipping SMS');
    return;
  }

  // Normalise: strip non-digits, ensure 91 prefix for Indian 10-digit numbers
  let phone = String(to).replace(/\D/g, '');
  if (phone.length === 10) phone = `91${phone}`;

  console.log(`[OTP SMS] Sending to ${phone} via sender ${sender}`);

  const template = process.env.SMS_TEMPLATE || 'Please use the following OTP for verification** Hitachi Systems India Pvt. Ltd.';
  const message  = template.replace('**', otp);

  const credentials = Buffer.from(`${smsUser}:${smsPass}`).toString('base64');

  const payload = {
    Text:               message,
    Number:             phone,
    SenderId:           sender,
    DRNotifyUrl:        'https://www.domainname.com/notifyurl',
    DRNotifyHttpMethod: 'POST',
    Tool:               'API',
  };

  console.log('[OTP SMS] Payload:', JSON.stringify(payload));

  const res = await fetch(
    `https://restapi.smscountry.com/v0.1/Accounts/${smsUser}/SMSes/`,
    {
      method:  'POST',
      headers: {
        Authorization:  `Basic ${credentials}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }
  );

  const responseText = await res.text().catch(() => '');
  if (!res.ok) {
    console.error(`[OTP SMS] SMSCountry error ${res.status}: ${responseText}`);
    throw new Error(`SMS delivery failed: ${res.status}`);
  }

  console.log(`[OTP SMS] Success — status ${res.status}:`, responseText);
};

// ─── Public API ───────────────────────────────────────────────────────────────

const otpService = {
  /**
   * Generate and send OTP via email + SMS.
   * @param {{ userId, email, phone, userName, purpose }} params
   */
  async sendOtp({ userId, email, phone, userName, purpose = 'LOGIN' }) {
    if (!userId || !email) {
      throw new ApiError(400, 'userId and email are required to send OTP');
    }

    const otp = generateOtpCode();
    await createOtp({ userId, email, otp, purpose });

    const emailResult = sendOtpEmail({ to: email, otp, purpose, userName })
      .then(() => console.log(`[OTP Email] Sent to ${email}`))
      .catch(err => console.error('[OTP Email] Failed:', err.message));

    const smsResult = phone
      ? sendOtpSms({ to: phone, otp, purpose })
          .catch(err => console.error('[OTP SMS] Failed:', err.message))
      : Promise.resolve();

    await Promise.allSettled([emailResult, smsResult]);

    // Mask email: j***@example.com
    const [local, domain] = email.split('@');
    const maskedEmail = `${local[0]}***@${domain}`;

    // Mask phone: ******8111
    const maskedPhone = phone
      ? `${'*'.repeat(Math.max(0, String(phone).length - 4))}${String(phone).slice(-4)}`
      : null;

    return { sent: true, email: maskedEmail, phone: maskedPhone };
  },

  /**
   * Verify OTP submitted by the user.
   */
  async verifyOtp({ userId, otp, purpose = 'LOGIN' }) {
    if (!userId || !otp) {
      throw new ApiError(400, 'userId and otp are required');
    }

    const record = await findValidOtp({ userId, purpose });

    if (!record) {
      throw new ApiError(400, 'OTP expired or not found. Please request a new one.');
    }

    const locked = await incrementOtpAttempts(record.id);
    if (locked) {
      throw new ApiError(429, 'Too many incorrect attempts. Please request a new OTP.');
    }

    if (record.otp !== String(otp)) {
      throw new ApiError(400, 'Incorrect OTP. Please try again.');
    }

    await consumeOtp(record.id);
    return true;
  },
};

export default otpService;
