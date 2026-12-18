import crypto from "crypto";
import jwt from "jsonwebtoken";
import { config } from "./config.js";

export const minor = {
  toMinor(value) {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return null;
    const minor = Math.round(n * 100);
    return minor > 0 && Number.isSafeInteger(minor) ? minor : null;
  },
  toMajor(amount) { return amount / 100; }
};

export function dateOnly(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return null;
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(d.valueOf()) || d.toISOString().slice(0, 10) !== value ? null : value;
}

export function monthKey(value) {
  if (!/^\d{4}-\d{2}$/.test(value || "")) return null;
  const month = Number(value.slice(5));
  return month >= 1 && month <= 12 ? value : null;
}

export function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

export function verifyToken(token) {
  return jwt.verify(token, config.jwtSecret);
}


export function cookieOptions() {
  return {
    httpOnly: true,
    secure: config.nodeEnv === "production",
    sameSite: config.nodeEnv === "production" ? "none" : "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000
  };
}


export function fingerprint({ date, type, amountMinor, categoryId, description }) {
  return crypto.createHash("sha256").update([date, type, amountMinor, categoryId, description.trim().toLowerCase()].join("|")).digest("hex");
}

export function error(res, status, message, errors) {
  return res.status(status).json({ success: false, message, ...(errors ? { errors } : {}) });
}
