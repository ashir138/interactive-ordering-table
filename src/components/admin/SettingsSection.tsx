"use client";

import { useEffect, useState } from "react";
import type { ApiResponse } from "@/types";

interface RestaurantSettings {
  id: string; name: string; description: string | null; phone: string | null;
  email: string | null; logoUrl: string | null; currency: string; taxRate: number;
  theme: { primaryColor?: string; accentColor?: string } | null;
}
interface OutletSettings {
  id: string; name: string; address: string | null; phone: string | null; autoConfirmOrders: boolean;
}

export default function SettingsSection() {
  const [outlet, setOutlet] = useState<OutletSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingOutlet, setSavingOutlet] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Restaurant form
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [currency, setCurrency] = useState("PKR");
  const [taxRate, setTaxRate] = useState("0");
  const [primaryColor, setPrimaryColor] = useState("24 95% 53%");
  const [accentColor, setAccentColor] = useState("42 92% 62%");

  // Outlet form
  const [outletName, setOutletName] = useState("");
  const [outletAddress, setOutletAddress] = useState("");
  const [outletPhone, setOutletPhone] = useState("");
  const [autoConfirm, setAutoConfirm] = useState(true);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then(r => r.json())
      .then((res: ApiResponse<{ restaurant: RestaurantSettings; outlet: OutletSettings | null }>) => {
        if (res.success) {
          const r = res.data.restaurant;
          setName(r.name);
          setDescription(r.description ?? "");
          setPhone(r.phone ?? "");
          setEmail(r.email ?? "");
          setCurrency(r.currency);
          setTaxRate(String(Math.round(r.taxRate * 100)));
          setPrimaryColor(r.theme?.primaryColor ?? "24 95% 53%");
          setAccentColor(r.theme?.accentColor ?? "42 92% 62%");
          const o = res.data.outlet;
          if (o) {
            setOutlet(o);
            setOutletName(o.name);
            setOutletAddress(o.address ?? "");
            setOutletPhone(o.phone ?? "");
            setAutoConfirm(o.autoConfirmOrders);
          }
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function saveRestaurant() {
    setSaving(true); setError(null); setSuccess(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim(),
        description: description.trim() || null,
        phone: phone.trim() || null,
        email: email.trim() || null,
        currency,
        taxRate: parseFloat(taxRate) / 100,
        theme: { primaryColor, accentColor },
      }),
    });
    const data = await res.json();
    if (data.success) setSuccess("Restaurant settings saved.");
    else setError(data.message ?? "Failed");
    setSaving(false);
  }

  async function saveOutlet() {
    setSavingOutlet(true); setError(null); setSuccess(null);
    const res = await fetch("/api/admin/settings/outlet", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: outletName.trim(),
        address: outletAddress.trim() || null,
        phone: outletPhone.trim() || null,
        autoConfirmOrders: autoConfirm,
      }),
    });
    const data = await res.json();
    if (data.success) setSuccess("Outlet settings saved.");
    else setError(data.message ?? "Failed");
    setSavingOutlet(false);
  }

  if (loading) return (
    <div className="p-6 md:p-8">
      <h1 className="text-3xl font-bold mb-6">Settings</h1>
      <div className="space-y-4">{[1,2,3].map(i => <div key={i} className="h-12 rounded-xl bg-glass border border-ash animate-pulse" />)}</div>
    </div>
  );

  return (
    <div className="p-6 md:p-8 max-w-2xl mx-auto space-y-8">
      <div>
        <p className="text-[10px] font-mono uppercase tracking-[0.35em] text-cheese mb-2">Configuration</p>
        <h1 className="text-3xl font-bold">Settings</h1>
      </div>

      {success && <p className="text-sm text-status-ready bg-status-ready/10 border border-status-ready/30 rounded-xl px-4 py-3">{success}</p>}
      {error && <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3">{error}</p>}

      {/* Restaurant Profile */}
      <section className="bg-glass border border-ash rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold text-cream">Restaurant Profile</h2>
        {[
          { label: "Name", value: name, onChange: setName, placeholder: "Restaurant name" },
          { label: "Description", value: description, onChange: setDescription, placeholder: "Short description" },
          { label: "Phone", value: phone, onChange: setPhone, placeholder: "+92 300 0000000" },
          { label: "Email", value: email, onChange: setEmail, placeholder: "owner@restaurant.com" },
        ].map(({ label, value, onChange, placeholder }) => (
          <div key={label}>
            <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">{label}</label>
            <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
              className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember" />
          </div>
        ))}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Currency</label>
            <input value={currency} onChange={e => setCurrency(e.target.value)} placeholder="PKR"
              className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember" />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Tax Rate (%)</label>
            <input type="number" min={0} max={100} value={taxRate} onChange={e => setTaxRate(e.target.value)}
              className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember" />
          </div>
        </div>
        <button onClick={saveRestaurant} disabled={saving}
          className="w-full py-3 rounded-xl forno-cta text-void font-semibold text-sm disabled:opacity-40">
          {saving ? "Saving…" : "Save Restaurant Settings"}
        </button>
      </section>

      {/* Theme */}
      <section className="bg-glass border border-ash rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold text-cream">Theme</h2>
        <p className="text-xs text-smoke">HSL color values (e.g. <code className="font-mono">24 95% 53%</code>)</p>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Primary Color</label>
            <input value={primaryColor} onChange={e => setPrimaryColor(e.target.value)}
              placeholder="24 95% 53%"
              className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember font-mono" />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Accent Color</label>
            <input value={accentColor} onChange={e => setAccentColor(e.target.value)}
              placeholder="42 92% 62%"
              className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember font-mono" />
          </div>
        </div>
        <div className="flex gap-3">
          <div className="flex-1 h-10 rounded-xl" style={{ background: `hsl(${primaryColor})` }} />
          <div className="flex-1 h-10 rounded-xl" style={{ background: `hsl(${accentColor})` }} />
        </div>
        <button onClick={saveRestaurant} disabled={saving}
          className="w-full py-3 rounded-xl forno-cta text-void font-semibold text-sm disabled:opacity-40">
          {saving ? "Saving…" : "Save Theme"}
        </button>
      </section>

      {/* Outlet */}
      {outlet && (
        <section className="bg-glass border border-ash rounded-2xl p-6 space-y-4">
          <h2 className="font-semibold text-cream">Outlet Settings</h2>
          {[
            { label: "Outlet Name", value: outletName, onChange: setOutletName, placeholder: "Main Branch" },
            { label: "Address", value: outletAddress, onChange: setOutletAddress, placeholder: "123 Street, City" },
            { label: "Phone", value: outletPhone, onChange: setOutletPhone, placeholder: "+92 300 0000000" },
          ].map(({ label, value, onChange, placeholder }) => (
            <div key={label}>
              <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">{label}</label>
              <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
                className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember" />
            </div>
          ))}
          <label className="flex items-center gap-3 cursor-pointer">
            <span className="relative inline-block">
              <input type="checkbox" checked={autoConfirm} onChange={e => setAutoConfirm(e.target.checked)} className="sr-only" />
              <span className={`block w-10 h-6 rounded-full transition-colors ${autoConfirm ? "bg-ember" : "bg-ash"}`} />
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-void rounded-full shadow transition-transform ${autoConfirm ? "translate-x-4" : ""}`} />
            </span>
            <span className="text-sm text-cream">Auto-confirm orders <span className="text-smoke">(skip PENDING step)</span></span>
          </label>
          <button onClick={saveOutlet} disabled={savingOutlet}
            className="w-full py-3 rounded-xl forno-cta text-void font-semibold text-sm disabled:opacity-40">
            {savingOutlet ? "Saving…" : "Save Outlet Settings"}
          </button>
        </section>
      )}
    </div>
  );
}
