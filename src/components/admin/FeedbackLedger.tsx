"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, ShieldX } from "lucide-react";
import type { Feedback, ApiResponse } from "@/types";
import { verifyChain } from "@/lib/hash-browser";

interface FeedbackEntry extends Feedback {
  order: { orderNumber: number; totalPrice: number };
}

export default function FeedbackLedger() {
  const [feedbacks, setFeedbacks] = useState<FeedbackEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<{ valid: boolean; failedAt: number | null } | null>(null);

  useEffect(() => {
    fetch("/api/admin/feedback")
      .then(r => r.json())
      .then((res: ApiResponse<FeedbackEntry[]>) => { if (res.success) setFeedbacks(res.data); })
      .finally(() => setLoading(false));
  }, []);

  async function verify() {
    setVerifying(true);
    const result = await verifyChain(feedbacks);
    setVerifyResult(result);
    setVerifying(false);
  }

  if (loading) return (
    <div className="p-6 md:p-8">
      <div className="mb-6"><h1 className="text-3xl font-bold">Feedback</h1></div>
      <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 rounded-2xl bg-glass border border-ash animate-pulse" />)}</div>
    </div>
  );

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Feedback</h1>
          <p className="text-sm text-smoke mt-1">{feedbacks.length} entr{feedbacks.length !== 1 ? "ies" : "y"} · tamper-evident chain</p>
        </div>
        {feedbacks.length > 0 && (
          <button onClick={verify} disabled={verifying}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-glass border border-ash text-smoke hover:text-cream hover:border-cream/30 text-sm transition-colors disabled:opacity-40">
            {verifying ? "Verifying…" : "Verify Chain"}
          </button>
        )}
      </div>

      {verifyResult && (
        <div className={`mb-5 flex items-center gap-3 px-4 py-3 rounded-xl border ${verifyResult.valid ? "bg-status-ready/10 border-status-ready/30 text-status-ready" : "bg-red-500/10 border-red-500/30 text-red-400"}`}>
          {verifyResult.valid ? <ShieldCheck className="w-5 h-5" /> : <ShieldX className="w-5 h-5" />}
          <p className="text-sm font-medium">
            {verifyResult.valid ? "Chain is intact — all blocks verified." : `Chain broken at block ${verifyResult.failedAt! + 1}.`}
          </p>
        </div>
      )}

      {feedbacks.length === 0 ? (
        <p className="text-sm text-smoke text-center py-16">No feedback submitted yet.</p>
      ) : (
        <div className="space-y-3">
          {feedbacks.map((entry, i) => (
            <div key={entry.id} className="bg-glass border border-ash rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <span className="text-[10px] font-mono text-smoke">Block {i + 1} · Order #{String(entry.order.orderNumber).padStart(3, "0")}</span>
                </div>
                <span className="text-[10px] font-mono text-smoke shrink-0">
                  {new Date(entry.timestamp).toLocaleString()}
                </span>
              </div>
              <p className="text-sm text-cream">{entry.content}</p>
              <div className="mt-3 space-y-1">
                <p className="text-[9px] font-mono text-smoke/60 truncate">hash: {entry.blockHash}</p>
                <p className="text-[9px] font-mono text-smoke/60 truncate">prev: {entry.prevHash}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
