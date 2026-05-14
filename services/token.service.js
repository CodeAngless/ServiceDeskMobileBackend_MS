import jwt from 'jsonwebtoken';
import { config } from 'dotenv';

config();

const {
  ACCESS_TOKEN_SECRET,
  REF_TOKEN_SECRET,
  ACCESS_TOKEN_EXPIRY,
  REF_TOKEN_EXPIRY,
} = process.env;

const commonOptions = {
  issuer: 'internal-auth-service',
  audience: 'mobile-and-web-clients',
  algorithm: 'HS256',
};

/* 🔐 Generate Access Token */
export const generateAccessToken = (payload) => {
  console.log(payload)
  return jwt.sign(payload, ACCESS_TOKEN_SECRET, {
    ...commonOptions,
    expiresIn: ACCESS_TOKEN_EXPIRY, // e.g. 15m
  });
};

/* 🔁 Generate Refresh Token */
export const generateRefreshToken = (payload) => {
  return jwt.sign(payload, REF_TOKEN_SECRET, {
    ...commonOptions,
    expiresIn: REF_TOKEN_EXPIRY, // e.g. 7d or 30d
  });
};

/* ✅ Verify Access Token */
export const verifyAccessToken = (token) => {
  return jwt.verify(token, ACCESS_TOKEN_SECRET, commonOptions);
};

/* ✅ Verify Refresh Token */
export const verifyRefreshToken = (token) => {
  return jwt.verify(token, REF_TOKEN_SECRET, commonOptions);
};
