// Restaurant SaaS Platform — Seed Script
// Creates two demo restaurants demonstrating platform flexibility:
//   1. Forno Pizza — visual builder (orbit steps for pizza layers)
//   2. Chai & Bites — cafe with browse-only menu (no builder steps)
//
// Run with: npm run db:seed
// Idempotent: wipes all data and rebuilds from scratch each run.

import { PrismaClient, UserRole, OrderStatus, OrderType, BillStatus, PaymentMethod } from "@prisma/client";
import crypto from "crypto";

const db = new PrismaClient();

function sha256(input: string): string {
  return crypto.createHash("sha256").update(input, "utf8").digest("hex");
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// Simple password hash for seeded staff (bcrypt will replace in auth module)
// Using SHA-256 for seed only — real auth will use bcrypt
function hashPassword(password: string): string {
  return sha256(`seed:${password}`);
}

// ─── Helpers ──────────────────────────────────────────────────────────────

function buildFeedbackBlock(
  content: string,
  prevHash: string,
  timestamp: Date,
): { contentHash: string; timestamp: Date; blockHash: string } {
  const contentHash = sha256(content);
  const blockHash = sha256(prevHash + timestamp.toISOString() + contentHash);
  return { contentHash, timestamp, blockHash };
}

// ─── Main ─────────────────────────────────────────────────────────────────

async function main() {
  console.log("🌱 Seeding Restaurant SaaS Platform...\n");

  // Wipe in dependency order
  console.log("  → Clearing existing data...");
  await db.orderItemModifier.deleteMany();
  await db.orderItem.deleteMany();
  await db.feedback.deleteMany();
  await db.payment.deleteMany();
  await db.bill.deleteMany();
  await db.order.deleteMany();
  await db.menuItemModifierGroup.deleteMany();
  await db.modifier.deleteMany();
  await db.modifierGroup.deleteMany();
  await db.menuItem.deleteMany();
  await db.menuCategory.deleteMany();
  await db.table.deleteMany();
  await db.outlet.deleteMany();
  await db.user.deleteMany();
  await db.restaurant.deleteMany();
  console.log("     Cleared.\n");

  // ═══════════════════════════════════════════════════════════════════════
  // RESTAURANT 1: Forno Pizza
  // Shows the visual builder with orbit steps
  // ═══════════════════════════════════════════════════════════════════════

  console.log("  → Seeding Restaurant 1: Forno Pizza...");

  const forno = await db.restaurant.create({
    data: {
      name: "Forno Pizza",
      slug: "forno-pizza",
      description: "Artisan pizza crafted fresh at your table.",
      currency: "PKR",
      taxRate: 0.16,
      theme: { primaryColor: "24 95% 53%", accentColor: "42 92% 62%" },
      email: "owner@fornopizza.com",
      phone: "+92 300 1234567",
    },
  });

  const fornoOutlet = await db.outlet.create({
    data: {
      restaurantId: forno.id,
      name: "Main Branch",
      address: "123 F-7 Markaz, Islamabad",
      phone: "+92 300 1234567",
      autoConfirmOrders: true,
    },
  });

  // 6 tables
  const fornoTables = await Promise.all(
    Array.from({ length: 6 }, (_, i) =>
      db.table.create({
        data: {
          outletId: fornoOutlet.id,
          number: i + 1,
          label: i === 0 ? "Window Booth" : i === 5 ? "Private Room" : null,
          capacity: i === 5 ? 8 : 4,
        },
      })
    )
  );

  // Staff
  await db.user.create({
    data: {
      restaurantId: forno.id,
      email: "owner@fornopizza.com",
      passwordHash: hashPassword("demo1234"),
      name: "Hassan Raza",
      role: UserRole.OWNER,
    },
  });
  await db.user.create({
    data: {
      restaurantId: forno.id,
      email: "kitchen@fornopizza.com",
      passwordHash: hashPassword("demo1234"),
      name: "Chef Bilal",
      role: UserRole.KITCHEN_STAFF,
    },
  });
  await db.user.create({
    data: {
      restaurantId: forno.id,
      email: "waiter@fornopizza.com",
      passwordHash: hashPassword("demo1234"),
      name: "Usman Ali",
      role: UserRole.WAITER,
    },
  });

  // ── Modifier Groups ──
  const fornoSizeGroup = await db.modifierGroup.create({
    data: {
      restaurantId: forno.id,
      name: "Size",
      isRequired: true,
      minSelections: 1,
      maxSelections: 1,
      sortOrder: 0,
      modifiers: {
        create: [
          { name: "Small (9\")",  priceAdjustment: -100, sortOrder: 0 },
          { name: "Medium (12\")", priceAdjustment: 0,   sortOrder: 1 },
          { name: "Large (15\")",  priceAdjustment: 200, sortOrder: 2 },
        ],
      },
    },
    include: { modifiers: true },
  });

  const fornoExtrasGroup = await db.modifierGroup.create({
    data: {
      restaurantId: forno.id,
      name: "Extra Toppings",
      isRequired: false,
      minSelections: 0,
      maxSelections: 3,
      sortOrder: 1,
      modifiers: {
        create: [
          { name: "Extra Cheese",  priceAdjustment: 150, sortOrder: 0 },
          { name: "Double Meat",   priceAdjustment: 250, sortOrder: 1 },
          { name: "Extra Sauce",   priceAdjustment: 50,  sortOrder: 2 },
        ],
      },
    },
    include: { modifiers: true },
  });

  // ── Menu Categories (builder steps) ──
  const basesCategory = await db.menuCategory.create({
    data: {
      restaurantId: forno.id,
      name: "Bases",
      description: "Choose your dough",
      sortOrder: 0,
      isBuilderStep: true,
      displayMode: "orbit",
      minItems: 1,
      maxItems: 1,
    },
  });

  const saucesCategory = await db.menuCategory.create({
    data: {
      restaurantId: forno.id,
      name: "Sauces",
      description: "Pick your sauce",
      sortOrder: 1,
      isBuilderStep: true,
      displayMode: "orbit",
      minItems: 1,
      maxItems: 1,
    },
  });

  const cheeseCategory = await db.menuCategory.create({
    data: {
      restaurantId: forno.id,
      name: "Cheese",
      description: "Top with cheese",
      sortOrder: 2,
      isBuilderStep: true,
      displayMode: "orbit",
      minItems: 0,
      maxItems: 1,
    },
  });

  const toppingsCategory = await db.menuCategory.create({
    data: {
      restaurantId: forno.id,
      name: "Toppings",
      description: "Stack on toppings",
      sortOrder: 3,
      isBuilderStep: true,
      displayMode: "orbit",
      minItems: 0,
      maxItems: null,
    },
  });

  // ── Menu Categories (browse) ──
  const drinksCategory = await db.menuCategory.create({
    data: {
      restaurantId: forno.id,
      name: "Drinks",
      description: "Cold beverages",
      sortOrder: 4,
      isBuilderStep: false,
      displayMode: "grid",
      minItems: 0,
      maxItems: null,
    },
  });

  const sidesCategory = await db.menuCategory.create({
    data: {
      restaurantId: forno.id,
      name: "Sides",
      description: "Perfect accompaniments",
      sortOrder: 5,
      isBuilderStep: false,
      displayMode: "grid",
      minItems: 0,
      maxItems: null,
    },
  });

  // ── Menu Items — Bases ──
  const classicDough = await db.menuItem.create({
    data: {
      categoryId: basesCategory.id,
      name: "Classic Dough",
      description: "Traditional hand-tossed crust",
      basePrice: 500,
      calories: 220, protein: 7, fats: 2, carbs: 42,
      sortOrder: 0,
      imageUrl: "/assets/pizza/bases/1.jpg",
    },
  });
  const wheatCrust = await db.menuItem.create({
    data: {
      categoryId: basesCategory.id,
      name: "Whole Wheat Crust",
      description: "Healthier whole grain option",
      basePrice: 550,
      calories: 200, protein: 9, fats: 2, carbs: 38,
      sortOrder: 1,
      imageUrl: "/assets/pizza/bases/2.jpg",
    },
  });
  const cauliflowerCrust = await db.menuItem.create({
    data: {
      categoryId: basesCategory.id,
      name: "Cauliflower Crust",
      description: "Gluten-free low-carb base",
      basePrice: 650,
      calories: 120, protein: 5, fats: 4, carbs: 18,
      sortOrder: 2,
      imageUrl: "/assets/pizza/bases/3.jpg",
    },
  });

  // ── Menu Items — Sauces ──
  const tomatoSauce = await db.menuItem.create({
    data: {
      categoryId: saucesCategory.id,
      name: "Tomato Sauce",
      description: "Classic San Marzano tomato",
      basePrice: 100,
      calories: 45, protein: 2, fats: 1, carbs: 8,
      sortOrder: 0,
      imageUrl: "/assets/pizza/sauces/tomatto.jpg",
    },
  });
  const bbqSauce = await db.menuItem.create({
    data: {
      categoryId: saucesCategory.id,
      name: "BBQ Sauce",
      description: "Smoky sweet barbecue",
      basePrice: 100,
      calories: 60, protein: 1, fats: 0, carbs: 14,
      sortOrder: 1,
      imageUrl: "/assets/pizza/sauces/bbq.jpg",
    },
  });
  const spicySauce = await db.menuItem.create({
    data: {
      categoryId: saucesCategory.id,
      name: "Spicy Sauce",
      description: "Chili-infused hot sauce",
      basePrice: 150,
      calories: 55, protein: 1, fats: 2, carbs: 9,
      sortOrder: 2,
      imageUrl: "/assets/pizza/sauces/spicy.jpg",
    },
  });

  // ── Menu Items — Cheese ──
  const mozzarella = await db.menuItem.create({
    data: {
      categoryId: cheeseCategory.id,
      name: "Mozzarella",
      description: "Fresh buffalo mozzarella",
      basePrice: 200,
      calories: 160, protein: 11, fats: 12, carbs: 1,
      sortOrder: 0,
      imageUrl: "/assets/pizza/cheese/mozzarella.jpg",
    },
  });
  const doubleCheddar = await db.menuItem.create({
    data: {
      categoryId: cheeseCategory.id,
      name: "Double Cheddar",
      description: "Rich aged cheddar blend",
      basePrice: 250,
      calories: 220, protein: 14, fats: 18, carbs: 1,
      sortOrder: 1,
      imageUrl: "/assets/pizza/cheese/cheddar_cheese.jpg",
    },
  });

  // ── Menu Items — Toppings ──
  const pepperoni = await db.menuItem.create({
    data: {
      categoryId: toppingsCategory.id,
      name: "Pepperoni",
      basePrice: 200,
      calories: 130, protein: 6, fats: 11, carbs: 1,
      sortOrder: 0,
      imageUrl: "/assets/pizza/toppings/peperonis.jpg",
    },
  });
  const mushrooms = await db.menuItem.create({
    data: {
      categoryId: toppingsCategory.id,
      name: "Mushrooms",
      basePrice: 100,
      calories: 20, protein: 2, fats: 0, carbs: 3,
      sortOrder: 1,
      imageUrl: "/assets/pizza/toppings/mushrooms.jpg",
    },
  });
  const capsicum = await db.menuItem.create({
    data: {
      categoryId: toppingsCategory.id,
      name: "Capsicum",
      basePrice: 100,
      calories: 15, protein: 1, fats: 0, carbs: 3,
      sortOrder: 2,
      imageUrl: "/assets/pizza/toppings/capsicum.jpg",
    },
  });
  const olives = await db.menuItem.create({
    data: {
      categoryId: toppingsCategory.id,
      name: "Olives",
      basePrice: 100,
      calories: 35, protein: 0, fats: 3, carbs: 2,
      sortOrder: 3,
      imageUrl: "/assets/pizza/toppings/olives.jpg",
    },
  });
  const jalapenos = await db.menuItem.create({
    data: {
      categoryId: toppingsCategory.id,
      name: "Jalapeños",
      basePrice: 75,
      calories: 10, protein: 0, fats: 0, carbs: 2,
      sortOrder: 4,
      imageUrl: "/assets/pizza/toppings/jalapenos.jpg",
    },
  });
  const onions = await db.menuItem.create({
    data: {
      categoryId: toppingsCategory.id,
      name: "Onions",
      basePrice: 75,
      calories: 15, protein: 0, fats: 0, carbs: 4,
      sortOrder: 5,
      imageUrl: "/assets/pizza/toppings/onions.jpg",
    },
  });
  const chickenChunks = await db.menuItem.create({
    data: {
      categoryId: toppingsCategory.id,
      name: "Chicken Chunks",
      basePrice: 250,
      calories: 110, protein: 14, fats: 5, carbs: 0,
      sortOrder: 6,
      imageUrl: "/assets/pizza/toppings/chicken_chunks.jpg",
    },
  });

  // ── Menu Items — Drinks ──
  const colaDrink = await db.menuItem.create({
    data: {
      categoryId: drinksCategory.id,
      name: "Cola",
      basePrice: 150,
      calories: 140, protein: 0, fats: 0, carbs: 38,
      sortOrder: 0,
    },
  });
  await db.menuItem.createMany({
    data: [
      { categoryId: drinksCategory.id, name: "Lemonade", basePrice: 180, calories: 80, protein: 0, fats: 0, carbs: 20, sortOrder: 1 },
      { categoryId: drinksCategory.id, name: "Mango Juice", basePrice: 200, calories: 120, protein: 1, fats: 0, carbs: 30, sortOrder: 2 },
      { categoryId: drinksCategory.id, name: "Water", basePrice: 80, calories: 0, protein: 0, fats: 0, carbs: 0, sortOrder: 3 },
    ],
  });

  // ── Menu Items — Sides ──
  const garlicBread = await db.menuItem.create({
    data: {
      categoryId: sidesCategory.id,
      name: "Garlic Bread",
      basePrice: 250,
      calories: 180, protein: 4, fats: 6, carbs: 28,
      sortOrder: 0,
    },
  });
  await db.menuItem.createMany({
    data: [
      { categoryId: sidesCategory.id, name: "Fries", basePrice: 220, calories: 320, protein: 3, fats: 15, carbs: 45, sortOrder: 1 },
      { categoryId: sidesCategory.id, name: "Coleslaw", basePrice: 150, calories: 90, protein: 1, fats: 4, carbs: 12, sortOrder: 2 },
    ],
  });

  // ── Link modifier groups to base items ──
  // All base items get the Size modifier group
  const baseItems = [classicDough, wheatCrust, cauliflowerCrust];
  for (const item of baseItems) {
    await db.menuItemModifierGroup.create({
      data: { menuItemId: item.id, modifierGroupId: fornoSizeGroup.id },
    });
    await db.menuItemModifierGroup.create({
      data: { menuItemId: item.id, modifierGroupId: fornoExtrasGroup.id },
    });
  }

  // ── Historical Orders ──
  console.log("     Creating Forno Pizza orders...");

  const fornoMediumModifierId = fornoSizeGroup.modifiers.find(m => m.name.startsWith("Medium"))!.id;
  const fornoLargeModifierId  = fornoSizeGroup.modifiers.find(m => m.name.startsWith("Large"))!.id;
  const fornoSmallModifierId  = fornoSizeGroup.modifiers.find(m => m.name.startsWith("Small"))!.id;

  // Helper to calculate order total from items + modifiers
  function calcTotal(items: { price: number; qty: number; modAdj: number }[]) {
    return round2(items.reduce((s, i) => s + (i.price + i.modAdj) * i.qty, 0));
  }

  // Order 1 — SERVED (classic combo, table 1) → has feedback
  const order1 = await db.order.create({
    data: {
      outletId: fornoOutlet.id,
      tableId: fornoTables[0].id,
      orderNumber: 1,
      orderType: OrderType.DINE_IN,
      status: OrderStatus.SERVED,
      totalPrice: calcTotal([
        { price: classicDough.basePrice, qty: 1, modAdj: 0 },
        { price: tomatoSauce.basePrice, qty: 1, modAdj: 0 },
        { price: mozzarella.basePrice,  qty: 1, modAdj: 0 },
        { price: pepperoni.basePrice,   qty: 1, modAdj: 0 },
        { price: mushrooms.basePrice,   qty: 1, modAdj: 0 },
      ]),
      totalCals: 530,
      createdAt: new Date("2026-12-10T09:00:00.000Z"),
      items: {
        create: [
          {
            menuItemId: classicDough.id, quantity: 1, unitPrice: classicDough.basePrice,
            modifiers: { create: [{ modifierId: fornoMediumModifierId, priceAdjustment: 0 }] },
          },
          { menuItemId: tomatoSauce.id, quantity: 1, unitPrice: tomatoSauce.basePrice },
          { menuItemId: mozzarella.id,  quantity: 1, unitPrice: mozzarella.basePrice },
          { menuItemId: pepperoni.id,   quantity: 1, unitPrice: pepperoni.basePrice },
          { menuItemId: mushrooms.id,   quantity: 1, unitPrice: mushrooms.basePrice },
        ],
      },
    },
  });

  // Order 2 — SERVED (table 2) → has feedback
  const order2 = await db.order.create({
    data: {
      outletId: fornoOutlet.id,
      tableId: fornoTables[1].id,
      orderNumber: 2,
      orderType: OrderType.DINE_IN,
      status: OrderStatus.SERVED,
      totalPrice: calcTotal([
        { price: wheatCrust.basePrice, qty: 1, modAdj: 200 },
        { price: bbqSauce.basePrice,   qty: 1, modAdj: 0 },
        { price: doubleCheddar.basePrice, qty: 1, modAdj: 0 },
        { price: chickenChunks.basePrice, qty: 1, modAdj: 0 },
      ]),
      totalCals: 790,
      createdAt: new Date("2026-12-10T09:15:00.000Z"),
      items: {
        create: [
          {
            menuItemId: wheatCrust.id, quantity: 1, unitPrice: wheatCrust.basePrice,
            modifiers: { create: [{ modifierId: fornoLargeModifierId, priceAdjustment: 200 }] },
          },
          { menuItemId: bbqSauce.id,       quantity: 1, unitPrice: bbqSauce.basePrice },
          { menuItemId: doubleCheddar.id,  quantity: 1, unitPrice: doubleCheddar.basePrice },
          { menuItemId: chickenChunks.id,  quantity: 1, unitPrice: chickenChunks.basePrice },
        ],
      },
    },
  });

  // Order 3 — READY (table 3)
  await db.order.create({
    data: {
      outletId: fornoOutlet.id,
      tableId: fornoTables[2].id,
      orderNumber: 3,
      orderType: OrderType.DINE_IN,
      status: OrderStatus.READY,
      totalPrice: calcTotal([
        { price: cauliflowerCrust.basePrice, qty: 1, modAdj: 0 },
        { price: spicySauce.basePrice, qty: 1, modAdj: 0 },
        { price: mozzarella.basePrice, qty: 1, modAdj: 0 },
        { price: jalapenos.basePrice,  qty: 1, modAdj: 0 },
        { price: capsicum.basePrice,   qty: 1, modAdj: 0 },
      ]),
      totalCals: 440,
      createdAt: new Date("2026-12-10T09:30:00.000Z"),
      items: {
        create: [
          {
            menuItemId: cauliflowerCrust.id, quantity: 1, unitPrice: cauliflowerCrust.basePrice,
            modifiers: { create: [{ modifierId: fornoMediumModifierId, priceAdjustment: 0 }] },
          },
          { menuItemId: spicySauce.id, quantity: 1, unitPrice: spicySauce.basePrice },
          { menuItemId: mozzarella.id, quantity: 1, unitPrice: mozzarella.basePrice },
          { menuItemId: jalapenos.id,  quantity: 1, unitPrice: jalapenos.basePrice },
          { menuItemId: capsicum.id,   quantity: 1, unitPrice: capsicum.basePrice },
        ],
      },
    },
  });

  // Order 4 — PREPARING (table 4)
  await db.order.create({
    data: {
      outletId: fornoOutlet.id,
      tableId: fornoTables[3].id,
      orderNumber: 4,
      orderType: OrderType.DINE_IN,
      status: OrderStatus.PREPARING,
      totalPrice: calcTotal([
        { price: classicDough.basePrice, qty: 1, modAdj: -100 },
        { price: tomatoSauce.basePrice,  qty: 1, modAdj: 0 },
        { price: mozzarella.basePrice,   qty: 1, modAdj: 0 },
        { price: olives.basePrice,       qty: 1, modAdj: 0 },
        { price: onions.basePrice,       qty: 1, modAdj: 0 },
      ]),
      totalCals: 485,
      createdAt: new Date("2026-12-10T09:45:00.000Z"),
      items: {
        create: [
          {
            menuItemId: classicDough.id, quantity: 1, unitPrice: classicDough.basePrice,
            modifiers: { create: [{ modifierId: fornoSmallModifierId, priceAdjustment: -100 }] },
          },
          { menuItemId: tomatoSauce.id, quantity: 1, unitPrice: tomatoSauce.basePrice },
          { menuItemId: mozzarella.id,  quantity: 1, unitPrice: mozzarella.basePrice },
          { menuItemId: olives.id,      quantity: 1, unitPrice: olives.basePrice },
          { menuItemId: onions.id,      quantity: 1, unitPrice: onions.basePrice },
        ],
      },
    },
  });

  // Order 5 — CONFIRMED (table 5)
  await db.order.create({
    data: {
      outletId: fornoOutlet.id,
      tableId: fornoTables[4].id,
      orderNumber: 5,
      orderType: OrderType.DINE_IN,
      status: OrderStatus.CONFIRMED,
      totalPrice: calcTotal([
        { price: wheatCrust.basePrice,    qty: 1, modAdj: 0 },
        { price: bbqSauce.basePrice,      qty: 1, modAdj: 0 },
        { price: doubleCheddar.basePrice, qty: 1, modAdj: 0 },
        { price: mushrooms.basePrice,     qty: 1, modAdj: 0 },
        { price: colaDrink.basePrice,     qty: 2, modAdj: 0 },
      ]),
      totalCals: 710,
      createdAt: new Date("2026-12-10T10:00:00.000Z"),
      items: {
        create: [
          {
            menuItemId: wheatCrust.id, quantity: 1, unitPrice: wheatCrust.basePrice,
            modifiers: { create: [{ modifierId: fornoMediumModifierId, priceAdjustment: 0 }] },
          },
          { menuItemId: bbqSauce.id,       quantity: 1, unitPrice: bbqSauce.basePrice },
          { menuItemId: doubleCheddar.id,  quantity: 1, unitPrice: doubleCheddar.basePrice },
          { menuItemId: mushrooms.id,      quantity: 1, unitPrice: mushrooms.basePrice },
          { menuItemId: colaDrink.id,      quantity: 2, unitPrice: colaDrink.basePrice },
        ],
      },
    },
  });

  // Order 6 — PENDING (table 6)
  await db.order.create({
    data: {
      outletId: fornoOutlet.id,
      tableId: fornoTables[5].id,
      orderNumber: 6,
      orderType: OrderType.DINE_IN,
      status: OrderStatus.PENDING,
      totalPrice: calcTotal([
        { price: classicDough.basePrice, qty: 1, modAdj: 200 },
        { price: spicySauce.basePrice,   qty: 1, modAdj: 0 },
        { price: mozzarella.basePrice,   qty: 1, modAdj: 0 },
        { price: pepperoni.basePrice,    qty: 1, modAdj: 0 },
        { price: jalapenos.basePrice,    qty: 1, modAdj: 0 },
        { price: garlicBread.basePrice,  qty: 1, modAdj: 0 },
      ]),
      totalCals: 785,
      createdAt: new Date("2026-12-10T10:05:00.000Z"),
      items: {
        create: [
          {
            menuItemId: classicDough.id, quantity: 1, unitPrice: classicDough.basePrice,
            modifiers: { create: [{ modifierId: fornoLargeModifierId, priceAdjustment: 200 }] },
          },
          { menuItemId: spicySauce.id,  quantity: 1, unitPrice: spicySauce.basePrice },
          { menuItemId: mozzarella.id,  quantity: 1, unitPrice: mozzarella.basePrice },
          { menuItemId: pepperoni.id,   quantity: 1, unitPrice: pepperoni.basePrice },
          { menuItemId: jalapenos.id,   quantity: 1, unitPrice: jalapenos.basePrice },
          { menuItemId: garlicBread.id, quantity: 1, unitPrice: garlicBread.basePrice },
        ],
      },
    },
  });

  // Orders 7 & 8 — CANCELLED examples
  await db.order.create({
    data: {
      outletId: fornoOutlet.id,
      tableId: fornoTables[0].id,
      orderNumber: 7,
      orderType: OrderType.DINE_IN,
      status: OrderStatus.CANCELLED,
      totalPrice: round2(classicDough.basePrice + tomatoSauce.basePrice),
      createdAt: new Date("2026-12-10T08:00:00.000Z"),
      items: {
        create: [
          { menuItemId: classicDough.id, quantity: 1, unitPrice: classicDough.basePrice },
          { menuItemId: tomatoSauce.id,  quantity: 1, unitPrice: tomatoSauce.basePrice },
        ],
      },
    },
  });

  await db.order.create({
    data: {
      outletId: fornoOutlet.id,
      tableId: fornoTables[1].id,
      orderNumber: 8,
      orderType: OrderType.TAKEAWAY,
      status: OrderStatus.SERVED,
      totalPrice: calcTotal([
        { price: classicDough.basePrice, qty: 1, modAdj: 0 },
        { price: tomatoSauce.basePrice,  qty: 1, modAdj: 0 },
        { price: mozzarella.basePrice,   qty: 1, modAdj: 0 },
        { price: pepperoni.basePrice,    qty: 1, modAdj: 0 },
        { price: mushrooms.basePrice,    qty: 1, modAdj: 0 },
      ]),
      totalCals: 530,
      createdAt: new Date("2026-12-10T08:30:00.000Z"),
      items: {
        create: [
          {
            menuItemId: classicDough.id, quantity: 1, unitPrice: classicDough.basePrice,
            modifiers: { create: [{ modifierId: fornoMediumModifierId, priceAdjustment: 0 }] },
          },
          { menuItemId: tomatoSauce.id, quantity: 1, unitPrice: tomatoSauce.basePrice },
          { menuItemId: mozzarella.id,  quantity: 1, unitPrice: mozzarella.basePrice },
          { menuItemId: pepperoni.id,   quantity: 1, unitPrice: pepperoni.basePrice },
          { menuItemId: mushrooms.id,   quantity: 1, unitPrice: mushrooms.basePrice },
        ],
      },
    },
  });

  // ── Feedback chain for Forno Pizza ──
  const feedbackContent1 = "Absolutely loved the crust — perfectly crispy edges. Will definitely come back!";
  const feedbackTimestamp1 = new Date("2026-12-10T09:50:00.000Z");
  const block1 = buildFeedbackBlock(feedbackContent1, "0", feedbackTimestamp1);

  await db.feedback.create({
    data: {
      restaurantId: forno.id,
      orderId: order1.id,
      content: feedbackContent1,
      contentHash: block1.contentHash,
      prevHash: "0",
      timestamp: block1.timestamp,
      blockHash: block1.blockHash,
    },
  });

  const feedbackContent2 = "BBQ chicken pizza was outstanding. The garlic bread was a nice touch too.";
  const feedbackTimestamp2 = new Date("2026-12-10T10:20:00.000Z");
  const block2 = buildFeedbackBlock(feedbackContent2, block1.blockHash, feedbackTimestamp2);

  await db.feedback.create({
    data: {
      restaurantId: forno.id,
      orderId: order2.id,
      content: feedbackContent2,
      contentHash: block2.contentHash,
      prevHash: block1.blockHash,
      timestamp: block2.timestamp,
      blockHash: block2.blockHash,
    },
  });

  console.log("     Forno Pizza seeded ✓\n");

  // ═══════════════════════════════════════════════════════════════════════
  // RESTAURANT 2: Chai & Bites
  // Shows a cafe with browse-only menu (no builder steps)
  // ═══════════════════════════════════════════════════════════════════════

  console.log("  → Seeding Restaurant 2: Chai & Bites...");

  const chai = await db.restaurant.create({
    data: {
      name: "Chai & Bites",
      slug: "chai-bites",
      description: "Artisan teas, great coffee, and fresh bites.",
      currency: "PKR",
      taxRate: 0.16,
      theme: { primaryColor: "142 70% 45%", accentColor: "38 95% 55%" },
      email: "owner@chaibites.com",
      phone: "+92 300 9876543",
    },
  });

  const chaiOutlet = await db.outlet.create({
    data: {
      restaurantId: chai.id,
      name: "F-6 Branch",
      address: "45 Super Market, F-6, Islamabad",
      phone: "+92 300 9876543",
      autoConfirmOrders: true,
    },
  });

  const chaiTables = await Promise.all(
    Array.from({ length: 4 }, (_, i) =>
      db.table.create({
        data: {
          outletId: chaiOutlet.id,
          number: i + 1,
          label: i === 0 ? "Cozy Corner" : i === 3 ? "Outdoor" : null,
          capacity: 2,
        },
      })
    )
  );

  await db.user.create({
    data: {
      restaurantId: chai.id,
      email: "owner@chaibites.com",
      passwordHash: hashPassword("demo1234"),
      name: "Fatima Malik",
      role: UserRole.OWNER,
    },
  });
  await db.user.create({
    data: {
      restaurantId: chai.id,
      email: "staff@chaibites.com",
      passwordHash: hashPassword("demo1234"),
      name: "Zara Ahmed",
      role: UserRole.WAITER,
    },
  });

  // ── Modifier Groups ──
  const chaiSizeGroup = await db.modifierGroup.create({
    data: {
      restaurantId: chai.id,
      name: "Size",
      isRequired: true,
      minSelections: 1,
      maxSelections: 1,
      sortOrder: 0,
      modifiers: {
        create: [
          { name: "Regular",     priceAdjustment: 0,   sortOrder: 0 },
          { name: "Large (+Rs 80)", priceAdjustment: 80,  sortOrder: 1 },
        ],
      },
    },
    include: { modifiers: true },
  });

  const milkTypeGroup = await db.modifierGroup.create({
    data: {
      restaurantId: chai.id,
      name: "Milk Type",
      isRequired: true,
      minSelections: 1,
      maxSelections: 1,
      sortOrder: 1,
      modifiers: {
        create: [
          { name: "Regular",      priceAdjustment: 0,   sortOrder: 0 },
          { name: "Oat Milk",     priceAdjustment: 80,  sortOrder: 1 },
          { name: "Almond Milk",  priceAdjustment: 80,  sortOrder: 2 },
        ],
      },
    },
    include: { modifiers: true },
  });

  const sugarGroup = await db.modifierGroup.create({
    data: {
      restaurantId: chai.id,
      name: "Sugar Level",
      isRequired: true,
      minSelections: 1,
      maxSelections: 1,
      sortOrder: 2,
      modifiers: {
        create: [
          { name: "No Sugar",    priceAdjustment: 0, sortOrder: 0 },
          { name: "Half Sweet",  priceAdjustment: 0, sortOrder: 1 },
          { name: "Full Sweet",  priceAdjustment: 0, sortOrder: 2 },
        ],
      },
    },
    include: { modifiers: true },
  });

  // ── Menu Categories (all browse, no builder steps) ──
  const hotDrinksCategory = await db.menuCategory.create({
    data: {
      restaurantId: chai.id,
      name: "Hot Drinks",
      description: "Teas, coffees, and warm brews",
      sortOrder: 0,
      isBuilderStep: false,
      displayMode: "grid",
      minItems: 0,
      maxItems: null,
    },
  });

  const coldDrinksCategory = await db.menuCategory.create({
    data: {
      restaurantId: chai.id,
      name: "Cold Drinks",
      description: "Refreshing cold beverages",
      sortOrder: 1,
      isBuilderStep: false,
      displayMode: "grid",
      minItems: 0,
      maxItems: null,
    },
  });

  const sandwichesCategory = await db.menuCategory.create({
    data: {
      restaurantId: chai.id,
      name: "Sandwiches",
      description: "Fresh daily",
      sortOrder: 2,
      isBuilderStep: false,
      displayMode: "grid",
      minItems: 0,
      maxItems: null,
    },
  });

  const pastriesCategory = await db.menuCategory.create({
    data: {
      restaurantId: chai.id,
      name: "Pastries",
      description: "Baked fresh every morning",
      sortOrder: 3,
      isBuilderStep: false,
      displayMode: "grid",
      minItems: 0,
      maxItems: null,
    },
  });

  // ── Menu Items — Hot Drinks ──
  const karak = await db.menuItem.create({
    data: {
      categoryId: hotDrinksCategory.id,
      name: "Karak Chai",
      description: "Strong spiced tea with milk",
      basePrice: 250,
      calories: 120, protein: 3, fats: 4, carbs: 18,
      sortOrder: 0,
    },
  });
  const latte = await db.menuItem.create({
    data: {
      categoryId: hotDrinksCategory.id,
      name: "Latte",
      description: "Espresso with steamed milk",
      basePrice: 380,
      calories: 190, protein: 7, fats: 7, carbs: 24,
      sortOrder: 1,
    },
  });
  const cappuccino = await db.menuItem.create({
    data: {
      categoryId: hotDrinksCategory.id,
      name: "Cappuccino",
      description: "Equal parts espresso, steamed and foamed milk",
      basePrice: 350,
      calories: 130, protein: 6, fats: 5, carbs: 14,
      sortOrder: 2,
    },
  });
  await db.menuItem.createMany({
    data: [
      { categoryId: hotDrinksCategory.id, name: "Green Tea", description: "Organic whole leaf", basePrice: 280, calories: 5, protein: 0, fats: 0, carbs: 1, sortOrder: 3 },
      { categoryId: hotDrinksCategory.id, name: "Hot Chocolate", description: "Rich dark cocoa with steamed milk", basePrice: 400, calories: 280, protein: 8, fats: 10, carbs: 38, sortOrder: 4 },
    ],
  });

  // ── Menu Items — Cold Drinks ──
  const icedLatte = await db.menuItem.create({
    data: {
      categoryId: coldDrinksCategory.id,
      name: "Iced Latte",
      description: "Espresso over ice with cold milk",
      basePrice: 420,
      calories: 140, protein: 5, fats: 5, carbs: 18,
      sortOrder: 0,
    },
  });
  await db.menuItem.createMany({
    data: [
      { categoryId: coldDrinksCategory.id, name: "Cold Brew",         description: "12-hour cold steeped coffee",  basePrice: 450, calories: 10, protein: 1, fats: 0, carbs: 2, sortOrder: 1 },
      { categoryId: coldDrinksCategory.id, name: "Mango Lassi",        description: "Fresh mango blended with yogurt", basePrice: 320, calories: 200, protein: 5, fats: 3, carbs: 38, sortOrder: 2 },
      { categoryId: coldDrinksCategory.id, name: "Fresh Lime Soda",    description: "Zesty and refreshing",           basePrice: 280, calories: 70,  protein: 0, fats: 0, carbs: 18, sortOrder: 3 },
    ],
  });

  // ── Menu Items — Sandwiches ──
  const clubSandwich = await db.menuItem.create({
    data: {
      categoryId: sandwichesCategory.id,
      name: "Club Sandwich",
      description: "Grilled chicken, bacon, lettuce, tomato",
      basePrice: 650,
      calories: 480, protein: 32, fats: 18, carbs: 48,
      sortOrder: 0,
    },
  });
  await db.menuItem.createMany({
    data: [
      { categoryId: sandwichesCategory.id, name: "Cheese & Tomato", description: "Grilled cheese with fresh tomato", basePrice: 480, calories: 320, protein: 14, fats: 14, carbs: 34, sortOrder: 1 },
      { categoryId: sandwichesCategory.id, name: "Tuna Melt", description: "Tuna with melted cheddar", basePrice: 580, calories: 410, protein: 28, fats: 16, carbs: 36, sortOrder: 2 },
    ],
  });

  // ── Menu Items — Pastries ──
  const croissant = await db.menuItem.create({
    data: {
      categoryId: pastriesCategory.id,
      name: "Butter Croissant",
      description: "Flaky French-style croissant",
      basePrice: 320,
      calories: 280, protein: 5, fats: 14, carbs: 34,
      sortOrder: 0,
    },
  });
  await db.menuItem.createMany({
    data: [
      { categoryId: pastriesCategory.id, name: "Blueberry Muffin", description: "Fresh baked, bursting with berries", basePrice: 280, calories: 320, protein: 4, fats: 12, carbs: 48, sortOrder: 1 },
      { categoryId: pastriesCategory.id, name: "Chocolate Brownie", description: "Dense, fudgy Belgian chocolate", basePrice: 300, calories: 350, protein: 4, fats: 16, carbs: 46, sortOrder: 2 },
      { categoryId: pastriesCategory.id, name: "Cinnamon Roll", description: "Fresh baked with cream cheese glaze", basePrice: 350, calories: 400, protein: 6, fats: 14, carbs: 60, sortOrder: 3 },
    ],
  });

  // ── Link modifier groups to drink items ──
  const coffeeItems = [karak, latte, cappuccino, icedLatte];
  for (const item of coffeeItems) {
    await db.menuItemModifierGroup.create({
      data: { menuItemId: item.id, modifierGroupId: chaiSizeGroup.id },
    });
    await db.menuItemModifierGroup.create({
      data: { menuItemId: item.id, modifierGroupId: milkTypeGroup.id },
    });
    await db.menuItemModifierGroup.create({
      data: { menuItemId: item.id, modifierGroupId: sugarGroup.id },
    });
  }

  // ── Historical Orders ──
  console.log("     Creating Chai & Bites orders...");

  const chaiRegularId = chaiSizeGroup.modifiers.find(m => m.name === "Regular")!.id;
  const chaiLargeId   = chaiSizeGroup.modifiers.find(m => m.name.startsWith("Large"))!.id;
  const regularMilkId = milkTypeGroup.modifiers.find(m => m.name === "Regular")!.id;
  const oatMilkId     = milkTypeGroup.modifiers.find(m => m.name.startsWith("Oat"))!.id;
  const halfSweetId   = sugarGroup.modifiers.find(m => m.name === "Half Sweet")!.id;
  const fullSweetId   = sugarGroup.modifiers.find(m => m.name === "Full Sweet")!.id;

  // Order 1 — SERVED
  const chaiOrder1 = await db.order.create({
    data: {
      outletId: chaiOutlet.id,
      tableId: chaiTables[0].id,
      orderNumber: 1,
      orderType: OrderType.DINE_IN,
      status: OrderStatus.SERVED,
      totalPrice: round2(latte.basePrice + croissant.basePrice),
      totalCals: 470,
      createdAt: new Date("2026-12-10T09:00:00.000Z"),
      items: {
        create: [
          {
            menuItemId: latte.id, quantity: 1, unitPrice: latte.basePrice,
            modifiers: {
              create: [
                { modifierId: chaiRegularId, priceAdjustment: 0 },
                { modifierId: regularMilkId, priceAdjustment: 0 },
                { modifierId: halfSweetId,   priceAdjustment: 0 },
              ],
            },
          },
          { menuItemId: croissant.id, quantity: 1, unitPrice: croissant.basePrice },
        ],
      },
    },
  });

  // Order 2 — SERVED
  const chaiOrder2 = await db.order.create({
    data: {
      outletId: chaiOutlet.id,
      tableId: chaiTables[1].id,
      orderNumber: 2,
      orderType: OrderType.DINE_IN,
      status: OrderStatus.SERVED,
      totalPrice: round2(cappuccino.basePrice + 80 + clubSandwich.basePrice),
      totalCals: 610,
      createdAt: new Date("2026-12-10T09:20:00.000Z"),
      items: {
        create: [
          {
            menuItemId: cappuccino.id, quantity: 1, unitPrice: cappuccino.basePrice,
            modifiers: {
              create: [
                { modifierId: chaiLargeId,   priceAdjustment: 80 },
                { modifierId: oatMilkId,     priceAdjustment: 80 },
                { modifierId: fullSweetId,   priceAdjustment: 0 },
              ],
            },
          },
          { menuItemId: clubSandwich.id, quantity: 1, unitPrice: clubSandwich.basePrice },
        ],
      },
    },
  });

  // Order 3 — PREPARING
  await db.order.create({
    data: {
      outletId: chaiOutlet.id,
      tableId: chaiTables[2].id,
      orderNumber: 3,
      orderType: OrderType.DINE_IN,
      status: OrderStatus.PREPARING,
      totalPrice: round2(karak.basePrice * 2 + icedLatte.basePrice),
      totalCals: 380,
      createdAt: new Date("2026-12-10T10:00:00.000Z"),
      items: {
        create: [
          {
            menuItemId: karak.id, quantity: 2, unitPrice: karak.basePrice,
            modifiers: {
              create: [
                { modifierId: chaiRegularId, priceAdjustment: 0 },
                { modifierId: regularMilkId, priceAdjustment: 0 },
                { modifierId: fullSweetId,   priceAdjustment: 0 },
              ],
            },
          },
          {
            menuItemId: icedLatte.id, quantity: 1, unitPrice: icedLatte.basePrice,
            modifiers: {
              create: [
                { modifierId: chaiRegularId, priceAdjustment: 0 },
                { modifierId: oatMilkId,     priceAdjustment: 80 },
                { modifierId: halfSweetId,   priceAdjustment: 0 },
              ],
            },
          },
        ],
      },
    },
  });

  // Orders 4 & 5 — PENDING
  await db.order.create({
    data: {
      outletId: chaiOutlet.id,
      tableId: chaiTables[3].id,
      orderNumber: 4,
      orderType: OrderType.DINE_IN,
      status: OrderStatus.PENDING,
      totalPrice: round2(cappuccino.basePrice),
      totalCals: 130,
      createdAt: new Date("2026-12-10T10:10:00.000Z"),
      items: {
        create: [
          {
            menuItemId: cappuccino.id, quantity: 1, unitPrice: cappuccino.basePrice,
            modifiers: {
              create: [
                { modifierId: chaiRegularId, priceAdjustment: 0 },
                { modifierId: regularMilkId, priceAdjustment: 0 },
                { modifierId: halfSweetId,   priceAdjustment: 0 },
              ],
            },
          },
        ],
      },
    },
  });

  await db.order.create({
    data: {
      outletId: chaiOutlet.id,
      tableId: chaiTables[0].id,
      orderNumber: 5,
      orderType: OrderType.TAKEAWAY,
      status: OrderStatus.CONFIRMED,
      totalPrice: round2(latte.basePrice + 80 + clubSandwich.basePrice),
      totalCals: 670,
      createdAt: new Date("2026-12-10T10:12:00.000Z"),
      items: {
        create: [
          {
            menuItemId: latte.id, quantity: 1, unitPrice: latte.basePrice,
            modifiers: {
              create: [
                { modifierId: chaiLargeId,   priceAdjustment: 80 },
                { modifierId: regularMilkId, priceAdjustment: 0 },
                { modifierId: halfSweetId,   priceAdjustment: 0 },
              ],
            },
          },
          { menuItemId: clubSandwich.id, quantity: 1, unitPrice: clubSandwich.basePrice },
        ],
      },
    },
  });

  // ── Feedback chain for Chai & Bites ──
  const chaiFeedback1 = "Oat milk cappuccino was perfect — just the right sweetness. Cozy atmosphere too!";
  const chaiFeedbackTs1 = new Date("2026-12-10T09:55:00.000Z");
  const chaiBlock1 = buildFeedbackBlock(chaiFeedback1, "0", chaiFeedbackTs1);

  await db.feedback.create({
    data: {
      restaurantId: chai.id,
      orderId: chaiOrder2.id,
      content: chaiFeedback1,
      contentHash: chaiBlock1.contentHash,
      prevHash: "0",
      timestamp: chaiBlock1.timestamp,
      blockHash: chaiBlock1.blockHash,
    },
  });

  const chaiFeedback2 = "Latte was smooth and the croissant was fresh. Best chai experience in F-6!";
  const chaiFeedbackTs2 = new Date("2026-12-10T09:30:00.000Z");
  const chaiBlock2 = buildFeedbackBlock(chaiFeedback2, chaiBlock1.blockHash, chaiFeedbackTs2);

  await db.feedback.create({
    data: {
      restaurantId: chai.id,
      orderId: chaiOrder1.id,
      content: chaiFeedback2,
      contentHash: chaiBlock2.contentHash,
      prevHash: chaiBlock1.blockHash,
      timestamp: chaiBlock2.timestamp,
      blockHash: chaiBlock2.blockHash,
    },
  });

  console.log("     Chai & Bites seeded ✓\n");
  console.log("✅ Seed complete.\n");
  console.log("Demo credentials (password: demo1234):");
  console.log("  Forno Pizza  → owner@fornopizza.com   (OWNER)");
  console.log("               → kitchen@fornopizza.com (KITCHEN_STAFF)");
  console.log("               → waiter@fornopizza.com  (WAITER)");
  console.log("  Chai & Bites → owner@chaibites.com    (OWNER)");
  console.log("               → staff@chaibites.com    (WAITER)");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
