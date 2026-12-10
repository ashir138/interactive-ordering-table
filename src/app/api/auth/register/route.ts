import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, signJWT, authCookieOptions, AUTH_COOKIE } from "@/lib/auth";
import { fail } from "@/lib/api-response";

export const dynamic = "force-dynamic";

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function uniqueSlug(base: string): Promise<string> {
  let slug = toSlug(base);
  if (!slug) slug = "restaurant";
  let counter = 2;
  while (true) {
    const exists = await prisma.restaurant.findUnique({ where: { slug } });
    if (!exists) return slug;
    slug = `${toSlug(base)}-${counter}`;
    counter++;
  }
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("Invalid JSON body");
  }

  const { name, email, password, restaurantName } = body as Record<string, unknown>;
  const errors: string[] = [];

  if (!name || typeof name !== "string" || name.trim().length < 1)
    errors.push("Your name is required");

  if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
    errors.push("A valid email address is required");

  if (!password || typeof password !== "string" || password.length < 8)
    errors.push("Password must be at least 8 characters");

  if (!restaurantName || typeof restaurantName !== "string" || restaurantName.trim().length < 2 || restaurantName.trim().length > 100)
    errors.push("Restaurant name must be 2–100 characters");

  if (errors.length) return fail("Validation failed", errors);

  const cleanEmail = (email as string).trim().toLowerCase();
  const cleanName = (name as string).trim();
  const cleanRestaurantName = (restaurantName as string).trim();

  const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (existing) return fail("An account with this email already exists", [], 409);

  const slug = await uniqueSlug(cleanRestaurantName);
  const passwordHash = await hashPassword(password as string);

  // Create restaurant + outlet + owner + 5 tables atomically
  const restaurant = await prisma.$transaction(async (tx) => {
    const r = await tx.restaurant.create({
      data: {
        name: cleanRestaurantName,
        slug,
        currency: "PKR",
        taxRate: 0,
      },
    });

    const outlet = await tx.outlet.create({
      data: {
        restaurantId: r.id,
        name: "Main Branch",
        autoConfirmOrders: true,
      },
    });

    await tx.user.create({
      data: {
        restaurantId: r.id,
        email: cleanEmail,
        passwordHash,
        name: cleanName,
        role: "OWNER",
      },
    });

    await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        tx.table.create({
          data: { outletId: outlet.id, number: i + 1, capacity: 4 },
        }),
      ),
    );

    return r;
  });

  const user = await prisma.user.findUnique({
    where: { email: cleanEmail },
    select: { id: true, name: true, email: true, role: true, restaurantId: true },
  });

  const token = signJWT({
    userId: user!.id,
    restaurantId: restaurant.id,
    restaurantSlug: slug,
    role: "OWNER",
  });

  const response = NextResponse.json(
    {
      success: true,
      data: {
        user: { id: user!.id, name: user!.name, email: user!.email, role: user!.role },
        restaurant: { id: restaurant.id, name: restaurant.name, slug },
        redirectTo: `/${slug}/admin`,
      },
    },
    { status: 201 },
  );

  response.cookies.set(AUTH_COOKIE, token, authCookieOptions());
  return response;
}
