import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyJWT, AUTH_COOKIE } from "@/lib/auth";
import { ok, fail } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(AUTH_COOKIE)?.value;
  if (!token) return fail("Not authenticated", [], 401);

  const payload = verifyJWT(token);
  if (!payload) return fail("Invalid or expired session", [], 401);

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      restaurant: {
        select: { id: true, name: true, slug: true, currency: true, theme: true, logoUrl: true },
      },
    },
  });

  if (!user || !user.isActive) return fail("User not found", [], 404);

  return ok({ user, restaurant: user.restaurant });
}
