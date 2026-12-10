"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { DndContext, type DragEndEvent, PointerSensor, TouchSensor, useSensor, useSensors } from "@dnd-kit/core";
import { getSocket, disconnectSocket } from "@/lib/socket-client";
import KanbanColumn from "./KanbanColumn";
import type { OrderStatus } from "@/types";
import { STATUS_SEQUENCE, CANCELLABLE_STATUSES } from "@/types";

interface OrderModifier {
  id: string;
  priceAdjustment: number;
  modifier: { id: string; name: string; priceAdjustment: number };
}

interface OrderItem {
  id: string;
  quantity: number;
  unitPrice: number;
  notes: string | null;
  menuItem: { id: string; name: string };
  modifiers: OrderModifier[];
}

export interface KitchenOrder {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  orderType: "DINE_IN" | "TAKEAWAY";
  totalPrice: number;
  notes: string | null;
  createdAt: string;
  items: OrderItem[];
  table: { id: string; number: number; label: string | null } | null;
}

interface Props {
  restaurantId: string;
  restaurantSlug: string;
  autoConfirmOrders: boolean;
}

function isToday(dateStr: string) {
  return new Date(dateStr).toDateString() === new Date().toDateString();
}

const ACTIVE_STATUSES: OrderStatus[] = ["PENDING", "CONFIRMED", "PREPARING", "READY", "SERVED"];

export default function KitchenBoard({ restaurantId, autoConfirmOrders }: Props) {
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const ordersRef = useRef<KitchenOrder[]>([]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
  );

  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/orders?today=true");
      const json = await res.json();
      if (json.success) {
        const todays = (json.data as KitchenOrder[]).filter((o) => isToday(o.createdAt));
        setOrders(todays);
        ordersRef.current = todays;
      }
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  // Initial load + 10s polling fallback
  useEffect(() => {
    fetchOrders();
    const id = setInterval(fetchOrders, 10_000);
    return () => clearInterval(id);
  }, [fetchOrders]);

  // Socket.io real-time
  useEffect(() => {
    const socket = getSocket();

    function joinKitchen() {
      socket.emit("join-kitchen", { restaurantId });
      setConnected(true);
    }

    function onDisconnect() { setConnected(false); }

    function onOrderNew(order: KitchenOrder) {
      if (!isToday(order.createdAt)) return;
      setOrders((prev) => {
        if (prev.some((o) => o.id === order.id)) return prev;
        const next = [order, ...prev];
        ordersRef.current = next;
        return next;
      });
      showToast(`New order #${String(order.orderNumber).padStart(3, "0")}!`);
    }

    function onOrderAdvance({ orderId, status }: { orderId: string; status: OrderStatus }) {
      setOrders((prev) => {
        const next = prev.map((o) => o.id === orderId ? { ...o, status } : o);
        ordersRef.current = next;
        return next;
      });
    }

    function onOrderCancelled({ orderId }: { orderId: string }) {
      setOrders((prev) => {
        const next = prev.filter((o) => o.id !== orderId);
        ordersRef.current = next;
        return next;
      });
    }

    joinKitchen();
    socket.on("connect", joinKitchen);
    socket.on("disconnect", onDisconnect);
    socket.on("order-new", onOrderNew);
    socket.on("order-advance", onOrderAdvance);
    socket.on("order-cancelled", onOrderCancelled);

    return () => {
      socket.off("connect", joinKitchen);
      socket.off("disconnect", onDisconnect);
      socket.off("order-new", onOrderNew);
      socket.off("order-advance", onOrderAdvance);
      socket.off("order-cancelled", onOrderCancelled);
      disconnectSocket();
    };
  }, [restaurantId]);

  // Auto-dismiss toast after 4s
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(id);
  }, [toast]);

  function showToast(msg: string) {
    setToast(msg);
  }

  async function advanceOrder(orderId: string) {
    const order = ordersRef.current.find((o) => o.id === orderId);
    if (!order) return;
    const idx = STATUS_SEQUENCE.indexOf(order.status);
    if (idx === -1 || idx >= STATUS_SEQUENCE.length - 1) return;
    const nextStatus = STATUS_SEQUENCE[idx + 1];

    // Optimistic update
    const prev = [...ordersRef.current];
    const updated = prev.map((o) => o.id === orderId ? { ...o, status: nextStatus } : o);
    setOrders(updated);
    ordersRef.current = updated;

    try {
      const res = await fetch(`/api/orders/${orderId}/status`, { method: "PATCH" });
      if (!res.ok) throw new Error("failed");
    } catch {
      setOrders(prev);
      ordersRef.current = prev;
      showToast("Failed to advance order");
    }
  }

  async function cancelOrder(orderId: string) {
    const order = ordersRef.current.find((o) => o.id === orderId);
    if (!order || !CANCELLABLE_STATUSES.includes(order.status)) return;
    if (!window.confirm(`Cancel order #${String(order.orderNumber).padStart(3, "0")}?`)) return;

    const prev = [...ordersRef.current];
    const updated = prev.filter((o) => o.id !== orderId);
    setOrders(updated);
    ordersRef.current = updated;

    try {
      const res = await fetch(`/api/admin/orders/${orderId}/cancel`, { method: "PATCH" });
      if (!res.ok) throw new Error("failed");
    } catch {
      setOrders(prev);
      ordersRef.current = prev;
      showToast("Failed to cancel order");
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;

    const orderId = active.id as string;
    const targetStatus = over.id as OrderStatus;
    const order = ordersRef.current.find((o) => o.id === orderId);
    if (!order) return;

    const currentIdx = STATUS_SEQUENCE.indexOf(order.status);
    const targetIdx = STATUS_SEQUENCE.indexOf(targetStatus);

    // Only allow drop onto exactly the next status
    if (targetIdx !== currentIdx + 1) return;
    advanceOrder(orderId);
  }

  const visibleStatuses: OrderStatus[] = autoConfirmOrders
    ? ACTIVE_STATUSES.filter((s) => s !== "PENDING")
    : ACTIVE_STATUSES;

  const byStatus = (status: OrderStatus) => orders.filter((o) => o.status === status);
  const todayTotal = orders.length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-smoke">
        <p className="text-sm animate-pulse">Loading orders…</p>
      </div>
    );
  }

  return (
    <>
      {/* Header */}
      <header className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-ash bg-glass">
        <div className="flex items-center gap-3">
          <h1 className="font-bold text-cream text-sm">Kitchen Board</h1>
          <span className="text-[10px] font-mono text-smoke">{todayTotal} order{todayTotal !== 1 ? "s" : ""} today</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono text-smoke">
          <span className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-status-ready animate-pulse" : "bg-ash"}`} />
          {connected ? "Live" : "Polling"}
        </div>
      </header>

      {/* Kanban */}
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="flex gap-3 p-3 flex-1 overflow-x-auto min-h-0">
          {visibleStatuses.map((status) => (
            <KanbanColumn
              key={status}
              status={status}
              orders={byStatus(status)}
              onAdvance={advanceOrder}
              onCancel={cancelOrder}
            />
          ))}
        </div>
      </DndContext>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-80 max-w-[90vw]">
          <div className="bg-glass border border-ember/50 text-cream text-sm px-4 py-3 rounded-2xl shadow-2xl text-center">
            {toast}
          </div>
        </div>
      )}
    </>
  );
}
