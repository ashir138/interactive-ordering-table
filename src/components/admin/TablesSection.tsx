"use client";

import { useEffect, useState } from "react";
import { Plus, QrCode, Pencil, Eye, EyeOff, X, Download, Printer } from "lucide-react";
import type { ApiResponse } from "@/types";

interface Table {
  id: string; number: number; label: string | null; capacity: number;
  isActive: boolean; qrToken: string; _count: { orders: number };
}

type Modal =
  | { type: "create" }
  | { type: "edit"; table: Table }
  | { type: "qr"; tableId: string; tableNumber: number; tableLabel: string | null; url: string; dataUrl: string }
  | null;

export default function TablesSection() {
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<Modal>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ number: "", label: "", capacity: "4" });
  const [saving, setSaving] = useState(false);
  const [qrLoading, setQrLoading] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/admin/tables").then(r => r.json());
    if (res.success) setTables(res.data);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function save() {
    setSaving(true); setError(null);
    if (modal?.type === "create") {
      const res = await fetch("/api/admin/tables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ number: parseInt(form.number), label: form.label || null, capacity: parseInt(form.capacity) }),
      });
      const data: ApiResponse<Table> = await res.json();
      if (data.success) { setModal(null); await load(); }
      else setError((data as { message?: string }).message ?? "Failed");
    } else if (modal?.type === "edit") {
      const res = await fetch(`/api/admin/tables/${modal.table.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: form.label || null, capacity: parseInt(form.capacity) }),
      });
      const data = await res.json();
      if (data.success) { setModal(null); await load(); }
      else setError(data.message ?? "Failed");
    }
    setSaving(false);
  }

  async function toggleActive(table: Table) {
    await fetch(`/api/admin/tables/${table.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !table.isActive }),
    });
    await load();
  }

  async function showQr(table: Table) {
    setQrLoading(table.id);
    const res = await fetch(`/api/admin/tables/${table.id}/qr`).then(r => r.json());
    if (res.success) {
      setModal({ type: "qr", tableId: table.id, tableNumber: table.number, tableLabel: table.label, url: res.data.url, dataUrl: res.data.dataUrl });
    }
    setQrLoading(null);
  }

  function downloadQr(dataUrl: string, tableNumber: number) {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `table-${tableNumber}-qr.png`;
    a.click();
  }

  if (loading) return (
    <div className="p-6 md:p-8">
      <div className="mb-6"><h1 className="text-3xl font-bold">Tables</h1></div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1,2,3,4].map(i => <div key={i} className="h-24 rounded-2xl bg-glass border border-ash animate-pulse" />)}
      </div>
    </div>
  );

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold">Tables</h1>
        <button onClick={() => { setForm({ number: String(tables.length + 1), label: "", capacity: "4" }); setModal({ type: "create" }); setError(null); }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl forno-cta text-void text-sm font-semibold">
          <Plus className="w-4 h-4" /> Add Table
        </button>
      </div>

      {tables.length === 0 ? (
        <div className="text-center py-16 text-smoke">
          <p className="font-medium">No tables yet</p>
          <p className="text-sm mt-1">Add tables to let customers scan QR codes and order.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tables.map((table) => (
            <div key={table.id} className={`bg-glass border rounded-2xl p-5 transition-all ${table.isActive ? "border-ash" : "border-ash opacity-60"}`}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-bold text-cream text-lg">{table.label ?? `Table ${table.number}`}</p>
                  <p className="text-[10px] font-mono text-smoke mt-0.5">#{table.number} · Capacity {table.capacity}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => { setForm({ number: String(table.number), label: table.label ?? "", capacity: String(table.capacity) }); setModal({ type: "edit", table }); setError(null); }}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-smoke hover:text-cream hover:bg-ash/40">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => toggleActive(table)}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-smoke hover:text-cream hover:bg-ash/40">
                    {table.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <button
                onClick={() => showQr(table)}
                disabled={qrLoading === table.id}
                className="mt-4 w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-ash text-smoke hover:border-ember/50 hover:text-ember text-xs font-mono uppercase tracking-wider transition-colors disabled:opacity-40"
              >
                <QrCode className="w-3.5 h-3.5" />
                {qrLoading === table.id ? "Loading…" : "Show QR"}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {(modal?.type === "create" || modal?.type === "edit") && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-void/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-glass border border-ash rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-cream">{modal.type === "create" ? "Add Table" : "Edit Table"}</h2>
              <button onClick={() => setModal(null)} className="text-smoke hover:text-cream"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              {modal.type === "create" && (
                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Table Number *</label>
                  <input type="number" min={1} value={form.number} onChange={e => setForm(p => ({ ...p, number: e.target.value }))}
                    className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember" />
                </div>
              )}
              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Label (optional)</label>
                <input value={form.label} onChange={e => setForm(p => ({ ...p, label: e.target.value }))}
                  placeholder="e.g. Window Booth"
                  className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember" />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Capacity</label>
                <input type="number" min={1} value={form.capacity} onChange={e => setForm(p => ({ ...p, capacity: e.target.value }))}
                  className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember" />
              </div>
              {error && <p className="text-xs text-red-400">{error}</p>}
            </div>
            <div className="flex justify-end gap-3 mt-5">
              <button onClick={() => setModal(null)} className="px-5 py-2.5 rounded-xl text-smoke hover:text-cream text-sm">Cancel</button>
              <button onClick={save} disabled={saving}
                className="px-5 py-2.5 rounded-xl forno-cta text-void text-sm font-semibold disabled:opacity-40">
                {saving ? "Saving…" : modal.type === "create" ? "Add Table" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QR Modal */}
      {modal?.type === "qr" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-void/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-glass border border-ash rounded-2xl p-6 shadow-2xl text-center">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-cream">
                {modal.tableLabel ?? `Table ${modal.tableNumber}`}
              </h2>
              <button onClick={() => setModal(null)} className="text-smoke hover:text-cream"><X className="w-5 h-5" /></button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={modal.dataUrl} alt="QR Code" className="w-48 h-48 mx-auto rounded-xl" />
            <p className="text-[10px] font-mono text-smoke mt-3 break-all">{modal.url}</p>
            <div className="flex gap-3 mt-5">
              <button onClick={() => window.print()}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-ash text-smoke hover:text-cream text-sm">
                <Printer className="w-4 h-4" /> Print
              </button>
              <button onClick={() => downloadQr(modal.dataUrl, modal.tableNumber)}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl forno-cta text-void text-sm font-semibold">
                <Download className="w-4 h-4" /> Download
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
