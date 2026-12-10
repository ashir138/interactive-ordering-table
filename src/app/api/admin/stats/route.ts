// Admin dashboard statistics — scoped to the authenticated user's restaurant.

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const { restaurantId } = auth;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  try {
    const [
      totalOrders,
      activeOrders,
      servedOrders,
      todayOrdersRaw,
      allOrders,
      openBills,
      todayItems,
    ] = await Promise.all([
      prisma.order.count({ where: { outlet: { restaurantId } } }),
      prisma.order.count({
        where: { outlet: { restaurantId }, status: { in: ["PENDING", "CONFIRMED", "PREPARING", "READY"] } },
      }),
      prisma.order.count({ where: { outlet: { restaurantId }, status: "SERVED" } }),
      prisma.order.findMany({
        where: { outlet: { restaurantId }, createdAt: { gte: todayStart } },
        select: { status: true, totalPrice: true, createdAt: true },
      }),
      prisma.order.findMany({
        where: { outlet: { restaurantId } },
        select: { status: true },
      }),
      prisma.bill.count({
        where: { table: { outlet: { restaurantId } }, status: "OPEN" },
      }),
      prisma.orderItem.findMany({
        where: { order: { outlet: { restaurantId }, createdAt: { gte: todayStart } } },
        select: { menuItemId: true, quantity: true, menuItem: { select: { name: true } } },
      }),
    ]);

    const todayOrders = todayOrdersRaw.length;
    const todayRevenue = Math.round(
      todayOrdersRaw.reduce((s, o) => s + o.totalPrice, 0) * 100,
    ) / 100;
    const avgOrderValue = todayOrders > 0 ? Math.round(todayRevenue / todayOrders * 100) / 100 : 0;
    const totalRevenue = Math.round(
      allOrders.reduce(() => 0, 0) * 100,
    ) / 100;

    // Status breakdown
    const ordersByStatus = allOrders.reduce<Record<string, number>>((acc, o) => {
      acc[o.status] = (acc[o.status] ?? 0) + 1;
      return acc;
    }, {});

    // Hourly breakdown (today)
    const hourlyMap: Record<number, { count: number; revenue: number }> = {};
    for (let h = 0; h < 24; h++) hourlyMap[h] = { count: 0, revenue: 0 };
    for (const o of todayOrdersRaw) {
      const h = new Date(o.createdAt).getHours();
      hourlyMap[h].count++;
      hourlyMap[h].revenue = Math.round((hourlyMap[h].revenue + o.totalPrice) * 100) / 100;
    }
    const hourlyBreakdown = Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      count: hourlyMap[h].count,
      revenue: hourlyMap[h].revenue,
    }));

    // Top 5 items today by quantity
    const itemTotals: Record<string, { name: string; count: number }> = {};
    for (const item of todayItems) {
      if (!itemTotals[item.menuItemId]) {
        itemTotals[item.menuItemId] = { name: item.menuItem.name, count: 0 };
      }
      itemTotals[item.menuItemId].count += item.quantity;
    }
    const popularItems = Object.entries(itemTotals)
      .sort(([, a], [, b]) => b.count - a.count)
      .slice(0, 5)
      .map(([id, { name, count }]) => ({ id, name, count }));

    return ok({
      totalOrders,
      activeOrders,
      servedOrders,
      totalRevenue,
      todayOrders,
      todayRevenue,
      avgOrderValue,
      openBills,
      ordersByStatus,
      hourlyBreakdown,
      popularItems,
    });
  } catch (err) {
    console.error("[/api/admin/stats] error:", err);
    return fail("Failed to load stats", [], 500);
  }
}
