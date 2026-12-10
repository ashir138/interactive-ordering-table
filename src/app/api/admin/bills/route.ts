// Billing — list and create bills.

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireRole(req, "OWNER", "MANAGER", "WAITER", "CASHIER");
  if (isAuthError(auth)) return auth;

  const { searchParams } = new URL(req.url);
  const statusParam = searchParams.get("status");
  const today = searchParams.get("today") === "true";
  const tableId = searchParams.get("tableId");

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const bills = await prisma.bill.findMany({
    where: {
      table: { outlet: { restaurantId: auth.restaurantId } },
      ...(statusParam && { status: statusParam as "OPEN" | "CLOSED" | "PAID" }),
      ...(today && { createdAt: { gte: todayStart } }),
      ...(tableId && { tableId }),
    },
    include: {
      table: { select: { number: true, label: true } },
      payments: { select: { id: true, amount: true, method: true, createdAt: true } },
      orders: { select: { id: true, orderNumber: true, totalPrice: true, status: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return ok(bills);
}

export async function POST(req: NextRequest) {
  const auth = requireRole(req, "OWNER", "MANAGER", "WAITER", "CASHIER");
  if (isAuthError(auth)) return auth;

  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const { tableId, orderIds, discountAmount = 0 } = body as {
    tableId?: string;
    orderIds?: string[];
    discountAmount?: number;
  };

  if (!tableId) return fail("tableId is required");

  // Verify table belongs to this restaurant
  const table = await prisma.table.findFirst({
    where: { id: tableId, outlet: { restaurantId: auth.restaurantId } },
    include: { outlet: { include: { restaurant: { select: { taxRate: true } } } } },
  });
  if (!table) return fail("Table not found", [], 404);

  // Get unbilled orders for this table
  const ordersWhere = {
    tableId,
    billId: null,
    ...(orderIds && orderIds.length > 0 ? { id: { in: orderIds } } : {}),
  };

  const orders = await prisma.order.findMany({
    where: ordersWhere,
    select: { id: true, totalPrice: true, status: true },
  });

  if (orders.length === 0) return fail("No unbilled orders found for this table", [], 400);

  const subtotal = Math.round(orders.reduce((s, o) => s + o.totalPrice, 0) * 100) / 100;
  const taxRate = table.outlet.restaurant.taxRate ?? 0;
  const taxAmount = Math.round(subtotal * taxRate * 100) / 100;
  const discount = Math.max(0, discountAmount as number);
  const totalAmount = Math.round((subtotal + taxAmount - discount) * 100) / 100;

  const bill = await prisma.$transaction(async (tx) => {
    const b = await tx.bill.create({
      data: {
        tableId,
        subtotal,
        taxAmount,
        discountAmount: discount,
        totalAmount,
        status: "OPEN",
      },
    });
    // Link orders to bill
    await tx.order.updateMany({
      where: { id: { in: orders.map((o) => o.id) } },
      data: { billId: b.id },
    });
    return b;
  });

  const created = await prisma.bill.findUnique({
    where: { id: bill.id },
    include: {
      table: { select: { number: true, label: true } },
      payments: true,
      orders: { select: { id: true, orderNumber: true, totalPrice: true, status: true } },
    },
  });

  return ok(created, 201);
}
