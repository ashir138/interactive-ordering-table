"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Eye, EyeOff, Layers } from "lucide-react";

interface Category {
  id: string;
  name: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  isBuilderStep: boolean;
  displayMode: string;
  minItems: number;
  maxItems: number | null;
  _count: { items: number };
}

type FormState = {
  name: string;
  description: string;
  isActive: boolean;
  isBuilderStep: boolean;
  displayMode: string;
  minItems: number;
  maxItems: number | null;
};

const EMPTY_FORM: FormState = {
  name: "",
  description: "",
  isActive: true,
  isBuilderStep: false,
  displayMode: "grid",
  minItems: 0,
  maxItems: null,
};

export default function CategoriesTab() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/menu/categories");
      const data = await res.json();
      if (data.success) setCategories(data.data);
      else setError(data.message);
    } catch { setError("Failed to load categories"); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(cat: Category) {
    setEditing(cat);
    setForm({
      name: cat.name,
      description: cat.description ?? "",
      isActive: cat.isActive,
      isBuilderStep: cat.isBuilderStep,
      displayMode: cat.displayMode,
      minItems: cat.minItems,
      maxItems: cat.maxItems,
    });
    setModalOpen(true);
  }

  async function save() {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const url = editing ? `/api/admin/menu/categories/${editing.id}` : "/api/admin/menu/categories";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          description: form.description || null,
          maxItems: form.maxItems,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setModalOpen(false);
        await load();
      } else {
        setError(data.message);
      }
    } catch { setError("Save failed"); }
    finally { setSaving(false); }
  }

  async function toggleActive(cat: Category) {
    await fetch(`/api/admin/menu/categories/${cat.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !cat.isActive }),
    });
    await load();
  }

  async function deleteCategory(cat: Category) {
    if (!window.confirm(`Delete "${cat.name}"? This cannot be undone.`)) return;
    setDeleting(cat.id);
    try {
      const res = await fetch(`/api/admin/menu/categories/${cat.id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) await load();
      else setError(data.message);
    } catch { setError("Delete failed"); }
    finally { setDeleting(null); }
  }

  if (loading) return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {[1, 2, 3, 4].map((i) => <div key={i} className="h-24 rounded-2xl bg-glass border border-ash animate-pulse" />)}
    </div>
  );

  return (
    <div>
      {error && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
          {error}
          <button onClick={() => setError(null)} className="ml-3 text-xs underline">dismiss</button>
        </div>
      )}

      <div className="flex items-center justify-between mb-5">
        <p className="text-sm text-smoke">{categories.length} categor{categories.length === 1 ? "y" : "ies"}</p>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 rounded-xl forno-cta text-void text-sm font-semibold">
          <Plus className="w-4 h-4" /> New Category
        </button>
      </div>

      {categories.length === 0 ? (
        <div className="text-center py-16 text-smoke">
          <Layers className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No categories yet</p>
          <p className="text-sm mt-1">Create your first category to start building your menu.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className={`bg-glass border rounded-2xl p-5 flex flex-col gap-3 transition-all
                ${cat.isActive ? "border-ash" : "border-ash opacity-60"}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-cream truncate">{cat.name}</p>
                  <p className="text-[10px] font-mono text-smoke mt-0.5 uppercase tracking-wide">
                    {cat._count.items} item{cat._count.items !== 1 ? "s" : ""} · {cat.displayMode}
                    {cat.isBuilderStep && <span className="ml-2 text-ember">● builder step</span>}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => toggleActive(cat)}
                    title={cat.isActive ? "Deactivate" : "Activate"}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-smoke hover:text-cream hover:bg-ash/40 transition-colors"
                  >
                    {cat.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => openEdit(cat)}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-smoke hover:text-cream hover:bg-ash/40 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteCategory(cat)}
                    disabled={deleting === cat.id}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-smoke hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {cat.description && (
                <p className="text-xs text-smoke/70 line-clamp-2">{cat.description}</p>
              )}

              <div className="flex items-center gap-2 text-[10px] font-mono text-smoke/70">
                {cat.minItems > 0 && <span className="px-2 py-0.5 rounded-full bg-void border border-ash">min {cat.minItems}</span>}
                {cat.maxItems !== null && <span className="px-2 py-0.5 rounded-full bg-void border border-ash">max {cat.maxItems}</span>}
                {cat.maxItems === null && cat.minItems === 0 && <span className="px-2 py-0.5 rounded-full bg-void border border-ash">optional, unlimited</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-void/80 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-glass border border-ash rounded-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-cream mb-6">
              {editing ? "Edit Category" : "New Category"}
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Name *</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember"
                  placeholder="e.g. Bases, Hot Drinks, Burgers"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Description</label>
                <input
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember"
                  placeholder="Short description for customers"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Display Mode</label>
                <select
                  value={form.displayMode}
                  onChange={(e) => setForm((p) => ({ ...p, displayMode: e.target.value }))}
                  className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember"
                >
                  <option value="grid">Grid — card layout</option>
                  <option value="orbit">Orbit — rotating ring (builder)</option>
                  <option value="list">List — compact rows</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Min Selections</label>
                  <input
                    type="number"
                    min={0}
                    value={form.minItems}
                    onChange={(e) => setForm((p) => ({ ...p, minItems: parseInt(e.target.value) || 0 }))}
                    className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Max Selections</label>
                  <input
                    type="number"
                    min={0}
                    value={form.maxItems ?? ""}
                    placeholder="Unlimited"
                    onChange={(e) => setForm((p) => ({ ...p, maxItems: e.target.value === "" ? null : parseInt(e.target.value) }))}
                    className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <span className="relative inline-block">
                    <input
                      type="checkbox"
                      checked={form.isBuilderStep}
                      onChange={(e) => setForm((p) => ({ ...p, isBuilderStep: e.target.checked }))}
                      className="sr-only"
                    />
                    <span className={`block w-10 h-6 rounded-full transition-colors ${form.isBuilderStep ? "bg-ember" : "bg-ash"}`} />
                    <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-void rounded-full shadow transition-transform ${form.isBuilderStep ? "translate-x-4" : ""}`} />
                  </span>
                  <span className="text-sm text-cream">Builder step <span className="text-smoke">(appears in the visual ordering flow)</span></span>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <span className="relative inline-block">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                      className="sr-only"
                    />
                    <span className={`block w-10 h-6 rounded-full transition-colors ${form.isActive ? "bg-status-ready" : "bg-ash"}`} />
                    <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-void rounded-full shadow transition-transform ${form.isActive ? "translate-x-4" : ""}`} />
                  </span>
                  <span className="text-sm text-cream">Active <span className="text-smoke">(visible to customers)</span></span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setModalOpen(false)}
                className="px-5 py-2.5 rounded-xl text-smoke hover:text-cream hover:bg-ash/40 text-sm transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={save}
                disabled={saving || !form.name.trim()}
                className="px-5 py-2.5 rounded-xl forno-cta text-void text-sm font-semibold disabled:opacity-40"
              >
                {saving ? "Saving…" : editing ? "Save Changes" : "Create Category"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
