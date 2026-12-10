import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

async function getTable(id: string, restaurantId: string) {
  return prisma.table.findFirst({
    where: { id, outlet: { restaurantId } },
  });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const table = await getTable(params.id, auth.restaurantId);
  if (!table) return fail("Table not found", [], 404);

  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const u = body as Record<string, unknown>;

  const updated = await prisma.table.update({
    where: { id: params.id },
    data: {
      ...(typeof u.label === "string" && { label: u.label.trim() || null }),
      ...(u.label === null && { label: null }),
      ...(typeof u.capacity === "number" && { capacity: u.capacity }),
      ...(typeof u.isActive === "boolean" && { isActive: u.isActive }),
    },
  });

  return ok(updated);
}
