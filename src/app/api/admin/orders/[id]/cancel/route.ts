// Cancel an order — PENDING or CONFIRMED only.
// Emits cancellation event to the customer table via Socket.io.

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";
import { getIO, rooms } from "@/lib/socket-server";
import { CANCELLABLE_STATUSES } from "@/types";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const auth = requireRole(req, "OWNER", "MANAGER", "KITCHEN_STAFF", "WAITER");
  if (isAuthError(auth)) return auth;

  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: { outlet: { select: { restaurantId: true } } },
  });

  if (!order) return fail("Order not found", [], 404);
  if (order.outlet.restaurantId !== auth.restaurantId) return fail("Not found", [], 404);

  if (!CANCELLABLE_STATUSES.includes(order.status as typeof CANCELLABLE_STATUSES[number])) {
    return fail(`Cannot cancel an order in ${order.status} status`, [], 400);
  }

  const updated = await prisma.order.update({
    where: { id: params.id },
    data: { status: "CANCELLED" },
    select: { id: true, status: true, orderNumber: true, tableId: true },
  });

  const restaurantId = order.outlet.restaurantId;

  try {
    const io = getIO();
    io.to(rooms.kitchen(restaurantId)).emit("order-cancelled", { orderId: params.id, orderNumber: order.orderNumber });
    io.to(rooms.admin(restaurantId)).emit("order-cancelled", { orderId: params.id });
    if (order.tableId) {
      io.to(rooms.table(restaurantId, order.tableId)).emit("order-status-update", {
        orderId: params.id,
        status: "CANCELLED",
      });
    }
  } catch { /* graceful degradation */ }

  return ok({ id: updated.id, status: updated.status, orderNumber: updated.orderNumber });
}
