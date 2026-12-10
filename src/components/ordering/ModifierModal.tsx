"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { Modifier, CartItemModifier } from "@/types";
import type { FullMenuItem } from "./OrderingExperience";

interface Props {
  item: FullMenuItem;
  currency: string;
  onAdd: (selectedModifiers: CartItemModifier[], notes: string) => void;
  onClose: () => void;
}

export default function ModifierModal({ item, currency, onAdd, onClose }: Props) {
  // Map: groupId → selected modifier IDs
  const [selections, setSelections] = useState<Map<string, Set<string>>>(new Map());
  const [notes, setNotes] = useState("");

  function toggleModifier(groupId: string, modifier: Modifier, maxSel: number) {
    setSelections((prev) => {
      const next = new Map(prev);
      const group = new Set(prev.get(groupId) ?? []);
      if (group.has(modifier.id)) {
        group.delete(modifier.id);
      } else {
        if (maxSel === 1) {
          group.clear();
        } else if (group.size >= maxSel) {
          return prev; // at max, ignore
        }
        group.add(modifier.id);
      }
      next.set(groupId, group);
      return next;
    });
  }

  function isValid() {
    for (const mg of item.modifierGroups) {
      if (!mg.isRequired) continue;
      const sel = selections.get(mg.id)?.size ?? 0;
      if (sel < mg.minSelections) return false;
    }
    return true;
  }

  function computeTotal() {
    let extra = 0;
    for (const mg of item.modifierGroups) {
      const sel = selections.get(mg.id) ?? new Set();
      for (const mod of mg.modifiers) {
        if (sel.has(mod.id)) extra += mod.priceAdjustment;
      }
    }
    return item.basePrice + extra;
  }

  function handleAdd() {
    const selectedMods: CartItemModifier[] = [];
    for (const mg of item.modifierGroups) {
      const sel = selections.get(mg.id) ?? new Set();
      for (const mod of mg.modifiers) {
        if (sel.has(mod.id)) {
          selectedMods.push({ modifierId: mod.id, modifier: mod, priceAdjustment: mod.priceAdjustment });
        }
      }
    }
    onAdd(selectedMods, notes);
  }

  const total = computeTotal();

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-void/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full sm:max-w-md bg-glass border-t sm:border border-ash sm:rounded-2xl max-h-[85vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-ash shrink-0">
          <div>
            <p className="font-bold text-cream">{item.name}</p>
            {item.description && <p className="text-xs text-smoke mt-0.5">{item.description}</p>}
          </div>
          <button onClick={onClose} className="text-smoke hover:text-cream shrink-0 ml-3" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modifier groups */}
        <div className="overflow-y-auto flex-1 p-5 space-y-5">
          {item.modifierGroups.map((mg) => {
            const sel = selections.get(mg.id) ?? new Set();
            const isRadio = mg.maxSelections === 1;
            return (
              <div key={mg.id}>
                <div className="flex items-center gap-2 mb-2">
                  <p className="text-sm font-semibold text-cream">{mg.name}</p>
                  {mg.isRequired && (
                    <span className="text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-ember/15 text-ember border border-ember/30">Required</span>
                  )}
                  {!isRadio && mg.maxSelections > 1 && (
                    <span className="text-[9px] text-smoke">Pick up to {mg.maxSelections}</span>
                  )}
                </div>
                <div className="space-y-1.5">
                  {mg.modifiers.map((mod) => {
                    const checked = sel.has(mod.id);
                    return (
                      <button
                        key={mod.id}
                        onClick={() => toggleModifier(mg.id, mod, mg.maxSelections)}
                        disabled={!checked && !isRadio && sel.size >= mg.maxSelections}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-sm transition-all
                          ${checked ? "bg-ember/10 border-ember text-cream" : "border-ash text-smoke hover:border-cream/30 hover:text-cream disabled:opacity-40"}`}
                      >
                        <div className="flex items-center gap-2.5">
                          {isRadio ? (
                            <span className={`w-3.5 h-3.5 rounded-full border-2 flex-shrink-0 ${checked ? "border-ember bg-ember" : "border-ash"}`} />
                          ) : (
                            <span className={`w-3.5 h-3.5 rounded flex-shrink-0 border ${checked ? "border-ember bg-ember" : "border-ash"}`} />
                          )}
                          {mod.name}
                        </div>
                        <span className={`font-mono text-xs ${mod.priceAdjustment > 0 ? "text-cheese" : mod.priceAdjustment < 0 ? "text-red-400" : "text-smoke"}`}>
                          {mod.priceAdjustment > 0 ? `+${currency} ${mod.priceAdjustment}` : mod.priceAdjustment < 0 ? `-${currency} ${Math.abs(mod.priceAdjustment)}` : "—"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Notes */}
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-smoke mb-2">Special Instructions</p>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value.slice(0, 200))}
              placeholder="e.g. No onions, extra crispy"
              rows={2}
              className="w-full bg-void border border-ash rounded-xl px-3 py-2 text-cream text-sm placeholder:text-smoke/50 outline-none focus:border-ember resize-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 p-5 border-t border-ash flex items-center justify-between gap-4">
          <div>
            <p className="text-[10px] text-smoke uppercase tracking-wider">Total</p>
            <p className="font-mono text-lg font-bold text-ember">{currency} {total.toLocaleString()}</p>
          </div>
          <button
            onClick={handleAdd}
            disabled={!isValid()}
            className="flex-1 py-3 rounded-xl forno-cta text-void font-bold text-sm disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Add to Order →
          </button>
        </div>
      </div>
    </div>
  );
}
