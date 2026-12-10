// Role-based access control helpers.
// Import in API routes to guard handlers.

import type { UserRole, AuthPayload } from "@/types";

// Roles that can access /{slug}/admin/* routes
export const ADMIN_ROLES: UserRole[] = ["OWNER", "MANAGER"];

// Roles that can access /{slug}/kitchen routes
export const KITCHEN_ROLES: UserRole[] = [
  "OWNER",
  "MANAGER",
  "KITCHEN_STAFF",
  "WAITER",
];

// Roles that can manage billing
export const BILLING_ROLES: UserRole[] = ["OWNER", "MANAGER", "WAITER", "CASHIER"];

// Roles that can record payments
export const PAYMENT_ROLES: UserRole[] = ["OWNER", "MANAGER", "CASHIER"];

// Roles that can advance order status
export const ORDER_ADVANCE_ROLES: UserRole[] = [
  "OWNER",
  "MANAGER",
  "KITCHEN_STAFF",
];

export function hasRole(
  payload: AuthPayload,
  ...roles: UserRole[]
): boolean {
  return roles.includes(payload.role);
}

export function requireAuth(payload: AuthPayload | null): payload is AuthPayload {
  return payload !== null;
}
