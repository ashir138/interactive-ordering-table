import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(req, "OWNER", "MANAGER", "WAITER", "CASHIER");
  if (isAuthError(auth)) return auth;

  const bill = await prisma.bill.findFirst({
    where: { id: params.id, table: { outlet: { restaurantId: auth.restaurantId } } },
    include: { payments: { select: { amount: true } } },
  });
  if (!bill) return fail("Bill not found", [], 404);
  if (bill.status === "PAID") return fail("Bill is already paid", [], 400);

  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const { amount, method, reference } = body as { amount?: number; method?: string; reference?: string };

  if (!amount || typeof amount !== "number" || amount <= 0) return fail("amount must be a positive number");
  if (!method || !["CASH", "CARD", "OTHER"].includes(method.toUpperCase())) return fail("method must be CASH, CARD, or OTHER");

  const payment = await prisma.$transaction(async (tx) => {
    const p = await tx.payment.create({
      data: {
        billId: params.id,
        amount: Math.round(amount * 100) / 100,
        method: method.toUpperCase() as "CASH" | "CARD" | "OTHER",
        reference: reference || null,
      },
    });

    // Check if bill is fully paid
    const totalPaid = bill.payments.reduce((s, pay) => s + pay.amount, 0) + amount;
    if (totalPaid >= bill.totalAmount) {
      await tx.bill.update({ where: { id: params.id }, data: { status: "PAID", closedAt: new Date() } });
    }

    return p;
  });

  return ok(payment, 201);
}
