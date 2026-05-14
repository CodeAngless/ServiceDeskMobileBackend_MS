import crypto from "crypto";
import dotenv from "dotenv";

dotenv.config();

const length = 32 + 16;
const { SECRET, SECRETLIC, DIGEST, ALGORITHM, INPUTENCODING, OUTPUTENCODING } =
  process.env;

/**
 * Fixed salt 
 */
const SALT = Buffer.from([
  0x49, 0x76, 0x61, 0x6e, 0x20, 0x4d, 0x65, 0x64, 0x76, 0x65, 0x64, 0x65, 0x76,
]);

/**
 * Generate AES key & IV (PBKDF2)
 */
const keyIV = crypto.pbkdf2Sync(SECRET, SALT, 1000, length, DIGEST);

const key = keyIV.slice(0, 32);
const iv = keyIV.slice(32, 48);
/**
 * Encrypt text
 */
const encrypt = (plainText) => {
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  let encrypted = cipher.update(plainText, INPUTENCODING, OUTPUTENCODING);
  encrypted += cipher.final(OUTPUTENCODING);

  return encrypted;
};

/**
 * Decrypt text
 */
const decrypt = (cipherText) => {
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);

  let decrypted = decipher.update(cipherText, OUTPUTENCODING, INPUTENCODING);
  decrypted += decipher.final(INPUTENCODING);

  return decrypted;
};

export default {
  encrypt,
  decrypt,
};