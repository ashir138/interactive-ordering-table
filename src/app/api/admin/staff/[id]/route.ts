import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";
import { hashPassword } from "@/lib/auth";
import type { UserRole } from "@/types";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const member = await prisma.user.findFirst({
    where: { id: params.id, restaurantId: auth.restaurantId },
    select: { id: true, role: true, isActive: true },
  });
  if (!member) return fail("Staff member not found", [], 404);

  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const u = body as Record<string, unknown>;

  // Cannot edit your own role
  if (params.id === auth.userId && u.role !== undefined && u.role !== auth.role) {
    return fail("You cannot change your own role", [], 403);
  }

  // Manager cannot set role to OWNER
  if (auth.role === "MANAGER" && u.role === "OWNER") {
    return fail("Managers cannot assign the Owner role", [], 403);
  }

  // Cannot deactivate the last active Owner
  if (u.isActive === false && member.role === "OWNER") {
    const ownerCount = await prisma.user.count({
      where: { restaurantId: auth.restaurantId, role: "OWNER", isActive: true },
    });
    if (ownerCount <= 1) return fail("Cannot deactivate the last active Owner", [], 400);
  }

  const updateData: Record<string, unknown> = {};
  if (typeof u.name === "string") updateData.name = u.name.trim();
  if (typeof u.role === "string" && ["OWNER", "MANAGER", "KITCHEN_STAFF", "WAITER", "CASHIER"].includes(u.role))
    updateData.role = u.role as UserRole;
  if (typeof u.isActive === "boolean") updateData.isActive = u.isActive;
  if (typeof u.password === "string" && u.password.length >= 8)
    updateData.passwordHash = await hashPassword(u.password);

  const updated = await prisma.user.update({
    where: { id: params.id },
    data: updateData,
    select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
  });

  return ok(updated);
}
