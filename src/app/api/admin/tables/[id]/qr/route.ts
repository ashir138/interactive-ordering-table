import { NextRequest } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const table = await prisma.table.findFirst({
    where: { id: params.id, outlet: { restaurantId: auth.restaurantId } },
    include: { outlet: { include: { restaurant: { select: { slug: true } } } } },
  });
  if (!table) return fail("Table not found", [], 404);

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const url = `${appUrl}/${table.outlet.restaurant.slug}/table/${table.qrToken}`;
  const dataUrl = await QRCode.toDataURL(url, { width: 300, margin: 2 });

  return ok({
    url,
    dataUrl,
    tableNumber: table.number,
    tableLabel: table.label,
  });
}
