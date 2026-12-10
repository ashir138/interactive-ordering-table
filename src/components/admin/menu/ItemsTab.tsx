"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, ToggleLeft, ToggleRight, Package } from "lucide-react";

interface Category { id: string; name: string; }
interface ModifierGroupRef { id: string; name: string; }
interface ModifierGroupLink { modifierGroup: ModifierGroupRef; }

interface Item {
  id: string;
  name: string;
  description: string | null;
  basePrice: number;
  imageUrl: string | null;
  calories: number | null;
  sortOrder: number;
  isAvailable: boolean;
  category: Category;
  modifierGroups: ModifierGroupLink[];
}

type FormState = {
  categoryId: string;
  name: string;
  description: string;
  basePrice: string;
  imageUrl: string;
  calories: string;
  protein: string;
  fats: string;
  carbs: string;
  isAvailable: boolean;
  modifierGroupIds: string[];
};

const EMPTY_FORM: FormState = {
  categoryId: "",
  name: "",
  description: "",
  basePrice: "",
  imageUrl: "",
  calories: "",
  protein: "",
  fats: "",
  carbs: "",
  isAvailable: true,
  modifierGroupIds: [],
};

export default function ItemsTab() {
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [modifierGroups, setModifierGroups] = useState<ModifierGroupRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCat, setFilterCat] = useState<string>("all");
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const [iRes, cRes, mgRes] = await Promise.all([
        fetch("/api/admin/menu/items"),
        fetch("/api/admin/menu/categories"),
        fetch("/api/admin/menu/modifier-groups"),
      ]);
      const [iData, cData, mgData] = await Promise.all([iRes.json(), cRes.json(), mgRes.json()]);
      if (iData.success) setItems(iData.data);
      if (cData.success) setCategories(cData.data);
      if (mgData.success) setModifierGroups(mgData.data);
    } catch { setError("Failed to load data"); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, categoryId: categories[0]?.id ?? "" });
    setModalOpen(true);
  }

  function openEdit(item: Item) {
    setEditing(item);
    setForm({
      categoryId: item.category.id,
      name: item.name,
      description: item.description ?? "",
      basePrice: String(item.basePrice),
      imageUrl: item.imageUrl ?? "",
      calories: item.calories != null ? String(item.calories) : "",
      protein: "",
      fats: "",
      carbs: "",
      isAvailable: item.isAvailable,
      modifierGroupIds: item.modifierGroups.map((l) => l.modifierGroup.id),
    });
    setModalOpen(true);
  }

  async function save() {
    if (!form.name.trim() || !form.basePrice) return;
    setSaving(true);
    try {
      const url = editing ? `/api/admin/menu/items/${editing.id}` : "/api/admin/menu/items";
      const method = editing ? "PATCH" : "POST";
      const payload = {
        categoryId: form.categoryId,
        name: form.name,
        description: form.description || null,
        basePrice: parseFloat(form.basePrice),
        imageUrl: form.imageUrl || null,
        calories: form.calories ? parseInt(form.calories) : null,
        protein: form.protein ? parseFloat(form.protein) : null,
        fats: form.fats ? parseFloat(form.fats) : null,
        carbs: form.carbs ? parseFloat(form.carbs) : null,
        isAvailable: form.isAvailable,
        modifierGroupIds: editing ? undefined : form.modifierGroupIds,
      };
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        // If editing, sync modifier group links
        if (editing) {
          const existing = editing.modifierGroups.map((l) => l.modifierGroup.id);
          const toAdd = form.modifierGroupIds.filter((id) => !existing.includes(id));
          const toRemove = existing.filter((id) => !form.modifierGroupIds.includes(id));
          await Promise.all([
            ...toAdd.map((mgId) =>
              fetch(`/api/admin/menu/items/${editing.id}/modifier-groups`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ modifierGroupId: mgId }),
              })
            ),
            ...toRemove.map((mgId) =>
              fetch(`/api/admin/menu/items/${editing.id}/modifier-groups`, {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ modifierGroupId: mgId }),
              })
            ),
          ]);
        }
        setModalOpen(false);
        await load();
      } else {
        setError(data.message);
      }
    } catch { setError("Save failed"); }
    finally { setSaving(false); }
  }

  async function toggleAvailable(item: Item) {
    await fetch(`/api/admin/menu/items/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: !item.isAvailable }),
    });
    await load();
  }

  async function deleteItem(item: Item) {
    if (!window.confirm(`Delete "${item.name}"? This cannot be undone.`)) return;
    setDeleting(item.id);
    try {
      const res = await fetch(`/api/admin/menu/items/${item.id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) await load();
      else setError(data.message);
    } catch { setError("Delete failed"); }
    finally { setDeleting(null); }
  }

  function toggleModifierGroup(id: string) {
    setForm((p) => ({
      ...p,
      modifierGroupIds: p.modifierGroupIds.includes(id)
        ? p.modifierGroupIds.filter((x) => x !== id)
        : [...p.modifierGroupIds, id],
    }));
  }

  const displayed = filterCat === "all" ? items : items.filter((i) => i.category.id === filterCat);

  if (loading) return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="h-24 rounded-2xl bg-glass border border-ash animate-pulse" />)}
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

      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <p className="text-sm text-smoke">{displayed.length} item{displayed.length !== 1 ? "s" : ""}</p>
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="bg-void border border-ash rounded-xl px-3 py-1.5 text-sm text-cream outline-none focus:border-ember"
          >
            <option value="all">All categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 rounded-xl forno-cta text-void text-sm font-semibold">
          <Plus className="w-4 h-4" /> New Item
        </button>
      </div>

      {displayed.length === 0 ? (
        <div className="text-center py-16 text-smoke">
          <Package className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No items yet</p>
          <p className="text-sm mt-1">Add your first menu item to get started.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayed.map((item) => (
            <div
              key={item.id}
              className={`bg-glass border rounded-2xl p-5 flex gap-4 transition-all
                ${item.isAvailable ? "border-ash" : "border-ash opacity-55"}`}
            >
              {item.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-14 h-14 rounded-xl object-cover border border-ash shrink-0"
                />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-1">
                  <p className="font-semibold text-cream text-sm truncate">{item.name}</p>
                  <div className="flex items-center gap-1 shrink-0 ml-1">
                    <button onClick={() => toggleAvailable(item)} title={item.isAvailable ? "86 it" : "Restore"} className="text-smoke hover:text-cream transition-colors">
                      {item.isAvailable ? <ToggleRight className="w-4 h-4 text-status-ready" /> : <ToggleLeft className="w-4 h-4" />}
                    </button>
                    <button onClick={() => openEdit(item)} className="text-smoke hover:text-cream transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                    <button onClick={() => deleteItem(item)} disabled={deleting === item.id} className="text-smoke hover:text-red-400 transition-colors disabled:opacity-40"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                <p className="text-[10px] font-mono text-smoke mt-0.5">{item.category.name} · Rs {item.basePrice.toLocaleString()}</p>
                {item.calories != null && <p className="text-[10px] text-smoke/70 mt-0.5">{item.calories} kcal</p>}
                {item.modifierGroups.length > 0 && (
                  <p className="text-[10px] text-smoke/70 mt-1 truncate">
                    {item.modifierGroups.map((l) => l.modifierGroup.name).join(", ")}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-void/80 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-glass border border-ash rounded-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-cream mb-6">{editing ? "Edit Item" : "New Item"}</h2>
            <div className="space-y-4">
              <div>
                <label className="label-sm">Category *</label>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
                  className="input-field"
                >
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label-sm">Name *</label>
                <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input-field" placeholder="e.g. Classic Dough" />
              </div>
              <div>
                <label className="label-sm">Description</label>
                <input value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input-field" placeholder="Short description" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label-sm">Base Price (Rs) *</label>
                  <input type="number" min={0} value={form.basePrice} onChange={(e) => setForm((p) => ({ ...p, basePrice: e.target.value }))} className="input-field" placeholder="0" />
                </div>
                <div>
                  <label className="label-sm">Image URL</label>
                  <input value={form.imageUrl} onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))} className="input-field" placeholder="/assets/..." />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label-sm">Calories (kcal)</label>
                  <input type="number" min={0} value={form.calories} onChange={(e) => setForm((p) => ({ ...p, calories: e.target.value }))} className="input-field" placeholder="optional" />
                </div>
                <div>
                  <label className="label-sm">Protein (g)</label>
                  <input type="number" min={0} value={form.protein} onChange={(e) => setForm((p) => ({ ...p, protein: e.target.value }))} className="input-field" placeholder="optional" />
                </div>
                <div>
                  <label className="label-sm">Fats (g)</label>
                  <input type="number" min={0} value={form.fats} onChange={(e) => setForm((p) => ({ ...p, fats: e.target.value }))} className="input-field" placeholder="optional" />
                </div>
                <div>
                  <label className="label-sm">Carbs (g)</label>
                  <input type="number" min={0} value={form.carbs} onChange={(e) => setForm((p) => ({ ...p, carbs: e.target.value }))} className="input-field" placeholder="optional" />
                </div>
              </div>

              {modifierGroups.length > 0 && (
                <div>
                  <label className="label-sm">Modifier Groups</label>
                  <div className="flex flex-wrap gap-2 mt-1.5">
                    {modifierGroups.map((mg) => {
                      const on = form.modifierGroupIds.includes(mg.id);
                      return (
                        <button
                          key={mg.id}
                          type="button"
                          onClick={() => toggleModifierGroup(mg.id)}
                          className={`px-3 py-1 rounded-full text-xs font-medium border transition-all
                            ${on ? "bg-ember/15 border-ember text-ember" : "border-ash text-smoke hover:border-cream/40"}`}
                        >
                          {mg.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <label className="flex items-center gap-3 cursor-pointer pt-1">
                <span className="relative inline-block">
                  <input type="checkbox" checked={form.isAvailable} onChange={(e) => setForm((p) => ({ ...p, isAvailable: e.target.checked }))} className="sr-only" />
                  <span className={`block w-10 h-6 rounded-full transition-colors ${form.isAvailable ? "bg-status-ready" : "bg-ash"}`} />
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-void rounded-full shadow transition-transform ${form.isAvailable ? "translate-x-4" : ""}`} />
                </span>
                <span className="text-sm text-cream">Available to order</span>
              </label>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setModalOpen(false)} className="px-5 py-2.5 rounded-xl text-smoke hover:text-cream hover:bg-ash/40 text-sm transition-colors">Cancel</button>
              <button onClick={save} disabled={saving || !form.name.trim() || !form.basePrice} className="px-5 py-2.5 rounded-xl forno-cta text-void text-sm font-semibold disabled:opacity-40">
                {saving ? "Saving…" : editing ? "Save Changes" : "Create Item"}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .label-sm { display: block; font-size: 10px; font-family: monospace; text-transform: uppercase; letter-spacing: 0.15em; color: hsl(240 5% 40%); margin-bottom: 6px; }
        .input-field { width: 100%; background: hsl(240 10% 3%); border: 1px solid hsl(240 5% 25%); border-radius: 12px; padding: 10px 16px; color: hsl(38 30% 92%); font-size: 14px; outline: none; }
        .input-field:focus { border-color: hsl(24 95% 53%); }
      `}</style>
    </div>
  );
}
