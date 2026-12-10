"use client";

import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { ShoppingBag, DollarSign, Activity, TrendingUp, Receipt, ChefHat } from "lucide-react";
import Link from "next/link";
import type { OrderStatus, ApiResponse } from "@/types";

interface StatsData {
  totalOrders: number;
  activeOrders: number;
  servedOrders: number;
  totalRevenue: number;
  todayOrders: number;
  todayRevenue: number;
  avgOrderValue: number;
  openBills: number;
  ordersByStatus: Record<string, number>;
  hourlyBreakdown: { hour: number; count: number; revenue: number }[];
  popularItems: { id: string; name: string; count: number }[];
}

interface Props { slug: string }

const STATUS_COLORS: Record<string, string> = {
  PENDING: "hsl(260 70% 65%)",
  CONFIRMED: "hsl(200 85% 55%)",
  PREPARING: "hsl(38 95% 55%)",
  READY: "hsl(142 70% 45%)",
  SERVED: "hsl(240 5% 40%)",
  CANCELLED: "hsl(0 72% 51%)",
};

function StatCard({ label, value, prefix = "", icon: Icon, live = false, href }: {
  label: string; value: number | string; prefix?: string;
  icon: React.ElementType; live?: boolean; href?: string;
}) {
  const content = (
    <div className="bg-glass border border-ash rounded-2xl p-5 hover:border-ember/40 transition-all">
      <div className="flex items-center justify-between mb-4">
        <p className="text-[10px] font-mono uppercase tracking-widest text-smoke">{label}</p>
        <div className="w-8 h-8 rounded-lg bg-ember/10 flex items-center justify-center text-ember">
          <Icon className="w-4 h-4" aria-hidden />
        </div>
      </div>
      <p className="text-3xl font-bold text-cream font-mono">{prefix}{typeof value === "number" ? value.toLocaleString() : value}</p>
      {live && (
        <p className="text-xs text-smoke mt-2 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-status-ready animate-pulse inline-block" /> live
        </p>
      )}
    </div>
  );
  return href ? <Link href={href}>{content}</Link> : content;
}

export default function OverviewDashboard({ slug }: Props) {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((r) => r.json())
      .then((res: ApiResponse<StatsData>) => {
        if (res.success) setStats(res.data);
        else setError((res as { message?: string }).message ?? "Failed to load");
      })
      .catch(() => setError("Network error"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="p-6 md:p-8">
      <div className="mb-8"><h1 className="text-3xl font-bold">Overview</h1></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1,2,3,4].map(i => <div key={i} className="h-28 rounded-2xl bg-glass border border-ash animate-pulse" />)}
      </div>
    </div>
  );

  if (error) return (
    <div className="p-6 md:p-8">
      <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3">{error}</p>
    </div>
  );

  const donutData = Object.entries(stats?.ordersByStatus ?? {})
    .filter(([,v]) => v > 0)
    .map(([status, value]) => ({ name: status, value }));

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <p className="text-[10px] font-mono uppercase tracking-[0.35em] text-cheese mb-2">Dashboard</p>
        <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
        <p className="text-sm text-smoke mt-1">Live snapshot of today&apos;s operations.</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Today's Orders" value={stats?.todayOrders ?? 0} icon={ShoppingBag} />
        <StatCard label="Today's Revenue" value={stats?.todayRevenue ?? 0} prefix="Rs " icon={DollarSign} />
        <StatCard label="Avg Order Value" value={stats?.avgOrderValue ?? 0} prefix="Rs " icon={TrendingUp} />
        <StatCard label="Active Orders" value={stats?.activeOrders ?? 0} icon={Activity} live
          href={`/${slug}/kitchen`} />
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <StatCard label="Open Bills" value={stats?.openBills ?? 0} icon={Receipt} href={`/${slug}/admin/billing`} />
        <StatCard label="Served Today" value={stats?.servedOrders ?? 0} icon={ChefHat} />
      </div>

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-5 mb-6">
        <div className="bg-glass border border-ash rounded-2xl p-5">
          <p className="text-[10px] font-mono uppercase tracking-widest text-smoke mb-4">Orders by Hour</p>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={stats?.hourlyBreakdown ?? []} margin={{ left: -20, right: 8 }}>
              <XAxis dataKey="hour" tick={{ fontSize: 10, fill: "hsl(240 5% 40%)" }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "hsl(240 5% 40%)" }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ background: "hsl(240 8% 7%)", border: "1px solid hsl(240 5% 25%)", borderRadius: 12, fontSize: 11, fontFamily: "monospace" }} />
              <Bar dataKey="count" name="orders" fill="hsl(24 95% 53%)" radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-glass border border-ash rounded-2xl p-5">
          <p className="text-[10px] font-mono uppercase tracking-widest text-smoke mb-4">Status Breakdown</p>
          {donutData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={120}>
                <PieChart>
                  <Pie data={donutData} innerRadius={35} outerRadius={55} paddingAngle={3} dataKey="value">
                    {donutData.map((entry) => (
                      <Cell key={entry.name} fill={STATUS_COLORS[entry.name as OrderStatus] ?? "#888"} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: "hsl(240 8% 7%)", border: "1px solid hsl(240 5% 25%)", borderRadius: 12, fontSize: 11, fontFamily: "monospace" }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2">
                {donutData.map((d) => (
                  <span key={d.name} className="flex items-center gap-1 text-[10px] font-mono text-smoke">
                    <span className="w-2 h-2 rounded-full" style={{ background: STATUS_COLORS[d.name] }} />
                    {d.name} {d.value}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-smoke mt-6">No orders yet.</p>
          )}
        </div>
      </div>

      {/* Popular items */}
      {(stats?.popularItems?.length ?? 0) > 0 && (
        <div className="bg-glass border border-ash rounded-2xl p-5">
          <p className="text-[10px] font-mono uppercase tracking-widest text-smoke mb-4">Popular Today</p>
          <div className="space-y-2">
            {stats!.popularItems.map((item, i) => (
              <div key={item.id} className="flex items-center gap-3">
                <span className="text-[10px] font-mono text-smoke w-4">{i + 1}.</span>
                <span className="flex-1 text-sm text-cream">{item.name}</span>
                <span className="text-xs font-mono text-smoke">{item.count}×</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
