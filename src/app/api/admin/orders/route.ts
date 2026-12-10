// List orders for the authenticated user's restaurant.
// Used by kitchen board (today=true) and admin orders page.

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

const ORDER_INCLUDE = {
  items: {
    include: {
      menuItem: { select: { id: true, name: true } },
      modifiers: {
        include: { modifier: { select: { id: true, name: true, priceAdjustment: true } } },
      },
    },
    orderBy: { createdAt: "asc" as const },
  },
  table: { select: { id: true, number: true, label: true } },
} as const;

export async function GET(req: NextRequest) {
  const auth = requireRole(req, "OWNER", "MANAGER", "KITCHEN_STAFF", "WAITER", "CASHIER");
  if (isAuthError(auth)) return auth;

  const { searchParams } = new URL(req.url);
  const today = searchParams.get("today") === "true";
  const statusParam = searchParams.get("status");

  const VALID_STATUSES = new Set(["PENDING", "CONFIRMED", "PREPARING", "READY", "SERVED", "CANCELLED"]);

  const where: Record<string, unknown> = {
    outlet: { restaurantId: auth.restaurantId },
  };

  if (today) {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    where.createdAt = { gte: startOfDay };
  }

  if (statusParam) {
    const statuses = statusParam
      .split(",")
      .map((s) => s.trim().toUpperCase())
      .filter((s) => VALID_STATUSES.has(s));
    if (statuses.length > 0) where.status = { in: statuses };
  }

  const orders = await prisma.order.findMany({
    where,
    include: ORDER_INCLUDE,
    orderBy: { createdAt: "desc" },
  });

  return ok(orders);
}
