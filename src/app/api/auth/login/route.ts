import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, signJWT, authCookieOptions, AUTH_COOKIE } from "@/lib/auth";
import { fail } from "@/lib/api-response";
import { KITCHEN_ROLES } from "@/lib/permissions";
import type { UserRole } from "@/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("Invalid JSON body");
  }

  const { email, password } = body as Record<string, unknown>;
  const errors: string[] = [];

  if (!email || typeof email !== "string" || !email.trim())
    errors.push("Email is required");

  if (!password || typeof password !== "string" || !password)
    errors.push("Password is required");

  if (errors.length) return fail("Validation failed", errors);

  const cleanEmail = (email as string).trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: cleanEmail },
    include: { restaurant: { select: { id: true, name: true, slug: true } } },
  });

  // Always run bcrypt — prevents timing-based user enumeration.
  // The dummy hash is a real bcrypt hash of a random string so compare() runs the full algorithm.
  const DUMMY_HASH = "$2a$12$6iy4Hj7zQ5LJ4RxHIpUKOuWvjGfaLH3mQwKqEiXVRosdHe3TfXfUS";
  const passwordMatch = user
    ? await verifyPassword(password as string, user.passwordHash)
    : await verifyPassword(password as string, DUMMY_HASH).then(() => false);

  if (!user || !passwordMatch) {
    return fail("Invalid email or password", [], 401);
  }

  if (!user.isActive) {
    return fail("Your account has been deactivated. Contact the restaurant owner.", [], 403);
  }

  const { restaurant } = user;
  const token = signJWT({
    userId: user.id,
    restaurantId: restaurant.id,
    restaurantSlug: restaurant.slug,
    role: user.role,
  });

  // Kitchen-only staff go to kitchen; everyone else goes to admin
  const isKitchenOnly = KITCHEN_ROLES.includes(user.role as UserRole) &&
    !["OWNER", "MANAGER"].includes(user.role);
  const redirectTo = isKitchenOnly
    ? `/${restaurant.slug}/kitchen`
    : `/${restaurant.slug}/admin`;

  const response = NextResponse.json({
    success: true,
    data: {
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      restaurant: { id: restaurant.id, name: restaurant.name, slug: restaurant.slug },
      redirectTo,
    },
  });

  response.cookies.set(AUTH_COOKIE, token, authCookieOptions());
  return response;
}
