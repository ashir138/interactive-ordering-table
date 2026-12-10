# Technical Audit — Pizza3.14 → White-Label Restaurant SaaS

**Date:** 2026-12-10  
**Purpose:** Map the current Pizza3.14 codebase against Phase 1 MVP requirements. Categorize every file/module as KEEP, MODIFY, REWRITE, DELETE, or NEW.  
**Phase 1 MVP Scope:** Multi-tenant interactive ordering + kitchen management + basic billing.

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Schema & Data Layer](#2-schema--data-layer)
3. [API Routes](#3-api-routes)
4. [Components](#4-components)
5. [Lib / Utilities](#5-lib--utilities)
6. [Infrastructure](#6-infrastructure)
7. [Design System](#7-design-system)
8. [New Modules Required](#8-new-modules-required)
9. [Technical Debt](#9-technical-debt)
10. [Migration Strategy](#10-migration-strategy)
11. [Effort Estimate](#11-effort-estimate)

---

## 1. Executive Summary

**Reusable (~35%):** Real-time architecture (Socket.io server/client), API response helpers, Prisma singleton, feedback hash chain, design system foundations (Tailwind tokens, font pairing, CSS utilities), waiting games, nutrition calculation pattern, shadcn UI primitives.

**Needs Modification (~25%):** Kitchen Kanban board (add tenant scope + configurable workflow), BillPanel (extend for table billing), NutritionPanel (generic items), order API routes (add tenant context), admin stats (scope to restaurant), Socket.io rooms (add restaurant/outlet namespace).

**Needs Rewrite (~20%):** PizzaBuilder → generic OrderBuilder, PizzaCanvas → item visualization (not stacked layers), authentication system, middleware, menu data model, order data model, landing page, admin dashboard.

**New Build (~20%):** Multi-tenant schema (Restaurant/Outlet/Table models), menu management system (categories, items, modifiers), billing module, payment recording, staff management, restaurant onboarding, white-label theming engine, table management UI.

---

## 2. Schema & Data Layer

### Current Schema (prisma/schema.prisma)

| Model | Verdict | Reasoning |
|-------|---------|-----------|
| `MenuItem` | **REWRITE** | Pizza-centric fields (`layerType` enum: BASE/SAUCE/CHEESE/TOPPING). Must become generic: linked to `MenuCategory`, scoped to `Restaurant`. Nutrition fields (calories, protein, fats, carbs) are keepable. |
| `Order` | **MODIFY** | `tableId` is a bare integer — must become a FK to a `Table` model. Needs `restaurantId`/`outletId` scope. Add `orderType` (DINE_IN/TAKEAWAY/DELIVERY). Core fields (status, totalPrice, totalCals, timestamps) are fine. |
| `OrderLayer` | **REWRITE** | Pizza-specific "layer" concept. Replace with `OrderItem` — a generic line item referencing `MenuItem` + quantity + selected modifiers. Drop `zIndex`. |
| `Feedback` | **MODIFY** | Blockchain chain is sound. Add `restaurantId` scope. Keep append-only constraint. |
| `LayerType` enum | **DELETE** | Pizza-specific. Replace with dynamic `MenuCategory` model. |
| `OrderStatus` enum | **MODIFY** | The 5-step workflow (NEW→PREPARING→BAKING→READY→SERVED) is pizza-specific. Make it configurable per restaurant or use a more generic default: NEW→ACCEPTED→PREPARING→READY→SERVED→COMPLETED. |

### New Models Required

| Model | Purpose |
|-------|---------|
| `Restaurant` | Tenant root. Name, slug, logo, theme config, subscription tier, created/updated timestamps. |
| `Outlet` | Physical location belonging to a Restaurant. Address, operating hours, contact info. |
| `Table` | Belongs to Outlet. Number/name, QR code reference, capacity, isActive. Replaces bare `tableId` integer. |
| `User` | Staff accounts. Email, password hash, name, role, linked to Restaurant. |
| `Role` (enum or model) | OWNER, MANAGER, KITCHEN_STAFF, WAITER, CASHIER. |
| `MenuCategory` | Replaces LayerType. Belongs to Restaurant. Name, sortOrder, description, imageUrl, isActive. Examples: "Bases", "Burgers", "Drinks", "Sides". |
| `MenuItem` (redesigned) | Belongs to MenuCategory → Restaurant. Name, description, price, imageUrl, nutrition fields, isAvailable, sortOrder. |
| `ModifierGroup` | Groups of modifiers for a MenuItem. E.g., "Size" (S/M/L), "Extra Cheese", "Spice Level". Belongs to Restaurant. |
| `Modifier` | Individual option within a ModifierGroup. Name, priceAdjustment. |
| `MenuItemModifierGroup` | Join: which ModifierGroups apply to which MenuItems. |
| `OrderItem` | Replaces OrderLayer. FK to Order + MenuItem. Quantity, unitPrice (snapshot), notes. |
| `OrderItemModifier` | Selected modifiers for an OrderItem. FK to OrderItem + Modifier. PriceAdjustment (snapshot). |
| `Bill` | Table-level bill aggregating one or more Orders. Status (OPEN/CLOSED/PAID), totalAmount, paymentMethod, closedAt. |
| `Payment` | Records a payment against a Bill. Amount, method (CASH/CARD/OTHER), reference, timestamp. |

### Enums to Add/Modify

| Enum | Values |
|------|--------|
| `OrderStatus` | NEW, ACCEPTED, PREPARING, READY, SERVED, COMPLETED, CANCELLED |
| `OrderType` | DINE_IN, TAKEAWAY |
| `UserRole` | OWNER, MANAGER, KITCHEN_STAFF, WAITER, CASHIER |
| `PaymentMethod` | CASH, CARD, OTHER |
| `BillStatus` | OPEN, CLOSED, PAID |

### Migration Notes

- The existing PostgreSQL data (Supabase) will be wiped — this is a full schema redesign, not an incremental migration. Fresh `prisma migrate dev` after the new schema is written.
- Seed script needs complete rewrite with multi-tenant demo data: 1-2 demo restaurants, each with outlets, tables, categories, items, modifiers, sample orders, and feedback chain.
- Keep the `connection_limit=1` Supabase guard in `prisma.ts`.

---

## 3. API Routes

### Existing Routes

| Route | Verdict | Notes |
|-------|---------|-------|
| `GET /api/menu` | **MODIFY** | Add `?restaurantId` or derive from subdomain/session. Return categories with nested items instead of flat list. |
| `POST /api/orders` | **REWRITE** | Remove pizza layer validation (BASE required, max 1 SAUCE/CHEESE). Replace with generic validation: items exist, are available, belong to restaurant. Create `OrderItem` rows not `OrderLayer`. |
| `GET /api/orders` | **MODIFY** | Add restaurant/outlet scope. Keep the flexible query params (status, tableId, today). |
| `GET /api/orders/[id]` | **MODIFY** | Add auth + scope check (order belongs to requester's restaurant). |
| `PATCH /api/orders/[id]/status` | **MODIFY** | Add auth. Make status sequence configurable or use the new generic sequence. |
| `POST /api/feedback` | **KEEP** | Core logic is sound. Add `restaurantId` check. |
| `GET /api/admin/stats` | **MODIFY** | Scope all queries to restaurant. Add more business metrics (avg order value trend, top items, peak hours by day). |
| `GET /api/admin/feedback` | **MODIFY** | Scope to restaurant. |
| `POST /api/auth/login` | **REWRITE** | Replace passphrase system with proper email+password auth. JWT or session tokens. |
| `GET /api/menu/famous-combo` | **MODIFY** | Scope to restaurant. Generalize from "pizza combo" to "popular items/combos". |

### New Routes Required

| Route | Purpose |
|-------|---------|
| **Auth** | |
| `POST /api/auth/register` | Restaurant owner registration + initial restaurant creation |
| `POST /api/auth/login` | Email + password login, returns JWT/session |
| `POST /api/auth/logout` | Invalidate session |
| `GET /api/auth/me` | Current user + restaurant context |
| **Restaurant** | |
| `GET /api/restaurant` | Get current restaurant profile |
| `PATCH /api/restaurant` | Update restaurant settings (name, logo, theme) |
| **Outlets** | |
| `GET /api/outlets` | List outlets for restaurant |
| `POST /api/outlets` | Create outlet |
| `PATCH /api/outlets/[id]` | Update outlet |
| **Tables** | |
| `GET /api/tables` | List tables for outlet |
| `POST /api/tables` | Create table |
| `PATCH /api/tables/[id]` | Update table (rename, deactivate) |
| `GET /api/tables/[id]/qr` | Generate QR code for table |
| **Menu Management** | |
| `GET /api/menu/categories` | List categories with items |
| `POST /api/menu/categories` | Create category |
| `PATCH /api/menu/categories/[id]` | Update category |
| `DELETE /api/menu/categories/[id]` | Soft-delete category |
| `POST /api/menu/items` | Create menu item |
| `PATCH /api/menu/items/[id]` | Update menu item (price, availability, image) |
| `DELETE /api/menu/items/[id]` | Soft-delete item |
| `POST /api/menu/modifier-groups` | Create modifier group |
| `PATCH /api/menu/modifier-groups/[id]` | Update modifier group |
| **Billing** | |
| `POST /api/bills` | Create bill for table (auto-aggregates open orders) |
| `GET /api/bills/[id]` | Get bill details |
| `PATCH /api/bills/[id]/close` | Close bill |
| `POST /api/bills/[id]/pay` | Record payment |
| **Staff** | |
| `GET /api/staff` | List staff for restaurant |
| `POST /api/staff` | Invite/create staff member |
| `PATCH /api/staff/[id]` | Update role/permissions |
| `DELETE /api/staff/[id]` | Deactivate staff |
| **Reports** | |
| `GET /api/reports/daily` | Daily sales summary |
| `GET /api/reports/items` | Item-level sales breakdown |

### API Architecture Notes

- All mutation routes must require auth (JWT middleware).
- Customer-facing routes (`GET /api/menu`, `POST /api/orders`, `POST /api/feedback`) remain public but scoped to restaurant via table's outlet→restaurant chain.
- Admin/staff routes require `UserRole` check.
- Keep the `ok()`/`fail()` response helper pattern — it's clean.
- Keep Swagger annotations — they're valuable for documentation.

---

## 4. Components

### Pizza Builder Group (src/components/pizza-builder/)

| Component | Verdict | Notes |
|-----------|---------|-------|
| `PizzaBuilder.tsx` (680 lines) | **REWRITE** | Orchestrator component. The step-by-step flow pattern is reusable but the implementation is pizza-specific (DOUGH→SIZE→SAUCE→CHEESE→TOPPINGS→REVIEW). Rewrite as `OrderBuilder` with dynamic steps driven by menu categories. |
| `PizzaCanvas.tsx` | **REWRITE** | Stacked circular layer rendering is pizza-specific. For a generic restaurant: show selected items as a visual cart/preview — not stacked circles. The GSAP animation patterns (pop-in, glow) are reusable. |
| `RotatingOrbit.tsx` | **MODIFY** | The orbit interaction pattern is a strong UX differentiator. Keep the concept but make it work for any category's items (not just pizza layers). The drag-to-add, tap-to-add, and rotation mechanics are solid. |
| `BuildStepper.tsx` | **MODIFY** | Step indicator UI. Make steps dynamic (driven by menu categories, not hardcoded DOUGH/SIZE/etc). |
| `DoughStep.tsx` | **DELETE** | Pizza-specific. |
| `SizeStep.tsx` | **MODIFY** | Size selection is generic (S/M/L applies to many restaurants). Rewrite as a modifier selection step. |
| `OrbitStep.tsx` | **KEEP** | Generic step label/helper text component. Already flexible. |
| `ReviewStep.tsx` | **MODIFY** | Order review before placing. Remove pizza-specific rows (Dough/Sauce/Cheese). Make rows dynamic based on selected items. |
| `IngredientDetail.tsx` | **MODIFY** | Left panel showing item details. Already fairly generic — receives a `MenuItem` and displays it. Add modifier display. |
| `BillPanel.tsx` | **MODIFY** | Right panel with live total. Already generic in concept. Extend for modifier price adjustments and quantity. |
| `NutritionPanel.tsx` | **KEEP** | Pure display of nutrition totals. Works with any `MenuItem[]`. |
| `IntroOverlay.tsx` | **MODIFY** | Loading/intro animation. Make branding configurable (not "Pizza3.14"). |
| `WaitingPhase.tsx` | **MODIFY** | Post-order waiting screen. Remove "Pizza3.14" branding. Make restaurant-aware. |
| `ServedPhase.tsx` | **MODIFY** | Post-served feedback prompt. Same — remove hardcoded branding. |
| `OrderStatusTracker.tsx` | **MODIFY** | Status progress bar. Make status steps configurable. |
| `FeedbackForm.tsx` | **KEEP** | Generic feedback textarea + submit. Already clean. |

### Kitchen Group (src/components/kitchen/)

| Component | Verdict | Notes |
|-----------|---------|-------|
| `KitchenBoard.tsx` | **MODIFY** | Core Kanban logic is solid. Add restaurant/outlet scope. Make status columns configurable. The @dnd-kit + Socket.io + optimistic updates pattern is production-quality. |
| `KanbanColumn.tsx` | **MODIFY** | Add configurable column styling per status. |
| `OrderCard.tsx` | **MODIFY** | Display generic `OrderItem` list instead of pizza layers. Add order notes, table info. |
| `KitchenHeader.tsx` | **MODIFY** | Add restaurant name, outlet selector. |

### Admin Group (src/components/admin/)

| Component | Verdict | Notes |
|-----------|---------|-------|
| `AdminSidebar.tsx` | **MODIFY** | Add new sections: Tables, Staff, Billing, Reports. Make navigation dynamic. |
| `OverviewSection.tsx` | **MODIFY** | Dashboard stats. Add more business metrics. Scope to restaurant. |
| `FeedbackSection.tsx` | **MODIFY** | Scope to restaurant. Keep chain verification. |
| `OrdersSection.tsx` | **MODIFY** | Scope to restaurant. Display generic items not pizza layers. |
| `MenuSection.tsx` | **REWRITE** | Current: simple toggle `isAvailable`. Needs: full CRUD for categories, items, modifiers, image upload, pricing. This is a major new feature. |
| `SettingsSection.tsx` | **REWRITE** | Add restaurant profile, theming, outlet management, staff management. |

### Landing Page (src/components/landing/)

| Component | Verdict | Notes |
|-----------|---------|-------|
| `LandingPage.tsx` | **REWRITE** | Currently Pizza3.14 branded. Needs to become the SaaS marketing page OR be replaced with restaurant-specific branded page. |
| `Navbar.tsx` | **REWRITE** | Same. |
| All section components (7 files) | **REWRITE** | Hero, Story, Problem, Solution, Features, HowItWorks, FinalCTA — all Pizza3.14 specific. |

### Waiting Games (src/components/waiting/)

| Component | Verdict | Notes |
|-----------|---------|-------|
| `WaitingGames.tsx` | **KEEP** | Container. Generic. |
| `TicTacToe.tsx` | **KEEP** | Client-only game. Restaurant-agnostic. |
| `PizzaTrivia.tsx` | **MODIFY** | Rename to generic food/fun trivia. Remove pizza-specific questions. |

### UI Primitives (src/components/ui/)

| Component | Verdict |
|-----------|---------|
| `button.tsx`, `label.tsx`, `tabs.tsx`, `separator.tsx`, `card.tsx`, `input.tsx`, `badge.tsx`, `textarea.tsx` | **KEEP** — shadcn primitives, fully reusable |

### Other

| Component | Verdict | Notes |
|-----------|---------|-------|
| `PostHogProvider.tsx` | **KEEP** | Analytics wrapper. Generic. |
| `StatusBadge.tsx` | **MODIFY** | Make status colors configurable. |

---

## 5. Lib / Utilities

| File | Verdict | Notes |
|------|---------|-------|
| `prisma.ts` | **KEEP** | Singleton pattern is correct. `connection_limit=1` guard is smart for Supabase. |
| `api-response.ts` | **KEEP** | `ok()`/`fail()` helpers. Clean and generic. |
| `hash.ts` | **KEEP** | Server-side SHA-256. Used by feedback chain. |
| `hash-browser.ts` | **KEEP** | Client-side SHA-256 (Web Crypto). Used by chain verifier. |
| `nutrition.ts` | **KEEP** | `computeTotals()` works with any `MenuItem[]`. |
| `layer-rules.ts` | **REWRITE** | Pizza-specific: `addLayer` enforces BASE/SAUCE/CHEESE/TOPPING rules. Replace with generic cart logic: `addItem(cart, item, qty)`, `removeItem(cart, itemId)`, `updateQuantity()`. No layer-type constraints. |
| `pizza-size.ts` | **DELETE** | Pizza-specific size constants. Size becomes a modifier in the new system. |
| `pizza-assets.ts` | **DELETE** | `cutoutUrl()` maps `.jpg` → `.png` cutouts. Pizza-specific asset convention. |
| `socket-server.ts` | **MODIFY** | Add restaurant/outlet room namespacing: `restaurant-${id}:kitchen`, `restaurant-${id}:table-${tableId}`. Keep the global singleton + hot-reload guard. |
| `socket-client.ts` | **KEEP** | Browser singleton. Generic. |
| `posthog.ts` | **KEEP** | Analytics. Generic. |
| `combo.ts` | **MODIFY** | `computeTopCombo()` logic is sound. Scope to restaurant. Generalize from "pizza combo" to "popular order". |
| `swagger.ts` | **KEEP** | API docs generation. |
| `utils.ts` | **KEEP** | shadcn `cn()` utility. |

### New Lib Modules Required

| Module | Purpose |
|--------|---------|
| `auth.ts` | JWT signing/verification, password hashing (bcrypt), session management |
| `tenant.ts` | Extract restaurant context from request (subdomain, path, or token) |
| `cart.ts` | Generic cart logic replacing `layer-rules.ts` — add/remove/update items with modifiers |
| `permissions.ts` | Role-based access control checks |
| `qr.ts` | QR code generation for tables |
| `billing.ts` | Bill calculation — aggregate orders, apply discounts, compute totals |
| `theme.ts` | Load restaurant theme config (colors, logo, fonts) |

---

## 6. Infrastructure

| File | Verdict | Notes |
|------|---------|-------|
| `server.ts` | **KEEP** | Custom Node HTTP server + Socket.io. Required for real-time. Works on Railway. |
| `middleware.ts` | **REWRITE** | Current: passphrase cookie validation. Replace with JWT/session token validation. Add restaurant context extraction. Keep Edge-compatible (Web Crypto). |
| `tailwind.config.ts` | **MODIFY** | Current tokens (ember, cheese, void, etc.) become defaults. Add CSS variable overrides per restaurant theme. |
| `globals.css` | **MODIFY** | Pizza-specific classes (`.forno-*`, `.pizza-base-disc`) become the default theme. Add a theming layer: restaurants can override `--primary`, `--accent`, etc. |
| `layout.tsx` | **MODIFY** | Make font loading dynamic per restaurant theme (or keep Fraunces+Hanken as elegant defaults). |
| `next.config.mjs` | **KEEP** | Standard Next.js config. |
| `vercel.json` | **DELETE** | Not using Vercel (Socket.io needs persistent server). Railway config instead. |
| `.env.example` | **MODIFY** | Add `JWT_SECRET`, remove `KITCHEN_PASSPHRASE`/`ADMIN_PASSPHRASE`. Add optional Stripe keys for Phase 2. |

### Deployment

- **Current:** Railway-ready (custom `server.ts`). Keep this.
- **Phase 1:** Single Railway instance + Supabase PostgreSQL. Adequate for pilot.
- **Phase 2+:** Consider Railway scaling or move to containerized deployment.

---

## 7. Design System

### What's Reusable

The "forno" design language is high-quality and restaurant-appropriate:

- **Color tokens:** ember, cheese, tomato, void, glass, frost, cream — warm food-service palette. These become the default theme.
- **CSS utilities:** `.forno-panel`, `.forno-cta`, `.forno-room`, `.forno-spotlight` — premium glass/glow aesthetics. Keep as the default look.
- **Typography:** Fraunces (display) + Hanken Grotesk (UI) pairing is excellent. Keep as default.
- **Animations:** GSAP patterns for item pop-in, orbit rotation, count-up numbers, status celebrations. All reusable.
- **Status colors:** `status-new`, `status-preparing`, `status-baking`, `status-ready`, `status-served` — extend to new statuses.

### What Needs Theming

For white-label, restaurants must override:

| Token | Default (current) | Override mechanism |
|-------|-------------------|-------------------|
| `--primary` | ember (`hsl(24 95% 53%)`) | Restaurant theme config → CSS variables |
| `--accent` | cheese (`hsl(42 92% 62%)`) | Same |
| Logo | Pizza3.14 | Restaurant `logoUrl` from DB |
| App name | "Pizza3.14" | Restaurant `name` from DB |
| Fonts | Fraunces + Hanken | Optional override via theme config |

### Approach

CSS custom properties are already used (`:root` variables in `globals.css`). The theming system injects restaurant-specific overrides at the layout level:

```css
/* Default (shipped) */
:root { --primary: 24 95% 53%; }

/* Per-restaurant override (injected server-side) */
:root { --primary: 142 70% 45%; /* Cheezious green */ }
```

---

## 8. New Modules Required (Don't Exist Yet)

Ranked by dependency order (must build in this sequence):

| # | Module | Scope | Depends On |
|---|--------|-------|------------|
| 1 | **Multi-tenant schema** | Restaurant, Outlet, Table, User, Role models + seed data | Nothing |
| 2 | **Auth system** | Registration, login, JWT, role middleware | Schema |
| 3 | **Menu management** | Categories, items, modifiers CRUD + admin UI | Schema, Auth |
| 4 | **Generic ordering** | OrderBuilder UI, cart logic, order creation | Menu, Schema |
| 5 | **Kitchen management** | Kanban board with tenant scope | Orders, Auth |
| 6 | **Billing** | Table bills, payment recording, receipt | Orders, Auth |
| 7 | **Admin dashboard** | Stats, reports, settings | All above |
| 8 | **White-label theming** | Per-restaurant branding | Restaurant model |
| 9 | **Table management** | Table CRUD, QR codes | Schema, Auth |
| 10 | **Restaurant onboarding** | Signup flow, initial setup wizard | Auth, Schema |

---

## 9. Technical Debt

Issues to fix regardless of feature work:

| Issue | Severity | Notes |
|-------|----------|-------|
| **No test suite** | High | Zero tests. Need at minimum: unit tests for `computeTotals`, `sha256`, cart logic; API integration tests for order creation + status advance; E2E test for ordering flow. |
| **API routes not auth-gated** | High | Kitchen/admin API routes can be called by anyone. Only page navigation is protected by middleware. All mutation routes need JWT auth. |
| **No input sanitization** | Medium | Feedback content, menu item names — no XSS prevention beyond React's default escaping. Add sanitization at API boundary. |
| **No rate limiting** | Medium | `POST /api/orders` and `POST /api/feedback` have no throttling. Add rate limits. |
| **No error boundary** | Low | `global-error.tsx` exists (Sentry) but no per-page error boundaries. |
| **No loading states on pages** | Low | Kitchen and admin pages show blank while fetching. Add skeletons. |
| **Swagger annotations incomplete** | Low | Some routes have Swagger docs, but schema references (`$ref`) point to undefined schemas. |

---

## 10. Migration Strategy

### Recommended Approach: Incremental Rebuild on `dev` Branch

Do NOT attempt to refactor the existing code in-place. The schema changes are too fundamental (pizza layers → generic items). Instead:

1. **Keep the current app working on `main`** as a reference and demo.
2. **On `dev` branch:** build the new system module by module.
3. **Port forward** reusable pieces (Socket.io setup, GSAP patterns, design tokens, UI primitives, hash chain, nutrition logic).
4. **New schema first** — write the multi-tenant Prisma schema and seed before touching any UI.
5. **Build API routes** against the new schema.
6. **Build UI** against the new API routes, porting component patterns (not code) from the old builder.

### File Structure Evolution

```
src/
  app/
    (marketing)/          ← SaaS landing/marketing pages
    (auth)/               ← Login, register, onboarding
    [restaurant]/         ← Dynamic restaurant slug
      table/[tableId]/    ← Customer ordering (public)
      kitchen/            ← Kitchen board (staff auth)
      admin/              ← Restaurant admin (owner/manager auth)
    api/
      auth/               ← Login, register, me, logout
      restaurant/         ← Restaurant profile
      outlets/            ← Outlet CRUD
      tables/             ← Table CRUD + QR
      menu/               ← Categories, items, modifiers
      orders/             ← Order CRUD + status
      bills/              ← Billing + payments
      feedback/           ← Feedback chain
      staff/              ← Staff management
      reports/            ← Analytics
  components/
    ordering/             ← Generic OrderBuilder (replaces pizza-builder/)
    kitchen/              ← Kitchen Kanban
    admin/                ← Admin dashboard sections
    billing/              ← Bill display, payment forms
    waiting/              ← Games (kept)
    ui/                   ← shadcn primitives (kept)
    shared/               ← StatusBadge, ThemeProvider, etc.
  lib/
    prisma.ts             ← kept
    auth.ts               ← NEW: JWT, password hashing
    tenant.ts             ← NEW: restaurant context
    cart.ts               ← NEW: replaces layer-rules.ts
    permissions.ts        ← NEW: RBAC
    billing.ts            ← NEW: bill calculations
    hash.ts               ← kept
    hash-browser.ts       ← kept
    nutrition.ts          ← kept
    socket-server.ts      ← modified
    socket-client.ts      ← kept
    api-response.ts       ← kept
    combo.ts              ← modified
    posthog.ts            ← kept
    theme.ts              ← NEW: white-label theming
  types/
    index.ts              ← REWRITE with new models
```

---

## 11. Effort Estimate

Rough sizing for Phase 1 MVP (experienced developer, full-time):

| Module | Effort | Notes |
|--------|--------|-------|
| Schema redesign + seed | 2–3 days | Foundation — everything depends on this |
| Auth system | 2–3 days | Registration, login, JWT middleware, RBAC |
| Menu management (API + UI) | 3–4 days | Categories, items, modifiers CRUD |
| Generic ordering (API + UI) | 4–5 days | The big piece — OrderBuilder, cart, order creation |
| Kitchen management | 2 days | Modify existing Kanban, add tenant scope |
| Billing module | 3–4 days | Bills, payments, receipts |
| Admin dashboard | 3–4 days | Stats, reports, settings, staff management |
| Table management + QR | 1–2 days | CRUD + QR generation |
| White-label theming | 1–2 days | CSS variable injection from restaurant config |
| Testing | 3–4 days | Unit + API integration + basic E2E |
| Polish + pilot prep | 2–3 days | Responsive, tablet optimization, demo data |
| **Total** | **~26–34 days** | ~5–7 weeks full-time |

---

## Appendix: File-by-File Verdict

### Keep As-Is (13 files)
- `src/lib/prisma.ts`
- `src/lib/api-response.ts`
- `src/lib/hash.ts`
- `src/lib/hash-browser.ts`
- `src/lib/nutrition.ts`
- `src/lib/socket-client.ts`
- `src/lib/posthog.ts`
- `src/lib/utils.ts`
- `src/lib/swagger.ts`
- `src/components/ui/*` (8 files)
- `src/components/PostHogProvider.tsx`
- `src/components/pizza-builder/FeedbackForm.tsx`
- `src/components/pizza-builder/NutritionPanel.tsx`
- `src/components/pizza-builder/OrbitStep.tsx`
- `src/components/waiting/WaitingGames.tsx`
- `src/components/waiting/TicTacToe.tsx`
- `server.ts`

### Modify (19 files)
- `src/lib/socket-server.ts`
- `src/lib/combo.ts`
- `src/app/api/menu/route.ts`
- `src/app/api/orders/route.ts` (GET only)
- `src/app/api/orders/[id]/route.ts`
- `src/app/api/orders/[id]/status/route.ts`
- `src/app/api/feedback/route.ts`
- `src/app/api/admin/stats/route.ts`
- `src/app/api/admin/feedback/route.ts`
- `src/components/pizza-builder/RotatingOrbit.tsx`
- `src/components/pizza-builder/BuildStepper.tsx`
- `src/components/pizza-builder/ReviewStep.tsx`
- `src/components/pizza-builder/IngredientDetail.tsx`
- `src/components/pizza-builder/BillPanel.tsx`
- `src/components/pizza-builder/WaitingPhase.tsx`
- `src/components/pizza-builder/ServedPhase.tsx`
- `src/components/pizza-builder/OrderStatusTracker.tsx`
- `src/components/pizza-builder/IntroOverlay.tsx`
- `src/components/kitchen/KitchenBoard.tsx` (+ KanbanColumn, OrderCard, KitchenHeader)
- `src/components/admin/*` (OverviewSection, FeedbackSection, OrdersSection, AdminSidebar)
- `src/components/StatusBadge.tsx`
- `src/components/waiting/PizzaTrivia.tsx`
- `tailwind.config.ts`
- `globals.css`
- `src/app/layout.tsx`
- `.env.example`

### Rewrite (12 files)
- `prisma/schema.prisma`
- `prisma/seed.ts`
- `src/types/index.ts`
- `src/middleware.ts`
- `src/lib/layer-rules.ts` → `src/lib/cart.ts`
- `src/app/api/auth/login/route.ts`
- `src/app/api/orders/route.ts` (POST)
- `src/components/pizza-builder/PizzaBuilder.tsx` → `OrderBuilder.tsx`
- `src/components/pizza-builder/PizzaCanvas.tsx` → item visualization
- `src/components/admin/MenuSection.tsx`
- `src/components/admin/SettingsSection.tsx`
- `src/components/landing/*` (all 9 files)
- `src/app/login/page.tsx`

### Delete (4 files)
- `src/lib/pizza-size.ts`
- `src/lib/pizza-assets.ts`
- `src/components/pizza-builder/DoughStep.tsx`
- `vercel.json`

### New (~25+ files)
- Auth system (lib + API routes + components)
- Tenant system (lib + middleware)
- Menu management (API routes + admin components)
- Billing module (lib + API routes + components)
- Staff management (API routes + components)
- Table management (API routes + components)
- Restaurant onboarding flow
- White-label theme engine
- QR code generation
- Test suite
