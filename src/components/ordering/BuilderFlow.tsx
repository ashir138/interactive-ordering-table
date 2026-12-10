"use client";

import { useState } from "react";
import type { MenuCategory, CartItem } from "@/types";
import type { FullMenuItem } from "./OrderingExperience";
import OrbitRing from "./OrbitRing";
import ItemGrid from "./ItemGrid";
import BrowseMenu from "./BrowseMenu";
import CartPanel from "./CartPanel";

interface Props {
  builderCategories: (MenuCategory & { items: FullMenuItem[] })[];
  browseCategories: (MenuCategory & { items: FullMenuItem[] })[];
  onItemTap: (item: FullMenuItem) => void;
  cart: CartItem[];
  onPlaceOrder: (notes?: string) => void;
  placing: boolean;
  placeError: string | null;
  currency: string;
}

export default function BuilderFlow({ builderCategories, browseCategories, onItemTap, cart, onPlaceOrder, placing, placeError, currency }: Props) {
  const totalSteps = builderCategories.length + (browseCategories.length > 0 ? 1 : 0) + 1; // +1 for review
  const [step, setStep] = useState(0);

  const isAddMoreStep = step === builderCategories.length && browseCategories.length > 0;
  const isReviewStep = step === totalSteps - 1;
  const currentCategory = !isAddMoreStep && !isReviewStep ? builderCategories[step] : null;

  function canNext() {
    if (!currentCategory) return true;
    const selectedCount = cart.filter((ci) => currentCategory.items.some((i) => i.id === ci.menuItemId)).length;
    return selectedCount >= currentCategory.minItems;
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Step indicator */}
      <div className="px-4 py-3 border-b border-ash shrink-0">
        <div className="flex items-center gap-1.5">
          {Array.from({ length: totalSteps }, (_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === step ? "w-6 bg-ember" : i < step ? "w-1.5 bg-ember/40" : "w-1.5 bg-ash"
              }`}
            />
          ))}
        </div>
        <p className="text-[10px] font-mono uppercase tracking-widest text-smoke mt-2">
          {isReviewStep ? "Review & Place Order" : isAddMoreStep ? "Add More" : `Step ${step + 1} — ${currentCategory?.name}`}
        </p>
      </div>

      {/* Step content */}
      <div className="flex-1 overflow-y-auto p-4">
        {isReviewStep ? (
          <CartPanel
            cart={cart}
            currency={currency}
            onRemove={() => {}}
            onUpdateQuantity={() => {}}
            onPlaceOrder={onPlaceOrder}
            placing={placing}
            error={placeError}
            showAsReview
          />
        ) : isAddMoreStep ? (
          <BrowseMenu
            categories={browseCategories}
            onItemTap={onItemTap}
            cart={cart}
            currency={currency}
          />
        ) : currentCategory ? (
          <div className="flex flex-col items-center">
            {currentCategory.description && (
              <p className="text-sm text-smoke mb-4 text-center">{currentCategory.description}</p>
            )}
            {currentCategory.displayMode === "orbit" ? (
              <OrbitRing
                items={currentCategory.items}
                cart={cart}
                onTap={onItemTap}
                currency={currency}
              />
            ) : (
              <ItemGrid
                items={currentCategory.items}
                cart={cart}
                onTap={onItemTap}
                currency={currency}
              />
            )}
            {currentCategory.minItems > 0 && (
              <p className="text-xs text-smoke mt-4">
                {cart.filter((ci) => currentCategory.items.some((i) => i.id === ci.menuItemId)).length} / {currentCategory.minItems} required
              </p>
            )}
          </div>
        ) : null}
      </div>

      {/* Nav buttons */}
      {!isReviewStep && (
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-3 border-t border-ash">
          <button
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="px-5 py-2.5 rounded-xl text-sm text-smoke hover:text-cream disabled:opacity-30"
          >
            ← Back
          </button>
          <button
            onClick={() => setStep((s) => s + 1)}
            disabled={!canNext()}
            className="px-6 py-2.5 rounded-xl forno-cta text-void text-sm font-bold disabled:opacity-40"
          >
            {step === totalSteps - 2 ? "Review Order →" : "Next →"}
          </button>
        </div>
      )}
    </div>
  );
}
