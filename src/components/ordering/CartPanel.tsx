"use client";

import { useState } from "react";
import { X, Plus, Minus, ShoppingBag } from "lucide-react";
import type { CartItem } from "@/types";

interface Props {
  cart: CartItem[];
  currency: string;
  onRemove: (localId: string) => void;
  onUpdateQuantity: (localId: string, delta: number) => void;
  onPlaceOrder: (notes?: string) => void;
  placing: boolean;
  error: string | null;
  onClose?: () => void;
  showAsReview?: boolean;
}

export default function CartPanel({ cart, currency, onRemove, onUpdateQuantity, onPlaceOrder, placing, error, onClose, showAsReview }: Props) {
  const [orderNotes, setOrderNotes] = useState("");
  const total = cart.reduce((s, ci) => s + ci.unitPrice * ci.quantity, 0);
  const totalFormatted = Math.round(total * 100) / 100;

  if (cart.length === 0 && !showAsReview) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 text-smoke px-6 py-16">
        <ShoppingBag className="w-10 h-10 opacity-30" />
        <p className="text-sm font-medium">Your order is empty</p>
        <p className="text-xs text-center">Tap items from the menu to add them here.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-ash shrink-0">
        <p className="text-[10px] font-mono uppercase tracking-widest text-smoke">Your Order</p>
        {onClose && (
          <button onClick={onClose} className="text-smoke hover:text-cream" aria-label="Close cart">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Items */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {cart.map((ci) => (
          <div key={ci.localId} className="bg-void/40 border border-ash rounded-xl p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium text-cream leading-tight">{ci.menuItem.name}</p>
              <button onClick={() => onRemove(ci.localId)} className="text-smoke hover:text-red-400 shrink-0 mt-0.5" aria-label="Remove">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {ci.selectedModifiers.length > 0 && (
              <p className="text-[10px] text-smoke mt-1">
                {ci.selectedModifiers.map((m) => m.modifier.name).join(", ")}
              </p>
            )}

            {ci.notes && <p className="text-[10px] text-smoke/70 mt-0.5 italic">{ci.notes}</p>}

            <div className="flex items-center justify-between mt-2">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onUpdateQuantity(ci.localId, -1)}
                  className="w-6 h-6 rounded-full border border-ash text-smoke hover:text-cream hover:border-cream/40 flex items-center justify-center"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="text-sm font-mono text-cream w-4 text-center">{ci.quantity}</span>
                <button
                  onClick={() => onUpdateQuantity(ci.localId, 1)}
                  className="w-6 h-6 rounded-full border border-ash text-smoke hover:text-cream hover:border-cream/40 flex items-center justify-center"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
              <span className="text-xs font-mono text-cream">
                {currency} {(ci.unitPrice * ci.quantity).toLocaleString()}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="shrink-0 px-4 pb-4 pt-3 border-t border-ash space-y-3">
        {/* Order notes */}
        <textarea
          value={orderNotes}
          onChange={(e) => setOrderNotes(e.target.value.slice(0, 300))}
          placeholder="Any special instructions? (optional)"
          rows={2}
          className="w-full bg-void border border-ash rounded-xl px-3 py-2 text-cream text-xs placeholder:text-smoke/50 outline-none focus:border-ember resize-none"
        />

        {/* Total */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-smoke uppercase tracking-wider">Total</span>
          <span className="font-mono text-lg font-bold text-ember">{currency} {totalFormatted.toLocaleString()}</span>
        </div>

        {error && (
          <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-xl px-3 py-2">{error}</p>
        )}

        <button
          onClick={() => onPlaceOrder(orderNotes || undefined)}
          disabled={placing || cart.length === 0}
          className="w-full py-3.5 rounded-xl forno-cta text-void font-bold text-sm disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {placing ? "Placing Order…" : "Place Order →"}
        </button>
      </div>
    </div>
  );
}
