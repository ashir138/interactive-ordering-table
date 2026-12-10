"use client";

import { useDraggable } from "@dnd-kit/core";
import { X } from "lucide-react";
import type { KitchenOrder } from "./KitchenBoard";
import { CANCELLABLE_STATUSES, STATUS_SEQUENCE } from "@/types";
import type { OrderStatus } from "@/types";

interface Props {
  order: KitchenOrder;
  onAdvance: (id: string) => void;
  onCancel: (id: string) => void;
}

function timeAgo(dateStr: string): string {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING:   "text-status-new border-status-new/30 bg-status-new/5",
  CONFIRMED: "text-status-preparing border-status-preparing/30 bg-status-preparing/5",
  PREPARING: "text-status-baking border-status-baking/30 bg-status-baking/5",
  READY:     "text-status-ready border-status-ready/30 bg-status-ready/5",
  SERVED:    "text-smoke border-ash bg-void",
  CANCELLED: "text-red-400 border-red-500/30 bg-red-500/5",
};

export default function OrderCard({ order, onAdvance, onCancel }: Props) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: order.id });

  const canAdvance = STATUS_SEQUENCE.indexOf(order.status) < STATUS_SEQUENCE.length - 1
    && order.status !== "CANCELLED";
  const canCancel = CANCELLABLE_STATUSES.includes(order.status);

  const style = transform ? { transform: `translate3d(${transform.x}px,${transform.y}px,0)` } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-order-id={order.id}
      className={`bg-void border rounded-2xl p-4 flex flex-col gap-3 cursor-grab active:cursor-grabbing select-none
        ${isDragging ? "opacity-50 shadow-2xl scale-105" : ""}
        ${STATUS_COLORS[order.status]}`}
      {...attributes}
      {...listeners}
    >
      {/* Top row: order number + time + cancel */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-2xl font-bold font-mono text-cream">
            #{String(order.orderNumber).padStart(3, "0")}
          </span>
          <div className="flex items-center gap-2 mt-0.5">
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${order.orderType === "TAKEAWAY" ? "text-cheese border-cheese/30" : "text-smoke border-ash"}`}>
              {order.orderType === "TAKEAWAY" ? "Take Away" : order.table?.label ?? `Table ${order.table?.number ?? "?"}`}
            </span>
            <span className="text-[10px] font-mono text-smoke">{timeAgo(order.createdAt)}</span>
          </div>
        </div>
        {canCancel && (
          <button
            onClick={(e) => { e.stopPropagation(); onCancel(order.id); }}
            onPointerDown={(e) => e.stopPropagation()}
            className="text-smoke hover:text-red-400 transition-colors shrink-0 mt-0.5"
            aria-label="Cancel order"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Items */}
      <ul className="space-y-1.5">
        {order.items.map((item) => (
          <li key={item.id} className="text-xs text-cream">
            <div className="flex items-start gap-1.5">
              <span className="font-mono text-smoke shrink-0">{item.quantity}×</span>
              <div>
                <span className="font-medium">{item.menuItem.name}</span>
                {item.modifiers.length > 0 && (
                  <p className="text-[10px] text-smoke mt-0.5">
                    {item.modifiers.map((m) => m.modifier.name).join(", ")}
                  </p>
                )}
                {item.notes && (
                  <p className="text-[10px] text-cheese/90 mt-0.5 bg-cheese/10 border border-cheese/20 rounded px-1.5 py-0.5">
                    ⚑ {item.notes}
                  </p>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>

      {/* Order notes */}
      {order.notes && (
        <p className="text-[10px] text-cheese/80 bg-cheese/10 border border-cheese/20 rounded-lg px-2 py-1.5">
          ⚑ {order.notes}
        </p>
      )}

      {/* Advance button */}
      {canAdvance && (
        <button
          onClick={(e) => { e.stopPropagation(); onAdvance(order.id); }}
          onPointerDown={(e) => e.stopPropagation()}
          className="w-full py-2 rounded-xl bg-ember/15 border border-ember/30 text-ember text-xs font-semibold hover:bg-ember/25 transition-colors"
        >
          Advance →
        </button>
      )}
    </div>
  );
}
