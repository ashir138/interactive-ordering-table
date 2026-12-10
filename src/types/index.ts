// Shared TypeScript types for the Restaurant SaaS Platform.
// All DB-backed types mirror the Prisma schema (prisma/schema.prisma).
// See docs/SCHEMA_TYPES.ts for the full planning reference.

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

export const CANCELLABLE_STATUSES: OrderStatus[] = ["PENDING", "CONFIRMED"];

export const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; color: string; canAdvanceTo: OrderStatus | null }
> = {
  PENDING:   { label: "Pending",   color: "status-new",       canAdvanceTo: "CONFIRMED" },
  CONFIRMED: { label: "Confirmed", color: "status-preparing", canAdvanceTo: "PREPARING" },
  PREPARING: { label: "Preparing", color: "status-baking",    canAdvanceTo: "READY" },
  READY:     { label: "Ready",     color: "status-ready",     canAdvanceTo: "SERVED" },
  SERVED:    { label: "Served",    color: "status-served",    canAdvanceTo: null },
  CANCELLED: { label: "Cancelled", color: "destructive",      canAdvanceTo: null },
};

// ─── Tenancy ──────────────────────────────────────────────────────────────

export interface RestaurantTheme {
  primaryColor: string;
  accentColor: string;
  fontFamily?: string;
}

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

export interface Outlet {
  id: string;
  restaurantId: string;
  name: string;
  address: string | null;
  phone: string | null;
  autoConfirmOrders: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Table {
  id: string;
  outletId: string;
  number: number;
  label: string | null;
  capacity: number;
  qrToken: string;
  isActive: boolean;
  createdAt: string;
}

// ─── Auth ─────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  restaurantId: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthPayload {
  userId: string;
  restaurantId: string;
  restaurantSlug: string;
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
  createdAt: string;
  updatedAt: string;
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
  createdAt: string;
  updatedAt: string;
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
  createdAt: string;
  updatedAt: string;
  modifiers?: Modifier[];
}

export interface ModifierGroupWithModifiers extends ModifierGroup {
  modifiers: Modifier[];
}

export interface Modifier {
  id: string;
  modifierGroupId: string;
  name: string;
  priceAdjustment: number;
  isAvailable: boolean;
  sortOrder: number;
  createdAt: string;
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
  table?: Table;
}

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  quantity: number;
  unitPrice: number;
  notes: string | null;
  createdAt: string;
}

export interface OrderItemModifier {
  id: string;
  orderItemId: string;
  modifierId: string;
  priceAdjustment: number;
  createdAt: string;
}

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
  updatedAt: string;
  table?: Table;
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

// ─── Nutrition ────────────────────────────────────────────────────────────

export interface NutritionTotals {
  price: number;
  calories: number;
  protein: number;
  fats: number;
  carbs: number;
}

// ─── API Payloads ─────────────────────────────────────────────────────────

export interface CreateOrderPayload {
  tableId?: string;
  orderType: OrderType;
  notes?: string;
  items: CreateOrderItemPayload[];
}

export interface CreateOrderItemPayload {
  menuItemId: string;
  quantity: number;
  notes?: string;
  modifierIds: string[];
}

export interface CreateBillPayload {
  tableId: string;
  orderIds?: string[];
  discountAmount?: number;
}

export interface RecordPaymentPayload {
  billId: string;
  amount: number;
  method: PaymentMethod;
  reference?: string;
}

// ─── Client-side cart types ───────────────────────────────────────────────

export interface CartItemModifier {
  modifierId: string;
  modifier: Modifier;
  priceAdjustment: number;
}

export interface CartItem {
  localId: string;
  menuItemId: string;
  menuItem: MenuItem & { modifierGroups: ModifierGroupWithModifiers[] };
  quantity: number;
  basePrice: number;
  modifierTotal: number;
  unitPrice: number;
  selectedModifiers: CartItemModifier[];
  notes: string;
}

// Table context returned by the QR resolution API
export interface TableContext {
  table: { id: string; number: number; label: string | null; isActive: boolean };
  outlet: { id: string; name: string; autoConfirmOrders: boolean };
  restaurant: { id: string; name: string; slug: string; currency: string; theme: RestaurantTheme | null; logoUrl: string | null };
  categories: (MenuCategory & { items: (MenuItem & { modifierGroups: ModifierGroupWithModifiers[] })[] })[];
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
