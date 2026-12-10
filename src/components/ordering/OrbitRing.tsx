"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import type { CartItem } from "@/types";
import type { FullMenuItem } from "./OrderingExperience";

interface Props {
  items: FullMenuItem[];
  cart: CartItem[];
  onTap: (item: FullMenuItem) => void;
  currency: string;
  ringSize?: number;
  tileSize?: number;
}

export default function OrbitRing({ items, cart, onTap, ringSize = 560, tileSize = 80 }: Props) {
  const orbitRef = useRef<HTMLDivElement>(null);
  const tileRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [isDragging, setIsDragging] = useState(false);

  const cartQtyMap = new Map<string, number>();
  for (const ci of cart) {
    cartQtyMap.set(ci.menuItemId, (cartQtyMap.get(ci.menuItemId) ?? 0) + ci.quantity);
  }

  const positions = items.map((_, i) => {
    const r = ringSize / 2 - tileSize / 2;
    const angle = (i / items.length) * Math.PI * 2 - Math.PI / 2;
    return { x: r * Math.cos(angle), y: r * Math.sin(angle) };
  });

  useEffect(() => {
    if (!orbitRef.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tween = gsap.to(orbitRef.current, {
      rotation: 360,
      duration: 40,
      repeat: -1,
      ease: "none",
      transformOrigin: "50% 50%",
    });
    // Counter-rotate each tile so labels stay upright
    const tileTweens = items.map((item) => {
      const el = tileRefs.current.get(item.id);
      if (!el) return null;
      return gsap.to(el, { rotation: -360, duration: 40, repeat: -1, ease: "none", transformOrigin: "50% 50%" });
    });
    return () => {
      tween.kill();
      tileTweens.forEach((t) => t?.kill());
    };
  }, [items]);

  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{ width: ringSize, height: ringSize, maxWidth: "90vw", maxHeight: "90vw" }}
    >
      {/* Guide ring */}
      <div className="absolute inset-[20%] rounded-full border border-dashed border-ash/30 pointer-events-none" />

      {/* Orbit container */}
      <div ref={orbitRef} className="absolute inset-0 pointer-events-none">
        {items.map((item, i) => {
          const pos = positions[i];
          const qty = cartQtyMap.get(item.id) ?? 0;
          const isSelected = qty > 0;
          return (
            <button
              key={item.id}
              ref={(el) => { if (el) tileRefs.current.set(item.id, el); else tileRefs.current.delete(item.id); }}
              onPointerDown={() => setIsDragging(false)}
              onPointerMove={() => setIsDragging(true)}
              onClick={() => { if (!isDragging) onTap(item); }}
              className={`absolute pointer-events-auto flex flex-col items-center rounded-full border backdrop-blur-md transition-all outline-none focus-visible:ring-2 focus-visible:ring-ember
                ${isSelected ? "border-ember shadow-[0_0_20px_hsl(24_95%_53%/0.4)]" : "border-cream/20 hover:border-ember/50"}`}
              style={{
                width: tileSize,
                height: tileSize,
                left: "50%",
                top: "50%",
                transform: `translate(${pos.x}px, ${pos.y}px) translate(-50%, -50%)`,
                background: "radial-gradient(circle at 50% 38%, hsl(30 12% 14% / 0.9), hsl(240 10% 5% / 0.95))",
              }}
              aria-label={`${item.name}, add to order`}
              aria-pressed={isSelected}
            >
              {item.imageUrl ? (
                <Image src={item.imageUrl} alt="" fill className="object-contain p-2 rounded-full pointer-events-none" sizes={`${tileSize}px`} />
              ) : (
                <span className="text-xs text-cream/70 text-center px-1 leading-tight">{item.name}</span>
              )}
              {isSelected && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-ember text-void text-[10px] font-bold flex items-center justify-center shadow">
                  {qty}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Center placeholder */}
      <div className="absolute inset-[26%] rounded-full bg-glass border border-ash/30 flex items-center justify-center pointer-events-none">
        <p className="text-[9px] font-mono uppercase tracking-widest text-smoke/50 text-center leading-relaxed">
          Tap to<br />select
        </p>
      </div>
    </div>
  );
}
