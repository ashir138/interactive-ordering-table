import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

const BILL_INCLUDE = {
  table: { select: { number: true, label: true } },
  payments: { orderBy: { createdAt: "asc" as const } },
  orders: {
    select: {
      id: true, orderNumber: true, totalPrice: true, status: true,
      items: { include: { menuItem: { select: { name: true } } } },
    },
  },
} as const;

async function getBill(id: string, restaurantId: string) {
  return prisma.bill.findFirst({
    where: { id, table: { outlet: { restaurantId } } },
    include: BILL_INCLUDE,
  });
}

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(req, "OWNER", "MANAGER", "WAITER", "CASHIER");
  if (isAuthError(auth)) return auth;
  const bill = await getBill(params.id, auth.restaurantId);
  if (!bill) return fail("Bill not found", [], 404);
  return ok(bill);
}
