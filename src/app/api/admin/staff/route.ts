import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";
import { hashPassword } from "@/lib/auth";
import type { UserRole } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const staff = await prisma.user.findMany({
    where: { restaurantId: auth.restaurantId },
    select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });

  return ok(staff);
}

export async function POST(req: NextRequest) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const { name, email, password, role } = body as Record<string, unknown>;

  const errors: string[] = [];
  if (!name || typeof name !== "string" || !name.trim()) errors.push("Name is required");
  if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.push("Valid email is required");
  if (!password || typeof password !== "string" || password.length < 8) errors.push("Password must be at least 8 characters");
  if (!role || !["OWNER", "MANAGER", "KITCHEN_STAFF", "WAITER", "CASHIER"].includes(role as string)) errors.push("Valid role is required");
  if (errors.length) return fail("Validation failed", errors);

  // Manager cannot create OWNER
  if (auth.role === "MANAGER" && role === "OWNER") return fail("Managers cannot create Owner accounts", [], 403);

  const existing = await prisma.user.findUnique({ where: { email: (email as string).trim().toLowerCase() } });
  if (existing) return fail("An account with this email already exists", [], 409);

  const user = await prisma.user.create({
    data: {
      restaurantId: auth.restaurantId,
      email: (email as string).trim().toLowerCase(),
      passwordHash: await hashPassword(password as string),
      name: (name as string).trim(),
      role: role as UserRole,
    },
    select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
  });

  return ok(user, 201);
}
