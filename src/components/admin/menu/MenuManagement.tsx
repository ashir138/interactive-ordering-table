"use client";

import { useState } from "react";
import CategoriesTab from "./CategoriesTab";
import ItemsTab from "./ItemsTab";
import ModifiersTab from "./ModifiersTab";

type Tab = "categories" | "items" | "modifiers";

export default function MenuManagement() {
  const [tab, setTab] = useState<Tab>("categories");

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <p className="text-[10px] font-mono uppercase tracking-[0.35em] text-cheese mb-2">Menu</p>
        <h1 className="text-3xl font-bold tracking-tight">Menu Management</h1>
        <p className="text-sm text-smoke mt-1">
          Manage categories, items, and modifier options.
        </p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 p-1 bg-glass border border-ash rounded-xl mb-8 w-fit">
        {(["categories", "items", "modifiers"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-lg text-sm font-medium capitalize transition-all
              ${tab === t ? "bg-ember text-void shadow" : "text-smoke hover:text-cream"}`}
          >
            {t === "modifiers" ? "Modifier Groups" : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "categories" && <CategoriesTab />}
      {tab === "items" && <ItemsTab />}
      {tab === "modifiers" && <ModifiersTab />}
    </div>
  );
}
