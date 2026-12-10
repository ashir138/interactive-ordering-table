// Auth helper for API route handlers (Node.js runtime only).
// Extracts and verifies the JWT from the auth_token cookie on a request.

import { NextRequest } from "next/server";
import { verifyJWT, AUTH_COOKIE } from "@/lib/auth";
import { fail } from "@/lib/api-response";
import type { AuthPayload, UserRole } from "@/types";

export function getAuth(req: NextRequest): AuthPayload | null {
  const token = req.cookies.get(AUTH_COOKIE)?.value;
  if (!token) return null;
  return verifyJWT(token);
}

export function requireAuth(req: NextRequest): AuthPayload | ReturnType<typeof fail> {
  const payload = getAuth(req);
  if (!payload) return fail("Not authenticated", [], 401);
  return payload;
}

export function requireRole(
  req: NextRequest,
  ...roles: UserRole[]
): AuthPayload | ReturnType<typeof fail> {
  const payload = getAuth(req);
  if (!payload) return fail("Not authenticated", [], 401);
  if (!roles.includes(payload.role)) return fail("Forbidden", [], 403);
  return payload;
}

export function isAuthError(v: unknown): v is ReturnType<typeof fail> {
  return v instanceof Response;
}
