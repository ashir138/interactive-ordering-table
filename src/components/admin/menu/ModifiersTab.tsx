"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, ChevronDown, ChevronUp, Settings2 } from "lucide-react";

interface Modifier {
  id: string;
  name: string;
  priceAdjustment: number;
  isAvailable: boolean;
  sortOrder: number;
}

interface ModifierGroup {
  id: string;
  name: string;
  isRequired: boolean;
  minSelections: number;
  maxSelections: number;
  sortOrder: number;
  modifiers: Modifier[];
  _count: { menuItems: number };
}

type GroupForm = { name: string; isRequired: boolean; minSelections: number; maxSelections: number; };
type ModifierForm = { name: string; priceAdjustment: string; };

const EMPTY_GROUP: GroupForm = { name: "", isRequired: false, minSelections: 0, maxSelections: 1 };
const EMPTY_MOD: ModifierForm = { name: "", priceAdjustment: "0" };

export default function ModifiersTab() {
  const [groups, setGroups] = useState<ModifierGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  // Group modal
  const [groupModal, setGroupModal] = useState(false);
  const [editingGroup, setEditingGroup] = useState<ModifierGroup | null>(null);
  const [groupForm, setGroupForm] = useState<GroupForm>(EMPTY_GROUP);
  const [savingGroup, setSavingGroup] = useState(false);

  // Modifier inline add
  const [addingModFor, setAddingModFor] = useState<string | null>(null);
  const [modForm, setModForm] = useState<ModifierForm>(EMPTY_MOD);
  const [savingMod, setSavingMod] = useState(false);

  // Modifier inline edit
  const [editingMod, setEditingMod] = useState<{ id: string; groupId: string } | null>(null);
  const [editModForm, setEditModForm] = useState<ModifierForm>(EMPTY_MOD);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/menu/modifier-groups");
      const data = await res.json();
      if (data.success) setGroups(data.data);
      else setError(data.message);
    } catch { setError("Failed to load modifier groups"); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function toggleExpand(id: string) {
    setExpanded((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  }

  function openCreateGroup() {
    setEditingGroup(null);
    setGroupForm(EMPTY_GROUP);
    setGroupModal(true);
  }

  function openEditGroup(g: ModifierGroup) {
    setEditingGroup(g);
    setGroupForm({ name: g.name, isRequired: g.isRequired, minSelections: g.minSelections, maxSelections: g.maxSelections });
    setGroupModal(true);
  }

  async function saveGroup() {
    if (!groupForm.name.trim()) return;
    setSavingGroup(true);
    try {
      const url = editingGroup ? `/api/admin/menu/modifier-groups/${editingGroup.id}` : "/api/admin/menu/modifier-groups";
      const method = editingGroup ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(groupForm),
      });
      const data = await res.json();
      if (data.success) { setGroupModal(false); await load(); }
      else setError(data.message);
    } catch { setError("Save failed"); }
    finally { setSavingGroup(false); }
  }

  async function deleteGroup(g: ModifierGroup) {
    if (!window.confirm(`Delete "${g.name}"?`)) return;
    const res = await fetch(`/api/admin/menu/modifier-groups/${g.id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) await load();
    else setError(data.message);
  }

  async function addModifier(groupId: string) {
    if (!modForm.name.trim()) return;
    setSavingMod(true);
    try {
      const res = await fetch(`/api/admin/menu/modifier-groups/${groupId}/modifiers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: modForm.name, priceAdjustment: parseFloat(modForm.priceAdjustment) || 0 }),
      });
      const data = await res.json();
      if (data.success) { setAddingModFor(null); setModForm(EMPTY_MOD); await load(); }
      else setError(data.message);
    } catch { setError("Failed to add modifier"); }
    finally { setSavingMod(false); }
  }

  async function saveModifier() {
    if (!editingMod || !editModForm.name.trim()) return;
    setSavingMod(true);
    try {
      const res = await fetch(`/api/admin/menu/modifiers/${editingMod.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editModForm.name, priceAdjustment: parseFloat(editModForm.priceAdjustment) || 0 }),
      });
      const data = await res.json();
      if (data.success) { setEditingMod(null); await load(); }
      else setError(data.message);
    } catch { setError("Failed to save modifier"); }
    finally { setSavingMod(false); }
  }

  async function deleteModifier(id: string) {
    if (!window.confirm("Delete this modifier?")) return;
    await fetch(`/api/admin/menu/modifiers/${id}`, { method: "DELETE" });
    await load();
  }

  async function toggleModifierAvailable(mod: Modifier) {
    await fetch(`/api/admin/menu/modifiers/${mod.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: !mod.isAvailable }),
    });
    await load();
  }

  if (loading) return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => <div key={i} className="h-16 rounded-2xl bg-glass border border-ash animate-pulse" />)}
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
        <p className="text-sm text-smoke">{groups.length} group{groups.length !== 1 ? "s" : ""}</p>
        <button onClick={openCreateGroup} className="flex items-center gap-2 px-4 py-2 rounded-xl forno-cta text-void text-sm font-semibold">
          <Plus className="w-4 h-4" /> New Group
        </button>
      </div>

      {groups.length === 0 ? (
        <div className="text-center py-16 text-smoke">
          <Settings2 className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No modifier groups yet</p>
          <p className="text-sm mt-1">Add groups like Size, Spice Level, or Extras.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map((g) => {
            const isOpen = expanded.has(g.id);
            return (
              <div key={g.id} className="bg-glass border border-ash rounded-2xl overflow-hidden">
                {/* Group header */}
                <div className="flex items-center gap-3 px-5 py-4">
                  <button onClick={() => toggleExpand(g.id)} className="flex-1 flex items-center gap-3 text-left">
                    {isOpen ? <ChevronUp className="w-4 h-4 text-smoke" /> : <ChevronDown className="w-4 h-4 text-smoke" />}
                    <div>
                      <p className="font-semibold text-cream text-sm">{g.name}</p>
                      <p className="text-[10px] font-mono text-smoke mt-0.5">
                        {g.isRequired ? "required" : "optional"} · pick {g.minSelections}–{g.maxSelections === 1 ? "1 (radio)" : `${g.maxSelections}`}
                        {" · "}{g.modifiers.length} option{g.modifiers.length !== 1 ? "s" : ""}
                        {" · "}linked to {g._count.menuItems} item{g._count.menuItems !== 1 ? "s" : ""}
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEditGroup(g)} className="w-7 h-7 rounded-lg flex items-center justify-center text-smoke hover:text-cream hover:bg-ash/40 transition-colors">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => deleteGroup(g)} className="w-7 h-7 rounded-lg flex items-center justify-center text-smoke hover:text-red-400 hover:bg-red-500/10 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Modifiers list */}
                {isOpen && (
                  <div className="border-t border-ash px-5 pb-4">
                    <div className="mt-3 space-y-1">
                      {g.modifiers.map((m) => (
                        <div key={m.id} className="flex items-center gap-3 py-2">
                          {editingMod?.id === m.id ? (
                            <>
                              <input value={editModForm.name} onChange={(e) => setEditModForm((p) => ({ ...p, name: e.target.value }))} className="flex-1 bg-void border border-ash rounded-lg px-3 py-1.5 text-cream text-sm outline-none focus:border-ember" />
                              <input type="number" value={editModForm.priceAdjustment} onChange={(e) => setEditModForm((p) => ({ ...p, priceAdjustment: e.target.value }))} className="w-24 bg-void border border-ash rounded-lg px-3 py-1.5 text-cream text-sm outline-none focus:border-ember" />
                              <button onClick={saveModifier} disabled={savingMod} className="text-xs text-ember hover:text-cheese disabled:opacity-40">Save</button>
                              <button onClick={() => setEditingMod(null)} className="text-xs text-smoke hover:text-cream">Cancel</button>
                            </>
                          ) : (
                            <>
                              <span className={`flex-1 text-sm ${m.isAvailable ? "text-cream" : "text-smoke line-through"}`}>{m.name}</span>
                              <span className={`font-mono text-xs ${m.priceAdjustment > 0 ? "text-cheese" : m.priceAdjustment < 0 ? "text-red-400" : "text-smoke"}`}>
                                {m.priceAdjustment > 0 ? "+" : ""}{m.priceAdjustment === 0 ? "—" : `Rs ${m.priceAdjustment}`}
                              </span>
                              <button
                                onClick={() => toggleModifierAvailable(m)}
                                className={`text-[10px] font-mono px-2 py-0.5 rounded-full border transition-colors ${m.isAvailable ? "border-status-ready text-status-ready" : "border-ash text-smoke"}`}
                              >
                                {m.isAvailable ? "on" : "off"}
                              </button>
                              <button onClick={() => { setEditingMod({ id: m.id, groupId: g.id }); setEditModForm({ name: m.name, priceAdjustment: String(m.priceAdjustment) }); }} className="text-smoke hover:text-cream"><Pencil className="w-3 h-3" /></button>
                              <button onClick={() => deleteModifier(m.id)} className="text-smoke hover:text-red-400"><Trash2 className="w-3 h-3" /></button>
                            </>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Add modifier */}
                    {addingModFor === g.id ? (
                      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-ash">
                        <input value={modForm.name} onChange={(e) => setModForm((p) => ({ ...p, name: e.target.value }))} placeholder="Option name" className="flex-1 bg-void border border-ash rounded-lg px-3 py-1.5 text-cream text-sm outline-none focus:border-ember" />
                        <input type="number" value={modForm.priceAdjustment} onChange={(e) => setModForm((p) => ({ ...p, priceAdjustment: e.target.value }))} placeholder="Price adj." className="w-28 bg-void border border-ash rounded-lg px-3 py-1.5 text-cream text-sm outline-none focus:border-ember" />
                        <button onClick={() => addModifier(g.id)} disabled={savingMod || !modForm.name.trim()} className="px-3 py-1.5 rounded-lg forno-cta text-void text-xs font-semibold disabled:opacity-40">Add</button>
                        <button onClick={() => { setAddingModFor(null); setModForm(EMPTY_MOD); }} className="text-smoke hover:text-cream text-xs">Cancel</button>
                      </div>
                    ) : (
                      <button onClick={() => setAddingModFor(g.id)} className="mt-3 flex items-center gap-1.5 text-sm text-smoke hover:text-cream transition-colors">
                        <Plus className="w-3.5 h-3.5" /> Add option
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Group Modal */}
      {groupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-void/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-glass border border-ash rounded-2xl p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-cream mb-6">{editingGroup ? "Edit Modifier Group" : "New Modifier Group"}</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Name *</label>
                <input value={groupForm.name} onChange={(e) => setGroupForm((p) => ({ ...p, name: e.target.value }))} className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember" placeholder="e.g. Size, Spice Level" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Min Selections</label>
                  <input type="number" min={0} value={groupForm.minSelections} onChange={(e) => setGroupForm((p) => ({ ...p, minSelections: parseInt(e.target.value) || 0 }))} className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember" />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-smoke mb-1.5">Max Selections</label>
                  <input type="number" min={1} value={groupForm.maxSelections} onChange={(e) => setGroupForm((p) => ({ ...p, maxSelections: parseInt(e.target.value) || 1 }))} className="w-full bg-void border border-ash rounded-xl px-4 py-2.5 text-cream text-sm outline-none focus:border-ember" />
                </div>
              </div>
              <label className="flex items-center gap-3 cursor-pointer">
                <span className="relative inline-block">
                  <input type="checkbox" checked={groupForm.isRequired} onChange={(e) => setGroupForm((p) => ({ ...p, isRequired: e.target.checked }))} className="sr-only" />
                  <span className={`block w-10 h-6 rounded-full transition-colors ${groupForm.isRequired ? "bg-ember" : "bg-ash"}`} />
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-void rounded-full shadow transition-transform ${groupForm.isRequired ? "translate-x-4" : ""}`} />
                </span>
                <span className="text-sm text-cream">Required <span className="text-smoke">(customer must select)</span></span>
              </label>
              <p className="text-xs text-smoke/70">
                {groupForm.maxSelections === 1 ? "Radio buttons — customer picks exactly one." : `Checkboxes — customer can pick up to ${groupForm.maxSelections}.`}
              </p>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setGroupModal(false)} className="px-5 py-2.5 rounded-xl text-smoke hover:text-cream hover:bg-ash/40 text-sm transition-colors">Cancel</button>
              <button onClick={saveGroup} disabled={savingGroup || !groupForm.name.trim()} className="px-5 py-2.5 rounded-xl forno-cta text-void text-sm font-semibold disabled:opacity-40">
                {savingGroup ? "Saving…" : editingGroup ? "Save Changes" : "Create Group"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
