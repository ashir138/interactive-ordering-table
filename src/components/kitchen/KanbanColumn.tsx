"use client";

import { useDroppable } from "@dnd-kit/core";
import OrderCard from "./OrderCard";
import type { KitchenOrder } from "./KitchenBoard";
import type { OrderStatus } from "@/types";

interface Props {
  status: OrderStatus;
  orders: KitchenOrder[];
  onAdvance: (id: string) => void;
  onCancel: (id: string) => void;
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING:   "Incoming",
  CONFIRMED: "Confirmed",
  PREPARING: "Preparing",
  READY:     "Ready",
  SERVED:    "Served",
  CANCELLED: "Cancelled",
};

const COLUMN_ACCENT: Record<OrderStatus, string> = {
  PENDING:   "border-t-status-new",
  CONFIRMED: "border-t-status-preparing",
  PREPARING: "border-t-status-baking",
  READY:     "border-t-status-ready",
  SERVED:    "border-t-smoke",
  CANCELLED: "border-t-red-500",
};

export default function KanbanColumn({ status, orders, onAdvance, onCancel }: Props) {
  const { isOver, setNodeRef } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col gap-2 w-64 shrink-0 bg-glass border border-ash rounded-2xl overflow-hidden transition-colors
        ${isOver ? "border-ember/50 bg-ember/5" : ""}`}
    >
      {/* Column header */}
      <div className={`px-4 py-3 border-b border-ash border-t-2 ${COLUMN_ACCENT[status]}`}>
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-cream uppercase tracking-wider">
            {STATUS_LABELS[status]}
          </p>
          <span className="text-[10px] font-mono text-smoke bg-ash/50 rounded-full px-2 py-0.5">
            {orders.length}
          </span>
        </div>
      </div>

      {/* Cards */}
      <div className="flex flex-col gap-2 p-2 overflow-y-auto flex-1 min-h-[200px] max-h-[calc(100vh-10rem)]">
        {orders.length === 0 ? (
          <div className="flex items-center justify-center h-20 text-smoke/40">
            <p className="text-[10px] font-mono uppercase tracking-wider">Empty</p>
          </div>
        ) : (
          orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onAdvance={onAdvance}
              onCancel={onCancel}
            />
          ))
        )}
      </div>
    </div>
  );
}
