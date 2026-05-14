/**
 * generate-encrypted-passwords.js
 *
 * Replicates the exact AES-256-CBC encryption used in:
 *   - frmAddRequester.aspx.cs  (Encrypt method)
 *   - crypto.service.js        (encrypt function)
 *
 * Usage:
 *   node seed/generate-encrypted-passwords.js
 *   node seed/generate-encrypted-passwords.js "MyPassword1"
 */

import crypto from "crypto";

// ── Encryption parameters (must match .env / frmAddRequester) ────────────────
const SECRET = "#PCVISOR@DEVELOPER#";
const SALT = Buffer.from([
  0x49, 0x76, 0x61, 0x6e, 0x20, 0x4d,
  0x65, 0x64, 0x76, 0x65, 0x64, 0x65, 0x76,  // "Ivan Medvedev"
]);
const ITERATIONS   = 1000;
const KEY_IV_LEN   = 32 + 16;   // key=32, iv=16
const DIGEST       = "sha1";
const ALGORITHM    = "aes-256-cbc";
const INPUT_ENC    = "utf16le"; // matches .NET Encoding.Unicode
const OUTPUT_ENC   = "base64";

// ── Derive key + IV once ─────────────────────────────────────────────────────
const keyIV = crypto.pbkdf2Sync(SECRET, SALT, ITERATIONS, KEY_IV_LEN, DIGEST);
const key   = keyIV.slice(0, 32);
const iv    = keyIV.slice(32, 48);

function encrypt(plainText) {
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let enc = cipher.update(plainText, INPUT_ENC, OUTPUT_ENC);
  enc += cipher.final(OUTPUT_ENC);
  return enc;
}

// ── Run ───────────────────────────────────────────────────────────────────────
const customPassword = process.argv[2];

if (customPassword) {
  console.log(`\n  Plain    : ${customPassword}`);
  console.log(`  Encrypted: ${encrypt(customPassword)}\n`);
} else {
  // Print seed password table
  const seedPasswords = [
    { plain: "Tech@1234", label: "Technicians (tech.john, tech.sarah, tech.mike)" },
    { plain: "User@1234", label: "End Users (user.alice, user.bob, user.carol, user.david)" },
    { plain: "Hitachi@123", label: "Test user (from .env.test)" },
  ];

  console.log("\n=== Seed Password Encrypted Values ===\n");
  for (const { plain, label } of seedPasswords) {
    console.log(`  ${label}`);
    console.log(`    Plain    : ${plain}`);
    console.log(`    Encrypted: ${encrypt(plain)}`);
    console.log();
  }
  console.log("Copy the Encrypted values into seed-users.sql if regenerating.\n");
}
