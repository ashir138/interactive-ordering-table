"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Users, X } from "lucide-react";
import type { UserRole, ApiResponse } from "@/types";

interface Staff { id: string; name: string; email: string; role: UserRole; isActive: boolean; createdAt: string }

const ROLES: UserRole[] = ["OWNER", "MANAGER", "KITCHEN_STAFF", "WAITER", "CASHIER"];
const ROLE_LABELS: Record<UserRole, string> = {
  OWNER: "Owner", MANAGER: "Manager", KITCHEN_STAFF: "Kitchen Staff", WAITER: "Waiter", CASHIER: "Cashier",
};

type Modal = { type: "create" } | { type: "edit"; member: Staff } | null;

export default function StaffSection() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<Modal>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "WAITER" as UserRole });
  const [saving, setSaving] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  async function load() {
    const [staffRes, meRes] = await Promise.all([
      fetch("/api/admin/staff").then(r => r.json()),
      fetch("/api/auth/me").then(r => r.json()),
    ]);
    if (staffRes.success) setStaff(staffRes.data);
    if (meRes.success) setCurrentUserId(meRes.data.user.id);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function save() {
    setSaving(true); setError(null);
    if (modal?.type === "create") {
      const res = await fetch("/api/admin/staff", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data: ApiResponse<Staff> = await res.json();
      if (data.success) { setModal(null); await load(); }
      else setError((data as { message?: string }).message ?? "Failed");
    } else if (modal?.type === "edit") {
      const payload: Record<string, unknown> = { name: form.name, role: form.role };
      if (form.password) payload.password = form.password;
      const res = await fetch(`/api/admin/staff/${modal.member.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) { setModal(null); await load(); }
      else setError(data.message ?? "Failed");
    }
    setSaving(false);
  }

  async function toggleActive(member: Staff) {
    const res = await fetch(`/api/admin/staff/${member.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !member.isActive }),
    });
    const data = await res.json();
    if (!data.success) setError(data.message ?? "Failed");
    else await load();
  }

  if (loading) return (
    <div className="p-6 md:p-8">
      <div className="mb-6"><h1 className="text-3xl font-bold">Staff</h1></div>
      <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 rounded-2xl bg-glass border border-ash animate-pulse" />)}</div>
    </div>
  );

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold">Staff</h1>
        <button onClick={() => { setForm({ name: "", email: "", password: "", role: "WAITER" }); setModal({ type: "create" }); setError(null); }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl forno-cta text-void text-sm font-semibold">
          <Plus className="w-4 h-4" /> Add Staff
        </button>
      </div>

      {error && <p className="mb-4 text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3">{error}</p>}

      {staff.length === 0 ? (
        <div className="text-center py-16 text-smoke">
          <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No staff yet</p>
        </div>
      ) : (
        <div className="bg-glass border border-ash rounded-2xl overflow-hidden">
          {staff.map((member, i) => (
            <div key={member.id} className={`flex items-center gap-4 px-5 py-4 ${i > 0 ? "border-t border-ash" : ""}`}>
              <div className="w-9 h-9 rounded-full bg-ember/15 flex items-center justify-center text-ember font-bold text-sm shrink-0">
                {member.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-cream truncate">{member.name}</p>
                <p className="text-[10px] font-mono text-smoke truncate">{member.email}</p>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-ash text-smoke shrink-0">
                {ROLE_LABELS[member.role]}
              </span>
              <span className={`text-[10px] font-mono shrink-0 ${member.isActive ? "text-status-ready" : "text-smoke"}`}>
                {member.isActive ? "Active" : "Inactive"}
              </span>
              <div className="flex items-center gap-1">
                <button onClick={() => { setForm({ name: member.name, email: member.email, password: "", role: member.role }); setModal({ type: "edit", member }); setError(null); }}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-smoke hover:text-cream hover:bg-ash/40">
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                {member.id !== currentUserId && (
                  <button onClick={() => toggleActive(member)}
                    className={`text-[10px] font-mono px-2 py-1 rounded-lg border transition-colors
                      ${member.isActive ? "border-ash text-smoke hover:border-red-500/40 hover:text-red-400" : "border-ash text-smoke hover:border-status-ready/40 hover:text-status-ready"}`}>
                    {member.isActive ? "Deactivate" : "Activate"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-void/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-glass border border-ash rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-cream">{modal.type === "create" ? "Add Staff" : "Edit Staff"}</h2>
              <button onClick={() => setModal(null)} className="text-smoke hover:text-cream"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Name *</label>
                <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember" />
              </div>
              {modal.type === "create" && (
                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Email *</label>
                  <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                    className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember" />
                </div>
              )}
              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">
                  {modal.type === "create" ? "Password *" : "New Password (leave blank to keep)"}
                </label>
                <input type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  placeholder={modal.type === "edit" ? "Leave blank to keep current" : "Min 8 characters"}
                  className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember" />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Role *</label>
                <select value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value as UserRole }))}
                  className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember">
                  {ROLES.filter(r => r !== "OWNER").map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                  <option value="OWNER">Owner</option>
                </select>
              </div>
              {error && <p className="text-xs text-red-400">{error}</p>}
            </div>
            <div className="flex justify-end gap-3 mt-5">
              <button onClick={() => setModal(null)} className="px-5 py-2.5 rounded-xl text-smoke hover:text-cream text-sm">Cancel</button>
              <button onClick={save} disabled={saving}
                className="px-5 py-2.5 rounded-xl forno-cta text-void text-sm font-semibold disabled:opacity-40">
                {saving ? "Saving…" : modal.type === "create" ? "Add Staff" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
