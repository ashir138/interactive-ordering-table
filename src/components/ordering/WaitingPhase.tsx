"use client";

import { useEffect, useState } from "react";
import type { OrderStatus } from "@/types";
import { getSocket } from "@/lib/socket-client";
import OrderStatusTracker from "./OrderStatusTracker";
import WaitingGames from "@/components/waiting/WaitingGames";

interface Props {
  orderId: string;
  orderNumber: number;
  status: OrderStatus;
  restaurantId: string;
  tableId: string;
  restaurantName: string;
  tableLabel: string;
  onStatusUpdate: (status: OrderStatus) => void;
}

const STATUS_MESSAGES: Record<OrderStatus, string> = {
  PENDING:   "Order received — waiting for confirmation.",
  CONFIRMED: "Order confirmed — chef is on it!",
  PREPARING: "Your food is being prepared.",
  READY:     "Order ready — heading to your table!",
  SERVED:    "Enjoy your meal!",
  CANCELLED: "Your order was cancelled.",
};

export default function WaitingPhase({ orderId, orderNumber, status, restaurantId, tableId, restaurantName, tableLabel, onStatusUpdate }: Props) {
  const [currentStatus, setCurrentStatus] = useState<OrderStatus>(status);
  const [toasts, setToasts] = useState<string[]>([]);
  const [gamesVisible, setGamesVisible] = useState(true);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const socket = getSocket();

    function joinRoom() {
      socket.emit("join-table", { restaurantId, tableId });
      setConnected(true);
    }

    function handleStatusEvent({ orderId: incomingId, status: newStatus }: { orderId: string; status: OrderStatus }) {
      if (incomingId !== orderId) return;
      setCurrentStatus(newStatus);
      setToasts((prev) => [...prev, STATUS_MESSAGES[newStatus]]);
      onStatusUpdate(newStatus);
    }

    function onDisconnect() { setConnected(false); }
    function onConnect() { joinRoom(); }

    joinRoom();
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("order-status-update", handleStatusEvent);

    // Polling fallback every 5s when socket is unavailable
    const pollId = setInterval(async () => {
      if (socket.connected) return;
      try {
        const res = await fetch(`/api/r/${restaurantId}/orders/${orderId}`);
        // Note: restaurantId here is used as slug proxy; in a real setup we'd pass slug too
        const data = await res.json();
        if (data.success && data.data.status !== currentStatus) {
          setCurrentStatus(data.data.status);
          onStatusUpdate(data.data.status);
        }
      } catch { /* ignore */ }
    }, 5000);

    return () => {
      socket.emit("leave-table", { restaurantId, tableId });
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("order-status-update", handleStatusEvent);
      clearInterval(pollId);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId, restaurantId, tableId]);

  // Auto-dismiss toasts after 4s
  useEffect(() => {
    if (toasts.length === 0) return;
    const id = setTimeout(() => setToasts((prev) => prev.slice(1)), 4000);
    return () => clearTimeout(id);
  }, [toasts]);

  return (
    <div className="min-h-screen bg-void text-cream flex flex-col">
      {/* Header */}
      <header className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-ash">
        <span className="font-bold text-cream text-sm">{restaurantName}</span>
        <span className="text-[10px] font-mono uppercase tracking-widest text-smoke">{tableLabel}</span>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-6 max-w-lg mx-auto w-full space-y-6">
        {/* Order reference */}
        <div className="text-center">
          <p className="text-[10px] font-mono uppercase tracking-widest text-smoke mb-1">Order</p>
          <p className="text-5xl font-bold font-mono text-cream">#{String(orderNumber).padStart(3, "0")}</p>
        </div>

        {/* Status tracker */}
        <OrderStatusTracker status={currentStatus} />

        {/* Status message */}
        <div className="bg-glass border border-ash rounded-2xl px-4 py-3 text-sm text-cream text-center">
          {STATUS_MESSAGES[currentStatus]}
        </div>

        {/* Connection indicator */}
        <div className="flex items-center justify-center gap-2 text-[10px] font-mono text-smoke">
          <span className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-status-ready animate-pulse" : "bg-ash"}`} />
          {connected ? "Live updates active" : "Polling for updates…"}
        </div>

        {/* Mini games */}
        {currentStatus !== "SERVED" && currentStatus !== "CANCELLED" && (
          <div>
            {gamesVisible ? (
              <div className="relative">
                <button
                  onClick={() => setGamesVisible(false)}
                  className="absolute right-3 top-3 z-10 text-[10px] font-mono px-2 py-1 rounded-full bg-void/80 border border-ash text-smoke hover:text-cream"
                >
                  Hide ↓
                </button>
                <WaitingGames />
              </div>
            ) : (
              <button
                onClick={() => setGamesVisible(true)}
                className="w-full py-3 rounded-2xl bg-glass border border-ash text-xs font-mono uppercase tracking-widest text-smoke hover:text-cream hover:border-cream/30"
              >
                🎮 Play while you wait ↑
              </button>
            )}
          </div>
        )}
      </div>

      {/* Toast notifications */}
      {toasts.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-80 max-w-[90vw]">
          <div className="bg-glass border border-ember/50 text-cream text-sm px-4 py-3 rounded-2xl shadow-2xl text-center">
            {toasts[0]}
          </div>
        </div>
      )}
    </div>
  );
}
