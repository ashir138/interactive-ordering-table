"use client";

import { useState } from "react";
import type { MenuCategory, CartItem } from "@/types";
import type { FullMenuItem } from "./OrderingExperience";
import ItemGrid from "./ItemGrid";

interface Props {
  categories: (MenuCategory & { items: FullMenuItem[] })[];
  onItemTap: (item: FullMenuItem) => void;
  cart: CartItem[];
  currency: string;
}

export default function BrowseMenu({ categories, onItemTap, cart, currency }: Props) {
  const [activeId, setActiveId] = useState(categories[0]?.id ?? "");
  const activeCategory = categories.find((c) => c.id === activeId) ?? categories[0];

  if (categories.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-smoke">
        <p className="text-sm">No menu items available yet.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Category tabs */}
      {categories.length > 1 && (
        <div className="flex gap-2 px-4 pt-4 overflow-x-auto shrink-0 pb-2 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveId(cat.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all shrink-0
                ${activeId === cat.id ? "bg-ember text-void" : "bg-glass border border-ash text-smoke hover:text-cream"}`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {/* Items */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeCategory && (
          <>
            {activeCategory.description && (
              <p className="text-sm text-smoke mb-4">{activeCategory.description}</p>
            )}
            <ItemGrid
              items={activeCategory.items}
              cart={cart}
              onTap={onItemTap}
              currency={currency}
            />
            {activeCategory.items.length === 0 && (
              <p className="text-sm text-smoke text-center py-12">No items in this category yet.</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
