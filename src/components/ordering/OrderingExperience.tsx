"use client";

import { useState, useCallback } from "react";
import type { TableContext, CartItem, CartItemModifier, MenuItem, ModifierGroupWithModifiers, OrderStatus } from "@/types";
import BuilderFlow from "./BuilderFlow";
import BrowseMenu from "./BrowseMenu";
import CartPanel from "./CartPanel";
import ModifierModal from "./ModifierModal";
import WaitingPhase from "./WaitingPhase";
import ServedPhase from "./ServedPhase";

type OrderPhase = "ordering" | "waiting" | "served";

interface Props {
  context: TableContext;
}

export type FullMenuItem = MenuItem & { modifierGroups: ModifierGroupWithModifiers[] };

export default function OrderingExperience({ context }: Props) {
  const { table, restaurant, categories } = context;

  const [phase, setPhase] = useState<OrderPhase>("ordering");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<number | null>(null);
  const [orderStatus, setOrderStatus] = useState<OrderStatus | null>(null);
  const [itemForModal, setItemForModal] = useState<FullMenuItem | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);

  const builderCategories = categories.filter((c) => c.isBuilderStep);
  const browseCategories = categories.filter((c) => !c.isBuilderStep);
  const mode = builderCategories.length > 0
    ? (browseCategories.length > 0 ? "mixed" : "builder")
    : "browse";

  // ── Cart operations ───────────────────────────────────────────────────────

  const addToCart = useCallback((
    menuItem: FullMenuItem,
    selectedModifiers: CartItemModifier[],
    notes: string,
    quantity = 1,
  ) => {
    const modifierTotal = selectedModifiers.reduce((s, m) => s + m.priceAdjustment, 0);
    const unitPrice = Math.round((menuItem.basePrice + modifierTotal) * 100) / 100;
    const localId = `${menuItem.id}-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    setCart((prev) => {
      // For items without required modifiers and same selections, merge quantities
      if (selectedModifiers.length === 0 && notes === "") {
        const existing = prev.find((ci) => ci.menuItemId === menuItem.id && ci.selectedModifiers.length === 0 && ci.notes === "");
        if (existing) {
          return prev.map((ci) => ci.localId === existing.localId ? { ...ci, quantity: ci.quantity + quantity } : ci);
        }
      }
      return [...prev, { localId, menuItemId: menuItem.id, menuItem, quantity, basePrice: menuItem.basePrice, modifierTotal, unitPrice, selectedModifiers, notes }];
    });
  }, []);

  const removeFromCart = useCallback((localId: string) => {
    setCart((prev) => prev.filter((ci) => ci.localId !== localId));
  }, []);

  const updateQuantity = useCallback((localId: string, delta: number) => {
    setCart((prev) => prev.flatMap((ci) => {
      if (ci.localId !== localId) return [ci];
      const newQty = ci.quantity + delta;
      return newQty <= 0 ? [] : [{ ...ci, quantity: newQty }];
    }));
  }, []);

  const handleItemTap = useCallback((menuItem: FullMenuItem) => {
    const hasRequired = menuItem.modifierGroups.some((mg) => mg.isRequired);
    if (hasRequired || menuItem.modifierGroups.length > 0) {
      setItemForModal(menuItem);
    } else {
      addToCart(menuItem, [], "");
    }
  }, [addToCart]);

  // ── Order placement ───────────────────────────────────────────────────────

  const placeOrder = useCallback(async (notes?: string) => {
    if (cart.length === 0) return;
    setPlacing(true);
    setPlaceError(null);
    try {
      const res = await fetch(`/api/r/${restaurant.slug}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableId: table.id,
          orderType: "DINE_IN",
          notes: notes || undefined,
          items: cart.map((ci) => ({
            menuItemId: ci.menuItemId,
            quantity: ci.quantity,
            notes: ci.notes || undefined,
            modifierIds: ci.selectedModifiers.map((m) => m.modifierId),
          })),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setOrderId(data.data.id);
        setOrderNumber(data.data.orderNumber);
        setOrderStatus(data.data.status);
        setPhase("waiting");
        setCart([]);
        setIsCartOpen(false);
      } else {
        setPlaceError(data.message ?? "Failed to place order");
      }
    } catch {
      setPlaceError("Network error — please retry.");
    } finally {
      setPlacing(false);
    }
  }, [cart, restaurant.slug, table.id]);

  const handleStatusUpdate = useCallback((status: OrderStatus) => {
    setOrderStatus(status);
    if (status === "SERVED") setPhase("served");
  }, []);

  const handleOrderAgain = useCallback(() => {
    setPhase("ordering");
    setOrderId(null);
    setOrderNumber(null);
    setOrderStatus(null);
    setCart([]);
  }, []);

  // ── Render ────────────────────────────────────────────────────────────────

  if (phase === "waiting" && orderId && orderStatus) {
    return (
      <WaitingPhase
        orderId={orderId}
        orderNumber={orderNumber!}
        status={orderStatus}
        restaurantId={restaurant.id}
        restaurantSlug={restaurant.slug}
        tableId={table.id}
        restaurantName={restaurant.name}
        tableLabel={table.label ?? `Table ${table.number}`}
        onStatusUpdate={handleStatusUpdate}
      />
    );
  }

  if (phase === "served" && orderId) {
    return (
      <ServedPhase
        orderId={orderId}
        orderNumber={orderNumber!}
        restaurantSlug={restaurant.slug}
        restaurantName={restaurant.name}
        tableLabel={table.label ?? `Table ${table.number}`}
        onOrderAgain={handleOrderAgain}
      />
    );
  }

  return (
    <div className="min-h-screen bg-void text-cream flex flex-col">
      {/* Header */}
      <header className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-ash">
        <div>
          {restaurant.logoUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={restaurant.logoUrl} alt={restaurant.name} className="h-7 w-auto" />
            : <span className="font-bold text-cream text-sm">{restaurant.name}</span>
          }
        </div>
        <span className="text-[10px] font-mono uppercase tracking-widest text-smoke">
          {table.label ?? `Table ${table.number}`}
        </span>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Menu content */}
        <div className="flex-1 overflow-y-auto">
          {(mode === "builder" || mode === "mixed") ? (
            <BuilderFlow
              builderCategories={builderCategories as typeof categories}
              browseCategories={browseCategories as typeof categories}
              onItemTap={handleItemTap}
              cart={cart}
              onPlaceOrder={placeOrder}
              placing={placing}
              placeError={placeError}
              currency={restaurant.currency}
            />
          ) : (
            <BrowseMenu
              categories={browseCategories as typeof categories}
              onItemTap={handleItemTap}
              cart={cart}
              currency={restaurant.currency}
            />
          )}
        </div>

        {/* Cart panel — desktop right sidebar */}
        <div className="hidden lg:block w-80 shrink-0 border-l border-ash">
          <CartPanel
            cart={cart}
            currency={restaurant.currency}
            onRemove={removeFromCart}
            onUpdateQuantity={updateQuantity}
            onPlaceOrder={placeOrder}
            placing={placing}
            error={placeError}
          />
        </div>
      </div>

      {/* Mobile cart button */}
      {cart.length > 0 && (
        <div className="lg:hidden fixed bottom-4 left-4 right-4 z-30">
          <button
            onClick={() => setIsCartOpen(true)}
            className="w-full py-4 rounded-2xl forno-cta text-void font-bold text-sm flex items-center justify-between px-6 shadow-2xl"
          >
            <span>{cart.reduce((s, i) => s + i.quantity, 0)} item{cart.reduce((s, i) => s + i.quantity, 0) !== 1 ? "s" : ""}</span>
            <span>View Cart · {restaurant.currency} {cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0).toLocaleString()}</span>
          </button>
        </div>
      )}

      {/* Mobile cart drawer */}
      {isCartOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex flex-col justify-end">
          <div className="absolute inset-0 bg-void/70 backdrop-blur-sm" onClick={() => setIsCartOpen(false)} />
          <div className="relative bg-glass border-t border-ash rounded-t-3xl max-h-[80vh] overflow-y-auto">
            <CartPanel
              cart={cart}
              currency={restaurant.currency}
              onRemove={removeFromCart}
              onUpdateQuantity={updateQuantity}
              onPlaceOrder={(notes) => { setIsCartOpen(false); placeOrder(notes); }}
              placing={placing}
              error={placeError}
              onClose={() => setIsCartOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Modifier modal */}
      {itemForModal && (
        <ModifierModal
          item={itemForModal}
          currency={restaurant.currency}
          onAdd={(mods, notes) => { addToCart(itemForModal, mods, notes); setItemForModal(null); }}
          onClose={() => setItemForModal(null)}
        />
      )}
    </div>
  );
}
