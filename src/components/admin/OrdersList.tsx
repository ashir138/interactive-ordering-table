"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { OrderStatus, ApiResponse } from "@/types";
import { STATUS_CONFIG } from "@/types";

interface OrderItem {
  id: string; quantity: number; unitPrice: number; notes: string | null;
  menuItem: { name: string };
  modifiers: { modifier: { name: string } }[];
}
interface KitchenOrder {
  id: string; orderNumber: number; status: OrderStatus; orderType: string;
  totalPrice: number; notes: string | null; createdAt: string;
  items: OrderItem[];
  table: { number: number; label: string | null } | null;
}

const STATUS_OPTIONS: OrderStatus[] = ["PENDING", "CONFIRMED", "PREPARING", "READY", "SERVED", "CANCELLED"];

export default function OrdersList() {
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  useEffect(() => {
    const params = new URLSearchParams();
    if (filterStatus !== "all") params.set("status", filterStatus);
    fetch(`/api/admin/orders?${params}`)
      .then((r) => r.json())
      .then((res: ApiResponse<KitchenOrder[]>) => { if (res.success) setOrders(res.data); })
      .finally(() => setLoading(false));
  }, [filterStatus]);

  function toggle(id: string) {
    setExpanded((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  }

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Orders</h1>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="bg-void border border-ash rounded-xl px-4 py-2 text-cream text-sm outline-none focus:border-ember"
        >
          <option value="all">All statuses</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-16 rounded-2xl bg-glass border border-ash animate-pulse" />)}
        </div>
      ) : orders.length === 0 ? (
        <p className="text-sm text-smoke text-center py-16">No orders found.</p>
      ) : (
        <div className="space-y-2">
          {orders.map((order) => {
            const isOpen = expanded.has(order.id);
            return (
              <div key={order.id} className="bg-glass border border-ash rounded-2xl overflow-hidden">
                <button onClick={() => toggle(order.id)} className="w-full flex items-center gap-4 px-5 py-4 text-left">
                  <span className="font-bold font-mono text-cream w-14">#{String(order.orderNumber).padStart(3, "0")}</span>
                  <span className="text-sm text-smoke flex-1 truncate">
                    {order.table?.label ?? (order.table ? `Table ${order.table.number}` : "Takeaway")}
                  </span>
                  <span className="text-xs font-mono text-smoke">{order.items.length} item{order.items.length !== 1 ? "s" : ""}</span>
                  <span className="text-xs font-mono text-cream">Rs {order.totalPrice.toLocaleString()}</span>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                    order.status === "SERVED" ? "text-status-ready border-status-ready/30" :
                    order.status === "CANCELLED" ? "text-red-400 border-red-500/30" :
                    "text-ember border-ember/30"
                  }`}>{STATUS_CONFIG[order.status].label}</span>
                  <span className="text-smoke">{isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}</span>
                </button>
                {isOpen && (
                  <div className="border-t border-ash px-5 pb-4">
                    <div className="mt-3 space-y-2">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex items-start gap-2 text-xs text-cream">
                          <span className="font-mono text-smoke shrink-0">{item.quantity}×</span>
                          <div>
                            <span>{item.menuItem.name}</span>
                            {item.modifiers.length > 0 && (
                              <p className="text-[10px] text-smoke">{item.modifiers.map(m => m.modifier.name).join(", ")}</p>
                            )}
                            {item.notes && <p className="text-[10px] text-cheese/80 mt-0.5">{item.notes}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                    {order.notes && <p className="text-xs text-smoke mt-2 italic">{order.notes}</p>}
                    <p className="text-[10px] font-mono text-smoke mt-2">
                      {new Date(order.createdAt).toLocaleString()}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
