import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const tables = await prisma.table.findMany({
    where: { outlet: { restaurantId: auth.restaurantId } },
    orderBy: { number: "asc" },
    include: { _count: { select: { orders: true } } },
  });

  return ok(tables);
}

export async function POST(req: NextRequest) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const { number, label, capacity } = body as Record<string, unknown>;

  if (!number || typeof number !== "number" || !Number.isInteger(number) || number < 1)
    return fail("Table number must be a positive integer");

  const outlet = await prisma.outlet.findFirst({
    where: { restaurantId: auth.restaurantId, isActive: true },
    select: { id: true },
  });
  if (!outlet) return fail("No active outlet found", [], 400);

  const existing = await prisma.table.findFirst({
    where: { outletId: outlet.id, number: number as number },
  });
  if (existing) return fail(`Table ${number} already exists`, [], 409);

  const table = await prisma.table.create({
    data: {
      outletId: outlet.id,
      number: number as number,
      label: typeof label === "string" ? label.trim() || null : null,
      capacity: typeof capacity === "number" ? capacity : 4,
    },
  });

  return ok(table, 201);
}
