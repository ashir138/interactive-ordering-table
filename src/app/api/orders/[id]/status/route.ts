// Advance order status — called by kitchen staff.
// Uses CUIDs (new schema). Emits to restaurant-scoped Socket.io rooms.

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { STATUS_SEQUENCE } from "@/types";
import { getIO, rooms } from "@/lib/socket-server";
import { requireRole, isAuthError } from "@/lib/route-auth";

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
  if (order.status === "SERVED") return fail("Order is already served", [], 400);
  if (order.status === "CANCELLED") return fail("Order is cancelled", [], 400);

  const idx = STATUS_SEQUENCE.indexOf(order.status as typeof STATUS_SEQUENCE[number]);
  if (idx === -1 || idx >= STATUS_SEQUENCE.length - 1) return fail("Cannot advance this order", [], 400);
  const nextStatus = STATUS_SEQUENCE[idx + 1];

  const updated = await prisma.order.update({
    where: { id: params.id },
    data: { status: nextStatus },
    select: { id: true, status: true, tableId: true, orderNumber: true },
  });

  const restaurantId = order.outlet.restaurantId;

  try {
    const io = getIO();
    io.to(rooms.kitchen(restaurantId)).emit("order-advance", { orderId: params.id, status: nextStatus });
    io.to(rooms.admin(restaurantId)).emit("order-advance", { orderId: params.id, status: nextStatus });
    if (order.tableId) {
      io.to(rooms.table(restaurantId, order.tableId)).emit("order-status-update", {
        orderId: params.id,
        status: nextStatus,
      });
    }
  } catch { /* graceful degradation */ }

  return ok({ id: updated.id, status: updated.status, orderNumber: updated.orderNumber });
}
