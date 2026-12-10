"use client";

import { useEffect, useState } from "react";
import { Plus, Receipt, X } from "lucide-react";
import type { ApiResponse, BillStatus } from "@/types";

interface Payment { id: string; amount: number; method: string; createdAt: string }
interface BillOrder { id: string; orderNumber: number; totalPrice: number; status: string }
interface Bill {
  id: string; subtotal: number; taxAmount: number; discountAmount: number;
  totalAmount: number; status: BillStatus; createdAt: string; closedAt: string | null;
  table: { number: number; label: string | null };
  payments: Payment[];
  orders: BillOrder[];
}
interface Table { id: string; number: number; label: string | null }

type ModalState =
  | { type: "create" }
  | { type: "detail"; bill: Bill }
  | { type: "payment"; bill: Bill }
  | null;

export default function BillingSection() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<ModalState>(null);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [error, setError] = useState<string | null>(null);

  // Create form state
  const [createTableId, setCreateTableId] = useState("");
  const [createDiscount, setCreateDiscount] = useState("0");
  const [creating, setCreating] = useState(false);

  // Payment form state
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("CASH");
  const [paying, setPaying] = useState(false);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterStatus !== "all") params.set("status", filterStatus);
    const [billRes, tableRes] = await Promise.all([
      fetch(`/api/admin/bills?${params}`).then(r => r.json()),
      fetch("/api/admin/tables").then(r => r.json()),
    ]);
    if (billRes.success) setBills(billRes.data);
    if (tableRes.success) setTables(tableRes.data);
    setLoading(false);
  }

  useEffect(() => { load(); }, [filterStatus]); // eslint-disable-line react-hooks/exhaustive-deps

  async function createBill() {
    if (!createTableId) return;
    setCreating(true); setError(null);
    const res = await fetch("/api/admin/bills", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tableId: createTableId, discountAmount: parseFloat(createDiscount) || 0 }),
    });
    const data: ApiResponse<Bill> = await res.json();
    if (data.success) { setModal(null); await load(); }
    else setError((data as { message?: string }).message ?? "Failed");
    setCreating(false);
  }

  async function recordPayment() {
    if (!modal || modal.type !== "payment") return;
    setPaying(true); setError(null);
    const res = await fetch(`/api/admin/bills/${modal.bill.id}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: parseFloat(payAmount), method: payMethod }),
    });
    const data = await res.json();
    if (data.success) { setModal(null); await load(); }
    else setError(data.message ?? "Failed");
    setPaying(false);
  }

  async function closeBill(id: string) {
    await fetch(`/api/admin/bills/${id}/close`, { method: "PATCH" });
    await load();
  }

  const statusColor = (s: string) =>
    s === "PAID" ? "text-status-ready border-status-ready/30 bg-status-ready/5" :
    s === "OPEN" ? "text-ember border-ember/30 bg-ember/5" :
    "text-smoke border-ash";

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Billing</h1>
        <div className="flex items-center gap-3">
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            className="bg-void border border-ash rounded-xl px-3 py-2 text-cream text-sm outline-none focus:border-ember">
            <option value="all">All</option>
            <option value="OPEN">Open</option>
            <option value="CLOSED">Closed</option>
            <option value="PAID">Paid</option>
          </select>
          <button onClick={() => setModal({ type: "create" })}
            className="flex items-center gap-2 px-4 py-2 rounded-xl forno-cta text-void text-sm font-semibold">
            <Plus className="w-4 h-4" /> New Bill
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 rounded-2xl bg-glass border border-ash animate-pulse" />)}</div>
      ) : bills.length === 0 ? (
        <div className="text-center py-16 text-smoke">
          <Receipt className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No bills yet</p>
          <p className="text-sm mt-1">Create a bill for a table when customers are ready to pay.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {bills.map((bill) => {
            const paid = bill.payments.reduce((s, p) => s + p.amount, 0);
            return (
              <div key={bill.id} className="bg-glass border border-ash rounded-2xl p-5 flex items-center gap-4">
                <div className="flex-1">
                  <p className="font-semibold text-cream text-sm">
                    {bill.table?.label ?? `Table ${bill.table?.number}`}
                  </p>
                  <p className="text-[10px] font-mono text-smoke mt-0.5">
                    {bill.orders.length} order{bill.orders.length !== 1 ? "s" : ""} · {new Date(bill.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-cream font-bold">Rs {bill.totalAmount.toLocaleString()}</p>
                  <p className="text-[10px] font-mono text-smoke">Paid: Rs {paid.toLocaleString()}</p>
                </div>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${statusColor(bill.status)}`}>{bill.status}</span>
                <div className="flex items-center gap-2">
                  {bill.status === "OPEN" && (
                    <>
                      <button onClick={() => { setModal({ type: "payment", bill }); setPayAmount(""); setPayMethod("CASH"); }}
                        className="text-xs px-3 py-1.5 rounded-lg bg-ember/10 border border-ember/30 text-ember hover:bg-ember/20">
                        Pay
                      </button>
                      <button onClick={() => closeBill(bill.id)}
                        className="text-xs px-3 py-1.5 rounded-lg border border-ash text-smoke hover:text-cream">
                        Close
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Bill Modal */}
      {modal?.type === "create" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-void/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-glass border border-ash rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-cream">Create Bill</h2>
              <button onClick={() => setModal(null)} className="text-smoke hover:text-cream"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Table</label>
                <select value={createTableId} onChange={e => setCreateTableId(e.target.value)}
                  className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember">
                  <option value="">Select a table...</option>
                  {tables.map(t => <option key={t.id} value={t.id}>{t.label ?? `Table ${t.number}`}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Discount (Rs)</label>
                <input type="number" min={0} value={createDiscount} onChange={e => setCreateDiscount(e.target.value)}
                  className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember" />
              </div>
              {error && <p className="text-xs text-red-400">{error}</p>}
            </div>
            <div className="flex justify-end gap-3 mt-5">
              <button onClick={() => setModal(null)} className="px-5 py-2.5 rounded-xl text-smoke hover:text-cream text-sm">Cancel</button>
              <button onClick={createBill} disabled={creating || !createTableId}
                className="px-5 py-2.5 rounded-xl forno-cta text-void text-sm font-semibold disabled:opacity-40">
                {creating ? "Creating…" : "Create Bill"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {modal?.type === "payment" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-void/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-glass border border-ash rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-cream">Record Payment</h2>
              <button onClick={() => setModal(null)} className="text-smoke hover:text-cream"><X className="w-5 h-5" /></button>
            </div>
            <div className="mb-4 bg-void/40 rounded-xl p-3">
              <p className="text-xs text-smoke">Bill total: <span className="text-cream font-mono">Rs {modal.bill.totalAmount.toLocaleString()}</span></p>
              <p className="text-xs text-smoke">Already paid: <span className="text-cream font-mono">Rs {modal.bill.payments.reduce((s, p) => s + p.amount, 0).toLocaleString()}</span></p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Amount (Rs)</label>
                <input type="number" min={1} value={payAmount} onChange={e => setPayAmount(e.target.value)}
                  className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember" />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Payment Method</label>
                <select value={payMethod} onChange={e => setPayMethod(e.target.value)}
                  className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember">
                  <option value="CASH">Cash</option>
                  <option value="CARD">Card</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              {error && <p className="text-xs text-red-400">{error}</p>}
            </div>
            <div className="flex justify-end gap-3 mt-5">
              <button onClick={() => setModal(null)} className="px-5 py-2.5 rounded-xl text-smoke hover:text-cream text-sm">Cancel</button>
              <button onClick={recordPayment} disabled={paying || !payAmount}
                className="px-5 py-2.5 rounded-xl forno-cta text-void text-sm font-semibold disabled:opacity-40">
                {paying ? "Recording…" : "Record Payment"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
