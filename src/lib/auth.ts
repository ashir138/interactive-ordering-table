// Server-only auth utilities — Node.js runtime ONLY (not Edge-compatible).
// bcrypt for password hashing, jsonwebtoken for JWT sign/verify.
// For Edge-compatible JWT verification (middleware), use src/lib/jwt-edge.ts.

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { AuthPayload } from "@/types";

const BCRYPT_ROUNDS = 12;
const JWT_EXPIRY = "24h";
export const AUTH_COOKIE = "auth_token";

function getSecret(): string {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET environment variable is not set");
  return s;
}

// ─── Password ─────────────────────────────────────────────────────────────

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// ─── JWT ──────────────────────────────────────────────────────────────────

export function signJWT(payload: AuthPayload): string {
  return jwt.sign(payload, getSecret(), { expiresIn: JWT_EXPIRY });
}

export function verifyJWT(token: string): AuthPayload | null {
  try {
    const decoded = jwt.verify(token, getSecret()) as AuthPayload & {
      iat: number;
      exp: number;
    };
    return {
      userId: decoded.userId,
      restaurantId: decoded.restaurantId,
      restaurantSlug: decoded.restaurantSlug,
      role: decoded.role,
    };
  } catch {
    return null;
  }
}

// ─── Cookie helpers ───────────────────────────────────────────────────────

export function authCookieOptions(maxAge = 60 * 60 * 24) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge,
  };
}
