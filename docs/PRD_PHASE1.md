# Product Requirements Document — Phase 1 MVP

**Product:** White-Label Restaurant Ordering & Management Platform  
**Codename:** Pizza3.14 SaaS (internal only — customer-facing name TBD)  
**Date:** 2026-12-10  
**Status:** Planning  
**Author:** Ali (Ashir)

---

## Table of Contents

1. [Product Vision](#1-product-vision)
2. [Phase 1 Scope](#2-phase-1-scope)
3. [User Roles & Permissions](#3-user-roles--permissions)
4. [Module 1: Authentication & Onboarding](#4-module-1-authentication--onboarding)
5. [Module 2: Menu Management](#5-module-2-menu-management)
6. [Module 3: Customer Ordering](#6-module-3-customer-ordering)
7. [Module 4: Kitchen Management](#7-module-4-kitchen-management)
8. [Module 5: Billing & Payments](#8-module-5-billing--payments)
9. [Module 6: Admin Dashboard](#9-module-6-admin-dashboard)
10. [Module 7: Table Management](#10-module-7-table-management)
11. [Module 8: Staff Management](#11-module-8-staff-management)
12. [Module 9: White-Label Theming](#12-module-9-white-label-theming)
13. [Module 10: Real-Time System](#13-module-10-real-time-system)
14. [Module 11: Feedback Ledger](#14-module-11-feedback-ledger)
15. [Non-Functional Requirements](#15-non-functional-requirements)
16. [Page Structure & Routing](#16-page-structure--routing)
17. [Out of Scope (Phase 1)](#17-out-of-scope-phase-1)
18. [Success Criteria](#18-success-criteria)

---

## 1. Product Vision

A white-label SaaS platform that gives any restaurant — from a single-location cafe to a multi-outlet chain — an interactive digital ordering experience, real-time kitchen management, and basic billing, all under the restaurant's own brand.

**Phase 1 delivers:** A single-outlet restaurant can sign up, configure their menu, place tablets on tables, and have customers ordering, kitchen staff fulfilling, and waiters billing — all within one system.

**Who it's for (Phase 1):**
- Small to mid-size dine-in restaurants in Pakistan
- Restaurants that want to modernize their table ordering without expensive POS hardware
- Pilot candidate: a restaurant willing to test the full flow in a real outlet

**What makes it different:**
- Interactive visual ordering (orbit builder, drag-to-add, GSAP animations) vs. boring form-based menus
- Waiting games reduce perceived wait time and improve customer satisfaction
- Tamper-evident feedback chain builds trust with restaurant owners
- White-label: looks like the restaurant's own branded app, not a third-party tool

---

## 2. Phase 1 Scope

### In Scope

| Module | Description |
|--------|-------------|
| Auth & Onboarding | Registration, login, JWT, guided first-time setup |
| Menu Management | Categories, items, modifiers — full CRUD with image upload |
| Customer Ordering | Visual builder (data-driven steps), browsable menu, cart, order placement |
| Kitchen Management | Kanban board, real-time order updates, status advancement |
| Billing | Table bills, tax calculation, discount entry, payment recording |
| Admin Dashboard | Stats overview, order history, feedback ledger, settings |
| Table Management | Table CRUD, QR code generation and display |
| Staff Management | Invite/create staff, assign roles, activate/deactivate |
| White-Label Theming | Per-restaurant colors, logo, name injection |
| Real-Time | Socket.io push for order and status events |
| Feedback | Post-service feedback with blockchain-style integrity chain |

### Not in Scope (see Section 17)

Payment gateway processing, delivery management, multi-outlet admin, inventory, loyalty, push/email notifications, printer integration, advanced analytics, offline mode.

---

## 3. User Roles & Permissions

### Role Definitions

| Role | Who | Access Level |
|------|-----|-------------|
| **Customer** | Diner at a table | Public — no login. Scoped to their table via QR token. |
| **Owner** | Restaurant owner | Full access to everything. Created at registration. |
| **Manager** | Shift/location manager | All operational access. Cannot delete the restaurant or manage the owner account. |
| **Kitchen Staff** | Chefs, cooks | Kitchen board only. View orders, advance status. |
| **Waiter** | Front-of-house | View orders, mark as served, create/close bills. |
| **Cashier** | Payment desk | Billing focus. Create/close bills, record payments, view payment history. |

### Permissions Matrix

| Action | Customer | Kitchen Staff | Waiter | Cashier | Manager | Owner |
|--------|----------|--------------|--------|---------|---------|-------|
| View public menu | ✅ | — | — | — | — | — |
| Place order | ✅ | — | — | — | — | — |
| View own order status | ✅ | — | — | — | — | — |
| Submit feedback | ✅ | — | — | — | — | — |
| Play waiting games | ✅ | — | — | — | — | — |
| View kitchen board | — | ✅ | ✅ | — | ✅ | ✅ |
| Advance order status | — | ✅ | — | — | ✅ | ✅ |
| Cancel order | — | ✅ | ✅ | — | ✅ | ✅ |
| Mark order as served | — | ✅ | ✅ | — | ✅ | ✅ |
| Create bill | — | — | ✅ | ✅ | ✅ | ✅ |
| Close bill | — | — | ✅ | ✅ | ✅ | ✅ |
| Record payment | — | — | — | ✅ | ✅ | ✅ |
| View payment history | — | — | — | ✅ | ✅ | ✅ |
| Manage menu | — | — | — | — | ✅ | ✅ |
| Manage tables | — | — | — | — | ✅ | ✅ |
| Manage staff | — | — | — | — | ✅ | ✅ |
| View dashboard/reports | — | — | — | — | ✅ | ✅ |
| View feedback ledger | — | — | — | — | ✅ | ✅ |
| Manage restaurant settings | — | — | — | — | — | ✅ |
| Manage theming | — | — | — | — | — | ✅ |

---

## 4. Module 1: Authentication & Onboarding

### 4.1 Registration

**Flow:**
1. User visits `/register`
2. Fills form: name, email, password, restaurant name
3. On submit:
   - Create `Restaurant` with auto-generated slug (from restaurant name)
   - Create `Outlet` ("Main Branch" default)
   - Create `User` (role: OWNER)
   - Create 5 default `Table` records (numbered 1–5)
4. Issue JWT token → redirect to `/{slug}/admin`
5. Show "Welcome" prompt suggesting to set up the menu first

**Validation:**
- Email: valid format, unique
- Password: minimum 8 characters
- Restaurant name: 2–100 characters, generates unique slug
- Slug collision: append `-2`, `-3`, etc.

**Acceptance Criteria:**
- [ ] User can register with email + password + restaurant name
- [ ] Restaurant, outlet, owner user, and 5 tables are created atomically
- [ ] Slug is unique and URL-safe (lowercase, hyphens, no special chars)
- [ ] JWT is issued and stored (httpOnly cookie or localStorage)
- [ ] Redirect to admin dashboard after registration
- [ ] Duplicate email shows clear error message

### 4.2 Login

**Flow:**
1. User visits `/login`
2. Enters email + password
3. Server validates credentials → issues JWT
4. Redirect to `/{slug}/admin` (or `/{slug}/kitchen` based on role)

**JWT Payload:** `{ userId, restaurantId, role, iat, exp }`  
**Token Expiry:** 24 hours  
**Storage:** httpOnly cookie (preferred) or localStorage with XSS mitigations

**Acceptance Criteria:**
- [ ] Staff can log in with email + password
- [ ] Invalid credentials show "Invalid email or password" (no info leakage)
- [ ] JWT is issued with correct role and restaurant context
- [ ] Kitchen staff are redirected to kitchen board, others to admin
- [ ] Sessions expire after 24 hours

### 4.3 Logout

- Clear JWT cookie / localStorage
- Redirect to `/login`

### 4.4 Auth Middleware

- All `/{slug}/admin/*` routes require: OWNER or MANAGER
- All `/{slug}/kitchen` routes require: KITCHEN_STAFF, WAITER, MANAGER, or OWNER
- All `/api/*` mutation routes (except public ordering) require valid JWT
- Customer routes (`/{slug}/table/*`) are public — no auth required
- Invalid/expired token → redirect to `/login`

---

## 5. Module 2: Menu Management

**Who:** Owner, Manager  
**Where:** `/{slug}/admin/menu`

### 5.1 Categories

A category groups menu items. Categories can be "builder steps" (shown in the visual ordering flow) or "browse categories" (shown in a separate section).

**Fields:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| Name | String | Yes | "Bases", "Burgers", "Hot Drinks" |
| Description | String | No | Short description shown to customers |
| Image | URL/File | No | Category cover image |
| Sort Order | Int | Yes | Display sequence |
| Is Active | Boolean | Yes | Inactive = hidden from customers |
| Is Builder Step | Boolean | Yes | If true, shown as a step in the visual builder |
| Display Mode | Enum | Yes | "orbit" / "grid" / "list" |
| Min Items | Int | Yes | Minimum selections required (0 = optional) |
| Max Items | Int/null | Yes | Maximum selections (null = unlimited) |

**UI Requirements:**
- List view showing all categories with drag-to-reorder (sort order)
- Create/Edit modal or inline form
- Toggle active/inactive with immediate visual feedback
- Builder step configuration with preview of how it affects the customer flow
- Cannot delete a category that has items — must move or delete items first

**Acceptance Criteria:**
- [ ] Can create a category with all fields
- [ ] Can edit any field on an existing category
- [ ] Can reorder categories via drag-and-drop
- [ ] Can toggle isActive (hides from customer menu immediately)
- [ ] Category with isBuilderStep=true appears in the customer ordering builder flow
- [ ] Cannot delete category with active items (show error message)
- [ ] Empty categories are hidden from customers

### 5.2 Menu Items

**Fields:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| Name | String | Yes | "Classic Dough", "Chicken Burger" |
| Description | String | No | Ingredients/details shown to customer |
| Base Price | Float | Yes | Price before modifiers |
| Image | URL/File | No | Item photo (top-down for builder, any angle for grid) |
| Category | FK | Yes | Which category this belongs to |
| Calories | Int | No | Nutritional info |
| Protein | Float | No | Grams |
| Fats | Float | No | Grams |
| Carbs | Float | No | Grams |
| Sort Order | Int | Yes | Display sequence within category |
| Is Available | Boolean | Yes | Unavailable = grayed out or hidden |
| Modifier Groups | FK[] | No | Which modifier groups apply to this item |

**UI Requirements:**
- Grid/list view within each category
- Create/Edit form with image preview
- Quick toggle for isAvailable (e.g., "86'd" items during service)
- Assign modifier groups to items via multi-select
- Drag-to-reorder within category
- Price display in restaurant's configured currency

**Acceptance Criteria:**
- [ ] Can create items within a category with name, price, image
- [ ] Can edit all item fields
- [ ] Can toggle availability — unavailable items are visually distinct and unorderable
- [ ] Can assign/unassign modifier groups to items
- [ ] Nutrition info (if provided) appears on item detail in customer ordering
- [ ] Items are displayed in sort order within their category
- [ ] Price is shown in restaurant's currency

### 5.3 Modifier Groups & Modifiers

**Modifier Group Fields:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| Name | String | Yes | "Size", "Spice Level", "Extra Toppings" |
| Is Required | Boolean | Yes | Must customer select something? |
| Min Selections | Int | Yes | Minimum choices (0 if not required) |
| Max Selections | Int | Yes | 1 = radio, >1 = multi-select |

**Modifier Fields:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| Name | String | Yes | "Small", "Medium", "Large", "Extra Cheese" |
| Price Adjustment | Float | Yes | +200, 0, -100 (additive to base price) |
| Is Available | Boolean | Yes | Can toggle off temporarily |
| Sort Order | Int | Yes | Display sequence |

**UI Requirements:**
- Modifier groups listed at restaurant level
- Each group expands to show its modifiers
- Inline add/edit/remove for modifiers within a group
- Preview of how the group appears in customer ordering (radio vs. checkbox)
- Show which items this group is linked to

**Acceptance Criteria:**
- [ ] Can create modifier group with name, required flag, min/max selections
- [ ] Can add modifiers with name and price adjustment
- [ ] Required group with min=1 forces customer to select before ordering
- [ ] Max selections=1 renders as radio buttons; >1 as checkboxes
- [ ] Price adjustments are reflected in customer's live total
- [ ] Unavailable modifiers are hidden from customers
- [ ] Modifier groups appear on all linked menu items

---

## 6. Module 3: Customer Ordering

**Who:** Customer (public, no auth)  
**Where:** `/{slug}/table/{qrToken}`

This is the core user experience and the platform's primary differentiator.

### 6.1 Entry Point

1. Customer scans QR code at their table
2. URL resolves to: `/{restaurant-slug}/table/{qr-token}`
3. App loads: validates qrToken → resolves to Table → Outlet → Restaurant
4. Invalid token → friendly error page ("This table link is not active")
5. Valid → load restaurant menu + theme → render ordering UI

### 6.2 Ordering Modes

The UI adapts based on the restaurant's menu configuration:

**Builder Mode** (restaurant has categories with isBuilderStep=true):
- Step-by-step flow through each builder category
- Steps ordered by category sortOrder
- Each step shows items in the category's displayMode (orbit/grid/list)
- After all builder steps → "Add More" section for non-builder categories → Review
- Final step is always Review & Place Order

**Browse Mode** (no builder categories):
- All categories shown in a scrollable/tabbed menu
- Customer taps items to add to cart
- Cart sidebar/bottom sheet shows running total
- "Review & Place Order" button when cart is non-empty

**Mixed Mode** (some builder + some browse categories):
- Builder steps first, then a "Browse More" section for non-builder categories
- This is the most common configuration (e.g., pizza builder + drinks/sides browse)

### 6.3 Item Selection

**In Orbit/Grid/List:**
- Tap an item to add it to the order
- If the item has required modifier groups → show modifier selection (bottom sheet or modal)
- If the item has only optional modifiers → add immediately, modifiers accessible via edit
- Quantity controls: +/- buttons or swipe to adjust (default: 1)
- Selected items are visually highlighted

**Modifier Selection:**
- Modal/bottom sheet showing all modifier groups for the item
- Required groups are shown first with "(Required)" label
- Radio buttons for maxSelections=1, checkboxes for maxSelections>1
- Price adjustments shown next to each modifier: "Large (+Rs 200)"
- "Add to Order" button disabled until all required modifiers are selected
- Running total shown at the bottom of the modal

**Item Notes:**
- Each item has an optional "Special instructions" text field
- Example: "No onions", "Extra crispy"
- Max 200 characters

### 6.4 Live Panels

**Bill Panel (right side / bottom on mobile):**
- Running list of selected items with quantities
- Each item shows: name, quantity, unit price (base + modifiers), item total
- Remove button per item
- Subtotal at the bottom
- "Review Order" button (enabled when at least 1 item is selected)

**Nutrition Panel (left side, optional):**
- Shows live totals: calories, protein, fat, carbs
- Only populated for items that have nutrition data
- If no items have nutrition data → panel is hidden
- Animated count-up on value changes (GSAP)

### 6.5 Review & Place Order

**Review Screen Shows:**
- Complete item list with quantities, modifiers, prices
- Item notes (if any)
- General order notes field (optional)
- Nutrition summary (if available)
- Order total (sum of all items × quantities + modifiers)
- "Edit" links back to relevant step/category
- "Place Order" button

**On Place Order:**
1. POST to `/api/orders` with items, modifiers, tableId, notes
2. Server validates: all items exist and are available, all required modifiers present, table is active
3. Server creates Order + OrderItems + OrderItemModifiers with price snapshots
4. If outlet.autoConfirmOrders → status = CONFIRMED, else PENDING
5. Server emits Socket.io `order-new` to kitchen and admin rooms
6. Client transitions to Waiting Phase

**Validation Errors:**
- Item became unavailable between selection and submission → "Some items are no longer available" + highlight which ones
- Table is inactive → "This table is currently unavailable"

### 6.6 Waiting Phase

After order is placed, the UI transitions:
- Order status tracker bar at top (animated progress through statuses)
- Status message: contextual text per status (e.g., "Chef is prepping your ingredients")
- Real-time updates via Socket.io → toast notification + status bar animation on each advance
- Mini games section (Tic-Tac-Toe, Trivia) — togglable, client-only
- Order summary collapsed but expandable

### 6.7 Served Phase

When status reaches SERVED:
- Celebration animation (GSAP confetti/burst)
- "Your order has been served!" message
- Feedback form: textarea + submit
- "Skip" option to dismiss without feedback
- After feedback submit or skip → return to fresh ordering state (customer can order again at same table)

### 6.8 Multi-Order Support

A customer at a table can place multiple orders (e.g., food first, then drinks later):
- After first order is SERVED and feedback is submitted/skipped, the UI resets to ordering mode
- New orders at the same table are linked by tableId
- All orders appear on the same bill

**Acceptance Criteria:**
- [ ] QR code scan loads the correct restaurant's menu with its theme
- [ ] Invalid QR token shows a friendly error page
- [ ] Builder mode works when restaurant has builder-step categories
- [ ] Browse mode works when restaurant has no builder-step categories
- [ ] Mixed mode shows builder steps followed by browse section
- [ ] Required modifier groups block "Add to Order" until satisfied
- [ ] Price adjustments from modifiers are reflected in live total
- [ ] Item notes are preserved through to the kitchen
- [ ] Order placement succeeds and transitions to waiting phase
- [ ] Real-time status updates appear as toasts without page refresh
- [ ] Waiting games are playable during wait
- [ ] SERVED status triggers celebration and feedback form
- [ ] Customer can place a new order at the same table after first is complete
- [ ] All interactions work on tablet (primary) and mobile (secondary)

---

## 7. Module 4: Kitchen Management

**Who:** Kitchen Staff, Waiter, Manager, Owner  
**Where:** `/{slug}/kitchen`

### 7.1 Kitchen Board (Kanban)

**Layout:** Horizontal Kanban with one column per active status.

| Column | Status | Purpose |
|--------|--------|---------|
| Incoming | PENDING | Orders awaiting confirmation (if autoConfirm is off) |
| Confirmed | CONFIRMED | Accepted, queued for preparation |
| Preparing | PREPARING | Currently being made |
| Ready | READY | Done, waiting for waiter pickup |
| Served | SERVED | Delivered to table (read-only, today only) |

**If outlet.autoConfirmOrders = true:** The PENDING column is hidden. Orders appear directly in CONFIRMED.

### 7.2 Order Cards

Each order is a card in its status column showing:
- **Order number** (large, prominent): "#007"
- **Table number/label**: "Table 3" or "Window Booth"
- **Order type badge**: DINE_IN or TAKEAWAY
- **Time since placed**: "2m ago", "15m ago" — updates live
- **Items list**: each item with quantity, name, selected modifiers, notes
- **"Advance →" button**: moves to next status
- **Item notes** highlighted if present (yellow background or icon)

### 7.3 Status Advancement

**Methods:**
1. Click "Advance →" button on card
2. Drag card to the next column (@dnd-kit)

**Rules:**
- Can only advance to the NEXT status in sequence (no skipping)
- Cannot advance backwards
- SERVED is terminal — no advance button shown
- CANCELLED orders disappear from the board (or move to a collapsed section)

**On advance:**
1. Optimistic UI update (card moves immediately)
2. PATCH `/api/orders/{id}/status`
3. Server emits Socket.io events to customer table + all kitchen terminals + admin
4. On API failure → revert card position, show error toast

### 7.4 Cancel Order

- Available from PENDING and CONFIRMED status only
- Shows confirmation dialog: "Cancel order #007?"
- On confirm: status → CANCELLED
- Socket.io notifies customer table: "Your order has been cancelled"
- Card disappears from board

### 7.5 Real-Time Updates

- New orders appear without refresh (Socket.io `order-new`)
- Status changes from other terminals reflected instantly (`order-advance`)
- Connection indicator: green dot = connected, yellow = reconnecting, red = disconnected

### 7.6 Filtering & Display

- **Default view:** Today's orders only
- **Status filter:** Show/hide specific columns
- **Audio alert:** Optional ping sound on new order (configurable, default: on)
- **Order count per column** shown in column header

**Acceptance Criteria:**
- [ ] Kitchen board shows today's orders in correct status columns
- [ ] New orders appear in real-time without refresh
- [ ] Orders can be advanced by clicking button or drag-and-drop
- [ ] Only forward advancement is allowed (no skipping, no backwards)
- [ ] Status changes from other terminals reflect instantly
- [ ] Order cards show number, table, items, modifiers, notes, and time
- [ ] Cancel is available only from PENDING/CONFIRMED with confirmation dialog
- [ ] Connection status indicator is visible
- [ ] Board works on desktop (monitor) and tablet

---

## 8. Module 5: Billing & Payments

**Who:** Waiter, Cashier, Manager, Owner  
**Where:** `/{slug}/admin/billing` and contextual UI in kitchen

### 8.1 Bill Creation

**Trigger:** Waiter/cashier opens billing for a table.

**Flow:**
1. Navigate to Billing section or select a table
2. System shows all orders for that table that are not yet on a bill
3. Waiter selects which orders to include (default: all)
4. System calculates:
   - Subtotal = sum of selected orders' totalPrice
   - Tax = subtotal × restaurant.taxRate
   - Total = subtotal + tax
5. Waiter can optionally enter a discount amount (manual, flat amount)
6. Final total = subtotal + tax - discount
7. "Create Bill" → Bill record created with status OPEN

### 8.2 Bill View

Shows:
- Bill ID and creation time
- Table number/label
- List of included orders with their items
- Subtotal, tax, discount, total
- Payment status: how much paid vs. remaining
- Action buttons: Record Payment, Close Bill

### 8.3 Record Payment

**Flow:**
1. Click "Record Payment" on an open bill
2. Enter: amount, payment method (Cash/Card/Other), optional reference
3. Submit → Payment record created
4. If total payments ≥ bill total → bill status auto-changes to PAID
5. Partial payments allowed (multiple Payment records)

### 8.4 Close Bill

- Bill can be closed manually (status → CLOSED) even if not fully paid
- CLOSED means the table session is done, not necessarily that payment is complete
- Fully paid bills are auto-marked PAID

### 8.5 Bill List

- Searchable/filterable list of all bills
- Filters: today, this week, by status (OPEN/CLOSED/PAID), by table
- Shows: bill number, table, total, status, payment method(s), timestamp

**Acceptance Criteria:**
- [ ] Can create a bill for a table aggregating its open orders
- [ ] Tax is calculated automatically from restaurant.taxRate
- [ ] Manual discount can be applied (flat amount)
- [ ] Payment can be recorded with method and amount
- [ ] Partial payments are supported (multiple payments per bill)
- [ ] Bill status auto-updates to PAID when fully paid
- [ ] Bill list is filterable by date, status, and table
- [ ] Billing data is scoped to the authenticated user's restaurant

---

## 9. Module 6: Admin Dashboard

**Who:** Manager, Owner  
**Where:** `/{slug}/admin`

### 9.1 Overview Page (`/{slug}/admin` or `/overview`)

**Stat Cards (top row):**
- Today's orders (count)
- Today's revenue (sum of paid bill totals)
- Active orders (PENDING + CONFIRMED + PREPARING + READY)
- Average order value (today)

**Charts:**
- Hourly order volume (bar chart, today)
- Hourly revenue (bar chart, today)
- Order status breakdown (pie/donut chart, all time)

**Quick Links:**
- "X orders in kitchen" → links to kitchen board
- "X open bills" → links to billing
- "Popular items today" → top 5 items by order count

### 9.2 Orders Page (`/{slug}/admin/orders`)

- Full order list with columns: #, Table, Items count, Total, Status, Time
- Filters: by status, by date range, by table
- Click to expand: full item list with modifiers and notes
- Export: CSV download of filtered results (Phase 1 nice-to-have)

### 9.3 Feedback Page (`/{slug}/admin/feedback`)

- Full feedback ledger in chronological order
- Each entry shows: order #, feedback text, timestamp, hash values
- "Verify Chain" button: re-computes all hashes client-side, shows VALID or BROKEN per block
- Chain integrity status indicator at top

### 9.4 Settings Page (`/{slug}/admin/settings`)

**Restaurant Profile:**
- Name, description, phone, email
- Logo upload
- Currency setting
- Tax rate

**Outlet Settings:**
- Outlet name, address, phone
- Auto-confirm orders toggle

**Theme (Owner only):**
- Primary color picker
- Accent color picker
- Preview of how the customer ordering UI looks with selected colors

**Acceptance Criteria:**
- [ ] Overview shows today's key metrics with accurate numbers
- [ ] Charts display hourly data for today
- [ ] Orders page shows all orders with working filters
- [ ] Feedback ledger displays the chain and verifies integrity on click
- [ ] Settings allow editing restaurant profile and theme
- [ ] Theme changes are reflected immediately in customer-facing UI

---

## 10. Module 7: Table Management

**Who:** Manager, Owner  
**Where:** `/{slug}/admin/tables`

### 10.1 Table List

- Grid or list of all tables for the outlet
- Each table shows: number, label, capacity, active/inactive status, QR code action
- Create / Edit / Toggle active

### 10.2 Create Table

- Fields: number (auto-incremented by default), label (optional), capacity
- Unique number per outlet enforced
- QR token auto-generated (cuid)

### 10.3 QR Code

- Each table has a "Show QR" button
- Opens modal with:
  - Large QR code encoding `{APP_URL}/{slug}/table/{qrToken}`
  - Table number/label displayed
  - "Print" button (opens browser print dialog)
  - "Download" button (PNG)
- QR codes can be printed and placed on physical tables

### 10.4 Deactivate Table

- Toggle isActive → inactive tables reject new orders
- Existing orders on deactivated tables continue their flow
- Customer scanning an inactive table's QR sees: "This table is currently unavailable"

**Acceptance Criteria:**
- [ ] Can create tables with number and optional label
- [ ] Table numbers are unique per outlet
- [ ] QR code is generated and links to the correct ordering URL
- [ ] QR code can be printed and downloaded as PNG
- [ ] Deactivated tables reject new orders with a friendly message
- [ ] Existing orders on deactivated tables are not affected

---

## 11. Module 8: Staff Management

**Who:** Manager, Owner  
**Where:** `/{slug}/admin/staff`

### 11.1 Staff List

- List of all staff for the restaurant
- Columns: name, email, role, active status, joined date
- Filter by role

### 11.2 Add Staff

- Form: name, email, password, role (dropdown)
- Email must be unique
- Owner can assign any role; Manager can assign all roles except Owner
- On creation: account is immediately active

### 11.3 Edit Staff

- Can change: name, role, active status
- Cannot change email (identifier)
- Can reset password (set a new one)
- Cannot edit your own role
- Cannot deactivate the last active Owner

### 11.4 Deactivate Staff

- Toggle isActive → deactivated staff cannot log in
- Their JWT tokens are not immediately revoked (expire naturally)
- Phase 2: add token blacklisting for immediate revocation

**Acceptance Criteria:**
- [ ] Can add new staff with name, email, password, role
- [ ] Can edit staff name, role, and active status
- [ ] Cannot create duplicate emails
- [ ] Cannot deactivate the last Owner
- [ ] Manager cannot create/edit Owner-role users
- [ ] Deactivated staff cannot log in

---

## 12. Module 9: White-Label Theming

### 12.1 Theme Configuration

Stored in `Restaurant.theme` (JSON):

```json
{
  "primaryColor": "24 95% 53%",
  "accentColor": "42 92% 62%",
  "fontFamily": null
}
```

### 12.2 Application

- At the layout level for `/{slug}/*` routes, the app:
  1. Loads restaurant from slug
  2. Injects CSS custom properties: `--primary: {primaryColor}`
  3. Displays restaurant logo in header (falls back to restaurant name)
  4. Uses restaurant name in all branded text ("Build your pizza" → "Build your order" or "{restaurant name}")
- The "forno" design language (dark, warm, premium) is the default theme
- Custom colors override `--primary` and `--accent`, leaving the overall aesthetic intact

### 12.3 Default Theme (shipped)

| Token | Value | Used For |
|-------|-------|----------|
| Primary | `hsl(24 95% 53%)` (ember orange) | Buttons, accents, highlights |
| Accent | `hsl(42 92% 62%)` (warm gold) | Secondary highlights, badges |
| Background | `hsl(240 10% 3%)` (near-black) | Page background |
| Surface | `hsl(240 8% 7%)` (dark glass) | Cards, panels |
| Text | `hsl(38 30% 92%)` (warm cream) | Body text |

Restaurants override only primary and accent. The dark premium aesthetic remains.

**Acceptance Criteria:**
- [ ] Restaurant's logo appears in customer ordering header
- [ ] Restaurant's name appears instead of "Pizza3.14"
- [ ] Custom primary/accent colors are applied to customer-facing UI
- [ ] Default theme looks good if no custom theme is set
- [ ] Theme changes in settings are reflected immediately (no deploy needed)

---

## 13. Module 10: Real-Time System

### 13.1 Socket.io Architecture

**Server:** Attached to Node.js HTTP server via `server.ts` (unchanged from current).

**Rooms (namespaced per restaurant):**

| Room | Members | Purpose |
|------|---------|---------|
| `{restaurantId}:kitchen` | Kitchen staff, waiters, managers | Order events for kitchen board |
| `{restaurantId}:table-{tableId}` | Customer at that table | Status updates for that table's orders |
| `{restaurantId}:admin` | Admin dashboard users | Real-time stats refresh |

### 13.2 Events

| Event | Emitted By | Rooms | Payload |
|-------|-----------|-------|---------|
| `order-new` | POST /api/orders | kitchen, admin | Full order object |
| `order-advance` | PATCH /api/orders/{id}/status | kitchen, admin | `{ orderId, status }` |
| `order-status-update` | PATCH /api/orders/{id}/status | table-{tableId} | `{ orderId, status }` |
| `order-cancelled` | PATCH /api/orders/{id}/cancel | kitchen, table-{tableId}, admin | `{ orderId }` |

### 13.3 Fallback

If Socket.io connection fails:
- Customer table: poll `GET /api/orders/{id}` every 5 seconds
- Kitchen board: poll `GET /api/orders?today=true` every 4 seconds
- Reconnection attempts: 5 retries with 1s delay, then fall back to polling

### 13.4 Connection Lifecycle

- Customer joins room on page load: `socket.emit("join-table", { restaurantId, tableId })`
- Kitchen joins on page load: `socket.emit("join-kitchen", { restaurantId })`
- Admin joins on page load: `socket.emit("join-admin", { restaurantId })`
- All leave rooms on page unload / component unmount

**Acceptance Criteria:**
- [ ] New orders appear on kitchen board within 1 second without refresh
- [ ] Status changes appear on customer table within 1 second
- [ ] Admin dashboard updates in real-time
- [ ] Events are scoped to the correct restaurant (no cross-tenant leakage)
- [ ] Polling fallback activates when Socket.io disconnects
- [ ] Reconnection is automatic when connection is restored

---

## 14. Module 11: Feedback Ledger

### 14.1 Feedback Submission

**When:** After order status reaches SERVED.  
**Where:** Customer ordering page (served phase).

**Flow:**
1. Customer sees feedback form with textarea
2. Types feedback (1–1000 characters)
3. Submits → server builds hash chain block:
   - `contentHash = SHA256(content)`
   - `prevHash = blockHash of previous block in this restaurant's chain (or "0" for genesis)`
   - `blockHash = SHA256(prevHash + timestamp + contentHash)`
4. Block is written inside a Prisma transaction (read last block + write new block)
5. One feedback per order (enforced by unique constraint on orderId)

### 14.2 Chain Verification (Admin)

- Admin feedback page shows all blocks in chronological order
- "Verify Chain" button re-computes every blockHash client-side using Web Crypto API
- For each block: compare computed hash vs. stored hash
- Display: ✅ VALID or ❌ BROKEN per block
- Overall chain status: "Chain intact" or "Chain broken at block N"

### 14.3 Scoping

- Each restaurant has its own independent chain (own genesis block)
- `prevHash` references only blocks within the same restaurant
- Cross-restaurant chain interference is impossible

**Acceptance Criteria:**
- [ ] Feedback can only be submitted for SERVED orders
- [ ] One feedback per order (second attempt shows "already submitted")
- [ ] Hash chain is correctly built with prevHash → blockHash linkage
- [ ] Admin can verify chain integrity client-side
- [ ] Tampered blocks are detected and flagged
- [ ] Chain is scoped per restaurant (no cross-tenant data)

---

## 15. Non-Functional Requirements

### 15.1 Performance

| Metric | Target |
|--------|--------|
| Page load (customer ordering) | < 2s on 4G |
| Menu data load | < 500ms |
| Order placement response | < 1s |
| Real-time event delivery | < 500ms |
| Kitchen board refresh | < 300ms |
| Polling fallback interval | 4-5s |

### 15.2 Responsiveness

| Device | Priority | Notes |
|--------|----------|-------|
| Tablet (10-12") | Primary | The core use case — tablets on restaurant tables |
| Mobile (< 768px) | Secondary | Customers using their own phones |
| Desktop (1024px+) | Secondary | Kitchen monitors, admin dashboard |

The customer ordering UI must be optimized for touch interaction on tablets.

### 15.3 Security

| Requirement | Implementation |
|-------------|---------------|
| Password hashing | bcrypt with cost factor 12 |
| JWT signing | HS256 with secret from env var |
| HTTPS | Enforced in production (Railway handles TLS) |
| Input sanitization | Sanitize all user-facing text inputs at API boundary |
| Rate limiting | POST /api/orders: 10/min per table; POST /api/feedback: 1/order |
| SQL injection | Prisma parameterized queries (default safe) |
| XSS | React auto-escaping + Content-Security-Policy headers |
| CORS | Restrict to app domain in production |
| Auth cookies | httpOnly, secure, sameSite: strict |
| Timing attacks | Constant-time comparison for password verification (bcrypt handles this) |
| Tenant isolation | All queries scoped by restaurantId — no cross-tenant data access |

### 15.4 Accessibility

| Requirement | Level |
|-------------|-------|
| Keyboard navigation | All interactive elements reachable via Tab |
| Focus indicators | Visible focus rings on all interactive elements |
| Screen reader labels | aria-label on icon-only buttons, alt on images |
| Color contrast | Minimum 4.5:1 for text (WCAG AA) |
| Reduced motion | Respect prefers-reduced-motion — skip/shorten GSAP animations |
| Touch targets | Minimum 44×44px for all tappable elements |

### 15.5 Browser Support

| Browser | Version |
|---------|---------|
| Chrome/Edge | Last 2 versions |
| Safari | Last 2 versions (critical — iPad Safari is a primary target) |
| Firefox | Last 2 versions |
| Samsung Internet | Last 2 versions |

### 15.6 Deployment

| Concern | Approach |
|---------|----------|
| Hosting | Railway free/hobby tier (persistent Node.js server) |
| Database | Supabase free tier PostgreSQL |
| Domain | Custom domain via Railway (Phase 1: single domain) |
| Env secrets | Railway dashboard only — never in source |
| CI/CD | Railway auto-deploy on push to `dev` branch |

---

## 16. Page Structure & Routing

```
/                                    → SaaS landing page (or redirect to /login)
/register                            → Restaurant owner registration
/login                               → Staff login

/{slug}/table/{qrToken}              → Customer ordering (public)
/{slug}/kitchen                      → Kitchen Kanban board (staff auth)

/{slug}/admin                        → Admin dashboard — overview (manager/owner auth)
/{slug}/admin/menu                   → Menu management (categories, items, modifiers)
/{slug}/admin/orders                 → Order history & details
/{slug}/admin/tables                 → Table management & QR codes
/{slug}/admin/staff                  → Staff accounts & roles
/{slug}/admin/billing                → Bills & payment history
/{slug}/admin/feedback               → Feedback ledger & chain verification
/{slug}/admin/settings               → Restaurant profile, outlet config, theming
```

### Next.js App Router Structure

```
src/app/
  page.tsx                            → Landing / redirect
  register/page.tsx                   → Registration form
  login/page.tsx                      → Login form
  [slug]/
    table/[qrToken]/page.tsx          → Customer ordering
    kitchen/page.tsx                   → Kitchen board
    admin/
      layout.tsx                      → Admin shell with sidebar
      page.tsx                        → Overview (redirect or direct)
      menu/page.tsx
      orders/page.tsx
      tables/page.tsx
      staff/page.tsx
      billing/page.tsx
      feedback/page.tsx
      settings/page.tsx
```

---

## 17. Out of Scope (Phase 1)

These are explicitly excluded from Phase 1. They will be addressed in future phases.

| Feature | Phase | Reason |
|---------|-------|--------|
| Payment gateway (Stripe, JazzCash, EasyPaisa) | 2 | Requires merchant accounts, compliance, testing |
| Multi-outlet management (single admin → multiple outlets) | 2 | Schema supports it; UI focuses on single outlet |
| Delivery management (riders, delivery zones, tracking) | 3 | Entirely different product surface |
| Inventory / stock tracking | 2 | Complex — needs supplier integration |
| Customer accounts / loyalty programs | 2 | No customer auth in Phase 1 |
| Push notifications (mobile) | 2 | Requires PWA or native app wrapper |
| Email notifications (order confirmation, receipt) | 2 | Requires email service integration |
| Thermal receipt printer integration | 2 | Requires hardware-specific drivers |
| Advanced analytics (item profitability, labor cost, trend forecasting) | 2 | Phase 1 has basic stats; advanced = dedicated reporting engine |
| Discount codes / promotional engine | 2 | Phase 1 has manual flat discounts only |
| Multi-language / i18n | 2 | Phase 1: English only |
| Offline mode | 2 | Requires service worker, local DB sync |
| Menu scheduling (available 2pm–5pm only) | 2 | Schema extensible but no UI in Phase 1 |
| Table reservations | 3 | Different workflow |
| Subscription / billing for the SaaS itself | 2 | Phase 1 is free for pilot restaurants |
| Customer-facing mobile app | 3 | Phase 1: web only |
| API for third-party integrations | 3 | Phase 1: internal API only |
| Image optimization / CDN | 2 | Phase 1: Next.js Image optimization + direct Supabase storage |

---

## 18. Success Criteria

Phase 1 is considered complete when:

### Must Have (MVP Gate)

- [ ] A new restaurant owner can register and set up their menu within 15 minutes
- [ ] A customer can scan a QR code, browse the menu, customize items, and place an order
- [ ] Kitchen staff can see new orders in real-time and advance them through the workflow
- [ ] A waiter/cashier can create a bill for a table and record payment
- [ ] The entire flow works on a tablet in a real restaurant environment
- [ ] Two different demo restaurants (pizza + cafe) demonstrate platform flexibility
- [ ] All customer-facing UI shows the restaurant's brand (name, logo, colors)
- [ ] No cross-tenant data leakage (restaurant A cannot see restaurant B's data)

### Should Have (Pilot Ready)

- [ ] Feedback chain is working and verifiable
- [ ] Admin dashboard shows meaningful daily stats
- [ ] Staff management allows the owner to add kitchen staff and waiters
- [ ] QR codes can be printed and placed on tables
- [ ] The system handles 50+ concurrent orders without degradation
- [ ] Error states are handled gracefully (no white screens)

### Nice to Have (Demo Polish)

- [ ] Audio alert on new kitchen orders
- [ ] CSV export of order data
- [ ] Animated intro/loading screen per restaurant
- [ ] Waiting games customizable per restaurant
