# Schema Design — Multi-Tenant Restaurant SaaS

**Date:** 2026-12-10  
**Status:** Planning (not yet implemented)  
**Implements:** Phase 1 MVP — multi-tenant ordering + kitchen + billing

---

## 1. Design Decisions

### 1.1 IDs: CUIDs over Auto-increment Integers

The current schema uses `Int @id @default(autoincrement())`. The new schema uses `String @id @default(cuid())`.

**Why:**
- No sequential enumeration (a customer can't guess other order IDs)
- Globally unique without coordination (important for future sharding)
- URL-safe (no hyphens like UUIDs, 25 chars vs 36)
- Time-sortable (CUIDs encode creation order)

**Exception:** `Order.orderNumber` is a sequential Int for human-readable display ("#001", "#002"). It resets daily per outlet and is NOT the primary key.

### 1.2 Money: Float with Rounding (Phase 1)

Using `Float` for all monetary fields (`basePrice`, `unitPrice`, `totalPrice`, etc.) with `Math.round(x * 100) / 100` rounding. 

**Why not Decimal:** Prisma's `Decimal` type returns a `Prisma.Decimal` object (not a plain `number`), which adds serialization friction throughout the app. For Phase 1 with PKR amounts, Float precision is sufficient. Phase 2 can migrate to integer-cents or Decimal if needed.

### 1.3 Multi-Tenancy: Restaurant → Outlet → Table

```
Restaurant (tenant root)
  └── Outlet (physical location)
        └── Table (ordering point)
              └── Order → Bill → Payment
```

**Restaurant** is the billing/subscription entity. All data is scoped here.  
**Outlet** represents a physical location. Phase 1 supports multiple outlets per restaurant in the schema, but the UI focuses on single-outlet management. Multi-outlet admin is Phase 2.  
**Table** belongs to an outlet and has a unique `qrToken` for QR-code-based ordering URLs.

### 1.4 Menu: Category-Driven, Not Pizza-Specific

The current schema uses `LayerType` enum (BASE/SAUCE/CHEESE/TOPPING). This is replaced with a dynamic `MenuCategory` model.

Each category has behavior fields:
- `minItems` / `maxItems` — selection constraints (e.g., "pick exactly 1 base", "pick 0–many toppings")
- `isBuilderStep` — whether this category appears as a step in the visual builder flow
- `displayMode` — how items are presented: `orbit` (rotating ring), `grid` (card grid), or `list`

This means the visual builder is data-driven:
- A pizza restaurant: Bases (orbit, required 1) → Sauces (orbit, optional 1) → Cheese (orbit, optional 1) → Toppings (orbit, unlimited)
- A burger joint: Buns (orbit, required 1) → Patties (orbit, required 1) → Toppings (grid, unlimited)
- A cafe: No builder steps — just browsable categories (Drinks, Pastries, Sandwiches) in grid/list mode

**Non-builder categories** (isBuilderStep=false) appear in a separate "Add More" menu section — drinks, sides, desserts that don't fit a step-by-step flow.

### 1.5 Modifiers: Restaurant-Level Groups Linked to Items

Modifiers handle item customization: sizes, extras, spice levels, etc.

```
ModifierGroup (restaurant-level, e.g., "Size", "Spice Level")
  └── Modifier (individual option, e.g., "Small +$0", "Large +$200")

MenuItem ←→ ModifierGroup (many-to-many via MenuItemModifierGroup)
```

A `ModifierGroup` defines:
- `isRequired` — must the customer pick something?
- `minSelections` / `maxSelections` — 1/1 = radio (pick one), 0/3 = checkboxes (pick up to 3)
- `priceAdjustment` on each `Modifier` — how much it adds/subtracts from the item price

**Example — Pizza:**
- Item: "Classic Dough" ($500)
- ModifierGroup "Size": Small (-$100), Medium (+$0), Large (+$200) — required, pick 1
- ModifierGroup "Extra Toppings": Extra Cheese (+$150), Double Meat (+$250) — optional, pick any

**Example — Coffee:**
- Item: "Latte" ($350)
- ModifierGroup "Size": Regular (+$0), Large (+$100) — required, pick 1
- ModifierGroup "Milk": Regular (+$0), Oat (+$50), Almond (+$50) — required, pick 1
- ModifierGroup "Extras": Extra Shot (+$80), Vanilla Syrup (+$60) — optional, pick any

### 1.6 Orders: Generic Items, Not Layers

`OrderLayer` (pizza-specific, with zIndex) is replaced by `OrderItem` — a standard line item:
- References a `MenuItem` and has `quantity`
- `unitPrice` is a **snapshot** of `MenuItem.basePrice` at order time (prices may change later)
- Selected modifiers are stored in `OrderItemModifier` with their own `priceAdjustment` snapshot

**Price snapshots are critical:** If a restaurant changes their menu prices, existing orders retain their original pricing.

### 1.7 Order Status Workflow

```
PENDING → CONFIRMED → PREPARING → READY → SERVED
                                           ↘ CANCELLED (from PENDING or CONFIRMED only)
```

| Status | Meaning | Who triggers |
|--------|---------|-------------|
| PENDING | Customer submitted order | System (on order creation) |
| CONFIRMED | Kitchen accepted the order | Kitchen staff (or auto-confirm) |
| PREPARING | Kitchen is working on it | Kitchen staff |
| READY | Food is ready for pickup/delivery to table | Kitchen staff |
| SERVED | Delivered to customer | Waiter / kitchen staff |
| CANCELLED | Order was cancelled | Staff (only from PENDING/CONFIRMED) |

**Auto-confirm:** `Outlet.autoConfirmOrders` flag. If true, orders skip PENDING and are created as CONFIRMED directly. Most small dine-in restaurants want this. Larger operations may want manual confirmation.

### 1.8 Billing: Table-Level Aggregation

```
Table → Bill (one open bill at a time per table)
  └── Order (1 or more orders linked to the bill)
  └── Payment (1 or more payments to settle)
```

- A `Bill` is created when the table is ready to pay (or auto-created with the first order)
- Multiple orders at the same table are aggregated into one bill
- `Bill.subtotal` = sum of all linked orders' `totalPrice`
- `Bill.taxAmount` = subtotal × restaurant's `taxRate`
- `Bill.totalAmount` = subtotal + taxAmount - discountAmount
- Payments can be split (multiple Payment records against one Bill)
- Bill status: OPEN → CLOSED (ready for payment) → PAID (all payments received)

### 1.9 Feedback Chain: Per-Restaurant Scoping

The blockchain-style feedback chain is kept but scoped per restaurant. Each restaurant has its own genesis block (prevHash = "0"). The chain integrity is verifiable per-restaurant.

### 1.10 Soft Deletes: isActive Flag

No `deletedAt` timestamps. Items, categories, tables, users, etc. use `isActive: Boolean` to soft-delete. Historical references (OrderItem → MenuItem) remain valid because the join is by ID, not by active status.

---

## 2. Entity Relationship Summary

```
Restaurant ─┬── Outlet ─┬── Table ─┬── Order ──── OrderItem ──── OrderItemModifier
             │           │          │       └──── Feedback
             │           │          └── Bill ──── Payment
             │           │                 └──── Order (backref)
             │           └── (auto-confirm config)
             │
             ├── User (staff with roles)
             │
             ├── MenuCategory ──── MenuItem ──┬── ModifierGroup (via join)
             │                                 │     └── Modifier
             │                                 └── OrderItem (backref)
             │
             ├── ModifierGroup ──── Modifier
             │
             └── Feedback (chain, scoped)
```

---

## 3. URL Routing Convention

Customer-facing URLs use the restaurant slug and table QR token:

```
/{restaurant-slug}/table/{qr-token}     → Customer ordering
/{restaurant-slug}/kitchen               → Kitchen board (staff auth)
/{restaurant-slug}/admin                 → Admin dashboard (owner/manager auth)
/{restaurant-slug}/admin/menu            → Menu management
/{restaurant-slug}/admin/tables          → Table management
/{restaurant-slug}/admin/staff           → Staff management
/{restaurant-slug}/admin/billing         → Billing & payments
/{restaurant-slug}/admin/reports         → Reports & analytics
/{restaurant-slug}/admin/settings        → Restaurant settings & theming
```

API routes include restaurant context:
```
/api/r/{restaurant-slug}/menu           → Public menu for this restaurant
/api/r/{restaurant-slug}/orders         → Orders (scoped by auth)
```

Or, context is derived from the authenticated user's `restaurantId` for staff APIs.

---

## 4. Seed Data Plan

The seed script should create a complete demo scenario:

### Restaurant 1: "Forno Pizza" (pizza restaurant — showcases the builder)
- 1 outlet ("Main Branch")
- 6 tables
- Categories (all builder steps):
  - "Bases" (required 1, orbit) — 3 items
  - "Sauces" (required 1, orbit) — 3 items
  - "Cheese" (required 1, orbit) — 2 items
  - "Toppings" (optional unlimited, orbit) — 7 items
- Categories (browse):
  - "Drinks" (grid) — 4 items
  - "Sides" (grid) — 3 items
- Modifier groups: "Size" (S/M/L, required)
- 8 historical orders across all statuses
- 2 feedback blocks (genesis chain)
- 1 owner user, 1 kitchen staff user

### Restaurant 2: "Chai & Bites" (cafe — showcases non-pizza flexibility)
- 1 outlet
- 4 tables
- Categories (no builder steps — all browse):
  - "Hot Drinks" (grid) — 5 items
  - "Cold Drinks" (grid) — 4 items
  - "Sandwiches" (grid) — 3 items
  - "Pastries" (grid) — 4 items
- Modifier groups: "Size" (Reg/Large), "Milk Type" (Regular/Oat/Almond), "Sugar Level" (None/Half/Full)
- 5 historical orders
- 1 owner user

This demonstrates the platform's flexibility — same system, completely different restaurant types.

---

## 5. Index Strategy

Indexes are designed for the primary query patterns:

| Query Pattern | Index |
|--------------|-------|
| Kitchen board: orders by outlet + status + today | `Order(outletId)`, `Order(status)`, `Order(createdAt)` |
| Customer view: orders by table | `Order(tableId)` |
| Menu loading: categories by restaurant | `MenuCategory(restaurantId)` |
| Menu loading: items by category | `MenuItem(categoryId)` |
| Auth: user lookup | `User(email)` unique, `User(restaurantId)` |
| Table QR scan | `Table(qrToken)` unique |
| Billing: open bills by table | `Bill(tableId)`, `Bill(status)` |
| Order items | `OrderItem(orderId)` |
| Feedback chain | `Feedback(restaurantId)` |

Composite indexes can be added based on actual query performance in production.

---

## 6. What This Schema Replaces

| Old (Pizza3.14) | New (SaaS) | Change Type |
|-----------------|------------|-------------|
| `LayerType` enum | `MenuCategory` model | Enum → dynamic model |
| `MenuItem.layerType` | `MenuItem.categoryId` | Hardcoded type → FK to category |
| `OrderLayer` + `zIndex` | `OrderItem` + `quantity` | Pizza layers → generic line items |
| `Order.tableId` (bare Int) | `Order.tableId` (FK to Table) | Integer → proper relation |
| — | `Restaurant` | NEW: tenant root |
| — | `Outlet` | NEW: physical location |
| — | `Table` | NEW: proper table model with QR |
| — | `User` | NEW: staff accounts |
| — | `ModifierGroup` / `Modifier` | NEW: item customization |
| — | `Bill` / `Payment` | NEW: billing |
| `OrderStatus` (5 values) | `OrderStatus` (6 values) | Added CONFIRMED, CANCELLED; renamed NEW→PENDING |

---

## 7. Implementation Checklist (for Sonnet)

The following steps implement this schema on the `dev` branch:

1. **Replace schema:** Copy `prisma/schema.new.prisma` → `prisma/schema.prisma`
2. **Update .env:** Ensure `DATABASE_URL` points to a fresh Supabase database (or reset existing)
3. **Generate migration:** `npx prisma migrate dev --name multi-tenant-schema`
4. **Generate client:** `npx prisma generate`
5. **Rewrite seed script:** New `prisma/seed.ts` creating the two demo restaurants with full data (see Section 4)
6. **Rewrite types:** Update `src/types/index.ts` to match the new models (reference `docs/SCHEMA_TYPES.ts`)
7. **Run seed:** `npm run db:seed`
8. **Verify:** `npx prisma studio` — confirm all tables exist with correct relationships

**Files to create/modify:**
- `prisma/schema.prisma` — overwrite with new schema
- `prisma/seed.ts` — full rewrite
- `src/types/index.ts` — full rewrite
- `.env.example` — add JWT_SECRET, remove KITCHEN_PASSPHRASE/ADMIN_PASSPHRASE

**Files to delete:**
- `prisma/schema.new.prisma` — after copying to schema.prisma
- All existing migration files in `prisma/migrations/` — fresh start
