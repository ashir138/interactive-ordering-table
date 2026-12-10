"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

interface Props {
  orderId: string;
  orderNumber: number;
  restaurantSlug: string;
  restaurantName: string;
  tableLabel: string;
  onOrderAgain: () => void;
}

export default function ServedPhase({ orderId, orderNumber, restaurantSlug, restaurantName, tableLabel, onOrderAgain }: Props) {
  const heroRef = useRef<HTMLDivElement>(null);
  const [feedback, setFeedback] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  useEffect(() => {
    if (!heroRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(heroRef.current!.children, { opacity: 0, y: 24 }, {
        opacity: 1, y: 0, duration: 0.6, stagger: 0.1, ease: "power3.out",
      });
    }, heroRef);
    return () => ctx.revert();
  }, []);

  async function submitFeedback() {
    if (!feedback.trim()) return;
    setSubmitting(true);
    setFeedbackError(null);
    try {
      const res = await fetch(`/api/r/${restaurantSlug}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, content: feedback.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setSubmitted(true);
      } else {
        setFeedbackError(data.message ?? "Failed to submit");
      }
    } catch {
      setFeedbackError("Network error — please retry.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-void text-cream flex flex-col">
      <header className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-ash">
        <span className="font-bold text-cream text-sm">{restaurantName}</span>
        <span className="text-[10px] font-mono uppercase tracking-widest text-smoke">{tableLabel}</span>
      </header>

      <div ref={heroRef} className="flex-1 flex flex-col items-center justify-center px-4 py-10 max-w-sm mx-auto w-full gap-6">
        {/* Celebration */}
        <div className="text-center">
          <p className="text-6xl mb-3">🍕</p>
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-status-ready/10 border border-status-ready/30 text-status-ready text-xs font-mono mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-status-ready animate-pulse" />
            Order #{String(orderNumber).padStart(3, "0")} — Served
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Enjoy your meal!</h1>
          <p className="text-sm text-smoke mt-2">Thank you for your order.</p>
        </div>

        {/* Feedback */}
        {!submitted ? (
          <div className="w-full bg-glass border border-ash rounded-2xl p-5 space-y-4">
            <p className="text-sm font-medium text-cream">How was your experience?</p>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value.slice(0, 500))}
              placeholder="Share your thoughts (optional)"
              rows={3}
              className="w-full bg-void border border-ash rounded-xl px-3 py-2 text-cream text-sm placeholder:text-smoke/50 outline-none focus:border-ember resize-none"
            />
            {feedbackError && (
              <p className="text-xs text-red-400">{feedbackError}</p>
            )}
            <div className="flex gap-3">
              <button onClick={onOrderAgain} className="flex-1 py-2.5 rounded-xl border border-ash text-sm text-smoke hover:text-cream hover:border-cream/30">
                Skip
              </button>
              <button
                onClick={submitFeedback}
                disabled={submitting || !feedback.trim()}
                className="flex-1 py-2.5 rounded-xl forno-cta text-void text-sm font-semibold disabled:opacity-40"
              >
                {submitting ? "Sending…" : "Submit"}
              </button>
            </div>
          </div>
        ) : (
          <div className="w-full bg-status-ready/10 border border-status-ready/30 rounded-2xl p-5 text-center text-status-ready text-sm">
            Thank you for your feedback!
          </div>
        )}

        {/* Order again */}
        <button
          onClick={onOrderAgain}
          className="w-full py-3 rounded-2xl border border-ash text-sm text-smoke hover:text-cream hover:border-ember/30 transition-colors"
        >
          Order Again →
        </button>
      </div>
    </div>
  );
}
