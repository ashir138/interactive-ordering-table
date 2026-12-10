// Customer order placement — public endpoint (no auth).
// Validates items, required modifiers, table status, then creates the order.

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { getIO, rooms } from "@/lib/socket-server";
import type { CreateOrderPayload } from "@/types";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const payload = body as Partial<CreateOrderPayload> & { tableId?: string };
  const { tableId, orderType = "DINE_IN", notes, items } = payload;

  if (!tableId) return fail("tableId is required");
  if (!Array.isArray(items) || items.length === 0) return fail("items must be a non-empty array");

  // Resolve table → outlet → restaurant
  const table = await prisma.table.findUnique({
    where: { id: tableId },
    include: { outlet: { include: { restaurant: { select: { id: true, slug: true } } } } },
  });

  if (!table) return fail("Table not found", [], 404);
  if (!table.isActive) return fail("This table is currently unavailable", [], 403);
  if (table.outlet.restaurant.slug !== params.slug) return fail("Invalid table for this restaurant", [], 400);

  const restaurantId = table.outlet.restaurant.id;
  const outletId = table.outlet.id;

  // Validate all menuItemIds belong to this restaurant and are available
  const menuItemIds = items.map((i) => i.menuItemId);
  const menuItems = await prisma.menuItem.findMany({
    where: { id: { in: menuItemIds } },
    include: {
      category: { select: { restaurantId: true } },
      modifierGroups: {
        include: { modifierGroup: { include: { modifiers: true } } },
      },
    },
  });

  const itemMap = new Map(menuItems.map((m) => [m.id, m]));
  const errors: string[] = [];

  for (const { menuItemId } of items) {
    const mi = itemMap.get(menuItemId);
    if (!mi) { errors.push(`Item ${menuItemId} not found`); continue; }
    if (mi.category.restaurantId !== restaurantId) { errors.push(`Item ${mi.name} does not belong to this restaurant`); continue; }
    if (!mi.isAvailable) errors.push(`${mi.name} is currently unavailable`);
  }
  if (errors.length) return fail("Some items are unavailable", errors, 400);

  // Validate required modifier groups are satisfied
  for (const { menuItemId, modifierIds = [] } of items) {
    const mi = itemMap.get(menuItemId)!;
    for (const link of mi.modifierGroups) {
      const mg = link.modifierGroup;
      if (!mg.isRequired) continue;
      const selectedFromGroup = modifierIds.filter((mid) =>
        mg.modifiers.some((m) => m.id === mid),
      );
      if (selectedFromGroup.length < mg.minSelections) {
        errors.push(`${mi.name}: "${mg.name}" requires at least ${mg.minSelections} selection(s)`);
      }
      if (selectedFromGroup.length > mg.maxSelections) {
        errors.push(`${mi.name}: "${mg.name}" allows at most ${mg.maxSelections} selection(s)`);
      }
    }
  }
  if (errors.length) return fail("Modifier selection invalid", errors, 400);

  // Build order items with price snapshots
  const orderItemsData = items.map(({ menuItemId, quantity = 1, notes: itemNotes, modifierIds = [] }) => {
    const mi = itemMap.get(menuItemId)!;
    const allModifiers = mi.modifierGroups.flatMap((l) => l.modifierGroup.modifiers);
    const selectedMods = modifierIds.map((mid) => allModifiers.find((m) => m.id === mid)!).filter(Boolean);
    const modifierTotal = selectedMods.reduce((s, m) => s + m.priceAdjustment, 0);
    const unitPrice = Math.round((mi.basePrice + modifierTotal) * 100) / 100;
    return {
      menuItemId,
      quantity: Math.max(1, quantity),
      unitPrice,
      notes: itemNotes ?? null,
      modifiers: { create: selectedMods.map((m) => ({ modifierId: m.id, priceAdjustment: m.priceAdjustment })) },
    };
  });

  const totalPrice = Math.round(
    orderItemsData.reduce((s, i) => s + i.unitPrice * i.quantity, 0) * 100,
  ) / 100;

  const totalCals = orderItemsData.reduce((s, i) => {
    const mi = itemMap.get(i.menuItemId)!;
    return s + (mi.calories ?? 0) * i.quantity;
  }, 0);

  // Create order in a transaction (atomic order number assignment)
  const order = await prisma.$transaction(async (tx) => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayCount = await tx.order.count({ where: { outletId, createdAt: { gte: todayStart } } });
    const orderNumber = todayCount + 1;

    const initialStatus = table.outlet.autoConfirmOrders ? "CONFIRMED" : "PENDING";

    return tx.order.create({
      data: {
        outletId,
        tableId,
        orderNumber,
        orderType: orderType as "DINE_IN" | "TAKEAWAY",
        status: initialStatus,
        totalPrice,
        totalCals,
        notes: notes ?? null,
        items: { create: orderItemsData },
      },
      include: {
        items: { include: { menuItem: { select: { name: true } }, modifiers: true } },
        table: { select: { number: true, label: true } },
      },
    });
  });

  // Notify kitchen and admin via Socket.io
  try {
    const io = getIO();
    io.to(rooms.kitchen(restaurantId)).emit("order-new", order);
    io.to(rooms.admin(restaurantId)).emit("order-new", order);
  } catch { /* graceful degradation */ }

  return ok(order, 201);
}
