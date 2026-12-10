"use client";

import Image from "next/image";
import type { CartItem } from "@/types";
import type { FullMenuItem } from "./OrderingExperience";

interface Props {
  items: FullMenuItem[];
  cart: CartItem[];
  onTap: (item: FullMenuItem) => void;
  currency: string;
}

export default function ItemGrid({ items, cart, onTap, currency }: Props) {
  const cartQtyMap = new Map<string, number>();
  for (const ci of cart) {
    cartQtyMap.set(ci.menuItemId, (cartQtyMap.get(ci.menuItemId) ?? 0) + ci.quantity);
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {items.map((item) => {
        const qty = cartQtyMap.get(item.id) ?? 0;
        const hasRequired = item.modifierGroups.some((mg) => mg.isRequired);
        return (
          <button
            key={item.id}
            onClick={() => onTap(item)}
            className={`relative text-left bg-glass border rounded-2xl overflow-hidden transition-all hover:border-ember/50 focus:outline-none focus:ring-2 focus:ring-ember/40
              ${qty > 0 ? "border-ember/60 shadow-[0_0_16px_hsl(24_95%_53%/0.2)]" : "border-ash"}`}
          >
            {item.imageUrl && (
              <div className="relative h-32 w-full bg-void/40">
                <Image src={item.imageUrl} alt={item.name} fill className="object-cover" sizes="200px" />
              </div>
            )}
            <div className={`p-3 ${!item.imageUrl ? "pt-4 pb-4" : ""}`}>
              <p className="font-semibold text-cream text-sm leading-tight">{item.name}</p>
              {item.description && (
                <p className="text-[11px] text-smoke mt-0.5 line-clamp-2">{item.description}</p>
              )}
              <div className="flex items-center justify-between mt-2">
                <span className="text-xs font-mono text-ember">
                  {currency} {item.basePrice.toLocaleString()}
                  {hasRequired && <span className="text-smoke ml-1">+</span>}
                </span>
                {qty > 0 && (
                  <span className="w-5 h-5 rounded-full bg-ember text-void text-[10px] font-bold flex items-center justify-center">
                    {qty}
                  </span>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
