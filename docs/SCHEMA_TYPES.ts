// ═══════════════════════════════════════════════════════════════════════════
// TypeScript types matching the new multi-tenant Prisma schema.
// This file is a PLANNING REFERENCE — the real types will be generated
// by Prisma Client and supplemented by src/types/index.ts.
// ═══════════════════════════════════════════════════════════════════════════

// ─── Enums ────────────────────────────────────────────────────────────────

export type UserRole = "OWNER" | "MANAGER" | "KITCHEN_STAFF" | "WAITER" | "CASHIER";
export type OrderStatus = "PENDING" | "CONFIRMED" | "PREPARING" | "READY" | "SERVED" | "CANCELLED";
export type OrderType = "DINE_IN" | "TAKEAWAY";
export type BillStatus = "OPEN" | "CLOSED" | "PAID";
export type PaymentMethod = "CASH" | "CARD" | "OTHER";
export type DisplayMode = "grid" | "orbit" | "list";

// ─── Status Workflow ──────────────────────────────────────────────────────

export const STATUS_SEQUENCE: OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "READY",
  "SERVED",
];

// CANCELLED can only be reached from PENDING or CONFIRMED
export const CANCELLABLE_STATUSES: OrderStatus[] = ["PENDING", "CONFIRMED"];

export const STATUS_CONFIG: Record<OrderStatus, {
  label: string;
  color: string;       // Tailwind token name
  canAdvanceTo: OrderStatus | null;
}> = {
  PENDING:   { label: "Pending",   color: "status-new",       canAdvanceTo: "CONFIRMED" },
  CONFIRMED: { label: "Confirmed", color: "status-preparing", canAdvanceTo: "PREPARING" },
  PREPARING: { label: "Preparing", color: "status-baking",    canAdvanceTo: "READY" },
  READY:     { label: "Ready",     color: "status-ready",     canAdvanceTo: "SERVED" },
  SERVED:    { label: "Served",    color: "status-served",    canAdvanceTo: null },
  CANCELLED: { label: "Cancelled", color: "destructive",      canAdvanceTo: null },
};

// ─── Tenancy ──────────────────────────────────────────────────────────────

export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  phone: string | null;
  email: string | null;
  currency: string;
  taxRate: number;
  theme: RestaurantTheme | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RestaurantTheme {
  primaryColor: string;   // HSL string, e.g., "24 95% 53%"
  accentColor: string;
  fontFamily?: string;
}

export interface Outlet {
  id: string;
  restaurantId: string;
  name: string;
  address: string | null;
  phone: string | null;
  autoConfirmOrders: boolean;
  isActive: boolean;
}

export interface Table {
  id: string;
  outletId: string;
  number: number;
  label: string | null;
  capacity: number;
  qrToken: string;
  isActive: boolean;
}

// ─── Auth ─────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  restaurantId: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
}

// JWT payload shape
export interface AuthPayload {
  userId: string;
  restaurantId: string;
  role: UserRole;
}

// ─── Menu ─────────────────────────────────────────────────────────────────

export interface MenuCategory {
  id: string;
  restaurantId: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  isBuilderStep: boolean;
  displayMode: DisplayMode;
  minItems: number;
  maxItems: number | null;
  items?: MenuItem[];
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  basePrice: number;
  imageUrl: string | null;
  calories: number | null;
  protein: number | null;
  fats: number | null;
  carbs: number | null;
  sortOrder: number;
  isAvailable: boolean;
  modifierGroups?: ModifierGroupWithModifiers[];
}

export interface ModifierGroup {
  id: string;
  restaurantId: string;
  name: string;
  isRequired: boolean;
  minSelections: number;
  maxSelections: number;
  sortOrder: number;
}

export interface Modifier {
  id: string;
  modifierGroupId: string;
  name: string;
  priceAdjustment: number;
  isAvailable: boolean;
  sortOrder: number;
}

export interface ModifierGroupWithModifiers extends ModifierGroup {
  modifiers: Modifier[];
}

// ─── Orders ───────────────────────────────────────────────────────────────

export interface Order {
  id: string;
  outletId: string;
  tableId: string | null;
  billId: string | null;
  orderNumber: number;
  orderType: OrderType;
  status: OrderStatus;
  totalPrice: number;
  totalCals: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  items?: OrderItemWithDetails[];
  feedback?: Feedback;
}

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  quantity: number;
  unitPrice: number;
  notes: string | null;
}

export interface OrderItemModifier {
  id: string;
  orderItemId: string;
  modifierId: string;
  priceAdjustment: number;
}

// Hydrated versions for API responses
export interface OrderItemWithDetails extends OrderItem {
  menuItem: MenuItem;
  modifiers: (OrderItemModifier & { modifier: Modifier })[];
}

// ─── Billing ──────────────────────────────────────────────────────────────

export interface Bill {
  id: string;
  tableId: string;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  status: BillStatus;
  closedAt: string | null;
  createdAt: string;
  orders?: Order[];
  payments?: Payment[];
}

export interface Payment {
  id: string;
  billId: string;
  amount: number;
  method: PaymentMethod;
  reference: string | null;
  createdAt: string;
}

// ─── Feedback ─────────────────────────────────────────────────────────────

export interface Feedback {
  id: string;
  restaurantId: string;
  orderId: string;
  content: string;
  contentHash: string;
  prevHash: string;
  timestamp: string;
  blockHash: string;
  createdAt: string;
}

// ─── API Payloads ─────────────────────────────────────────────────────────

export interface CreateOrderPayload {
  tableId?: string;        // null for takeaway
  orderType: OrderType;
  notes?: string;
  items: CreateOrderItemPayload[];
}

export interface CreateOrderItemPayload {
  menuItemId: string;
  quantity: number;
  notes?: string;
  modifierIds: string[];   // selected modifier IDs
}

export interface CreateBillPayload {
  tableId: string;
  orderIds?: string[];     // specific orders, or all open orders for the table
  discountAmount?: number;
}

export interface RecordPaymentPayload {
  billId: string;
  amount: number;
  method: PaymentMethod;
  reference?: string;
}

// ─── Nutrition ────────────────────────────────────────────────────────────

export interface NutritionTotals {
  price: number;
  calories: number;
  protein: number;
  fats: number;
  carbs: number;
}

// ─── API Response (unchanged pattern) ─────────────────────────────────────

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiFailure {
  success: false;
  message: string;
  errors: string[];
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
