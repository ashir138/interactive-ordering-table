import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(req, "OWNER", "MANAGER", "WAITER", "CASHIER");
  if (isAuthError(auth)) return auth;

  const bill = await prisma.bill.findFirst({
    where: { id: params.id, table: { outlet: { restaurantId: auth.restaurantId } } },
  });
  if (!bill) return fail("Bill not found", [], 404);
  if (bill.status !== "OPEN") return fail("Only OPEN bills can be closed", [], 400);

  const updated = await prisma.bill.update({
    where: { id: params.id },
    data: { status: "CLOSED", closedAt: new Date() },
  });

  return ok(updated);
}
