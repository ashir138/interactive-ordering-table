// GET a single order — polling fallback when Socket.io is unavailable.
// Public endpoint (no auth) but scoped to the restaurant slug for safety.

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { slug: string; id: string } },
) {
  const order = await prisma.order.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      totalPrice: true,
      updatedAt: true,
      outlet: { select: { restaurant: { select: { slug: true } } } },
    },
  });

  if (!order) return fail("Order not found", [], 404);
  if (order.outlet.restaurant.slug !== params.slug) return fail("Not found", [], 404);

  return ok({ id: order.id, orderNumber: order.orderNumber, status: order.status, totalPrice: order.totalPrice });
}
