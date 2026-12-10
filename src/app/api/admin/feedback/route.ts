// Feedback ledger for admin — returns chain scoped to the restaurant.

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  try {
    const feedbacks = await prisma.feedback.findMany({
      where: { restaurantId: auth.restaurantId },
      orderBy: { createdAt: "asc" },
      include: {
        order: { select: { orderNumber: true, totalPrice: true } },
      },
    });
    return ok(feedbacks);
  } catch (err) {
    console.error("[/api/admin/feedback] error:", err);
    return fail("Failed to load feedback", [], 500);
  }
}
