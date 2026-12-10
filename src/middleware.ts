// Auth middleware for protected routes.
// Runs on the Next.js Edge runtime — only uses Web Crypto (no Node.js built-ins).
//
// Protected route patterns:
//   /{slug}/admin/*   → OWNER or MANAGER
//   /{slug}/kitchen   → OWNER, MANAGER, KITCHEN_STAFF, WAITER
//
// Flow:
//   1. Extract first two path segments: [slug, section]
//   2. Skip if section is not "admin" or "kitchen"
//   3. Read JWT from "auth_token" httpOnly cookie
//   4. Verify JWT signature and expiry
//   5. Assert JWT restaurantSlug matches URL slug
//   6. Assert role is in allowed set for this section
//   7. Redirect to /login on any failure

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyJWTEdge } from "@/lib/jwt-edge";

const AUTH_COOKIE = "auth_token";
const ADMIN_ROLES = ["OWNER", "MANAGER"];
const KITCHEN_ROLES = ["OWNER", "MANAGER", "KITCHEN_STAFF", "WAITER"];

// Top-level path segments that are never restaurant slugs
const NON_SLUG_SEGMENTS = new Set([
  "api",
  "login",
  "register",
  "_next",
  "assets",
  "public",
  "favicon.ico",
]);

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const segments = pathname.split("/").filter(Boolean);
  if (segments.length < 2) return NextResponse.next();

  const [slug, section] = segments;

  if (NON_SLUG_SEGMENTS.has(slug)) return NextResponse.next();
  if (section !== "admin" && section !== "kitchen") return NextResponse.next();

  const allowedRoles = section === "admin" ? ADMIN_ROLES : KITCHEN_ROLES;

  const loginUrl = new URL(
    `/login?from=${encodeURIComponent(pathname)}`,
    request.url,
  );

  const token = request.cookies.get(AUTH_COOKIE)?.value;
  if (!token) return NextResponse.redirect(loginUrl);

  const payload = await verifyJWTEdge(token);

  if (!payload) {
    const res = NextResponse.redirect(loginUrl);
    res.cookies.set(AUTH_COOKIE, "", { maxAge: 0, path: "/" });
    return res;
  }

  // JWT must belong to the restaurant in the URL
  if (payload.restaurantSlug !== slug) {
    return NextResponse.redirect(loginUrl);
  }

  // Role check
  if (!allowedRoles.includes(payload.role)) {
    // Kitchen-only staff trying to reach admin → send to their kitchen
    if (section === "admin" && KITCHEN_ROLES.includes(payload.role)) {
      return NextResponse.redirect(
        new URL(`/${slug}/kitchen`, request.url),
      );
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
