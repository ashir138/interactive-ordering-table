"use client";

import type { OrderStatus } from "@/types";
import { STATUS_SEQUENCE } from "@/types";

interface Props {
  status: OrderStatus;
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING:   "Received",
  CONFIRMED: "Confirmed",
  PREPARING: "Preparing",
  READY:     "Ready",
  SERVED:    "Served",
  CANCELLED: "Cancelled",
};

export default function OrderStatusTracker({ status }: Props) {
  if (status === "CANCELLED") {
    return (
      <div className="bg-red-500/10 border border-red-500/30 rounded-2xl px-4 py-3 text-sm text-red-400 text-center">
        This order was cancelled.
      </div>
    );
  }

  const currentIdx = STATUS_SEQUENCE.indexOf(status);

  return (
    <div className="bg-glass border border-ash rounded-2xl p-4">
      <div className="flex items-center justify-between gap-1">
        {STATUS_SEQUENCE.map((s, i) => {
          const isActive = i === currentIdx;
          const isDone = i < currentIdx;
          return (
            <div key={s} className="flex flex-col items-center gap-1 flex-1">
              <div
                className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-all
                  ${isDone ? "bg-status-ready border-status-ready" : isActive ? "border-ember bg-ember/15" : "border-ash bg-void"}`}
              >
                {isDone ? (
                  <svg className="w-3.5 h-3.5 text-void" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                ) : isActive ? (
                  <span className="w-2.5 h-2.5 rounded-full bg-ember animate-pulse" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-ash" />
                )}
              </div>
              <p className={`text-[9px] font-mono uppercase tracking-wide text-center leading-tight
                ${isActive ? "text-ember" : isDone ? "text-status-ready" : "text-smoke/50"}`}>
                {STATUS_LABELS[s]}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
