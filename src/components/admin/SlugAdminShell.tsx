"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  UtensilsCrossed,
  ShoppingBag,
  MessageSquare,
  Settings,
  ChefHat,
  TableIcon,
  Users,
  Receipt,
} from "lucide-react";
import type { ReactNode } from "react";

interface Restaurant {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
}

interface Props {
  restaurant: Restaurant;
  slug: string;
  children: ReactNode;
}

function NavItem({ href, label, icon: Icon }: { href: string; label: string; icon: React.ElementType }) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(href + "/");
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all border-l-[3px] pl-[9px]
        ${isActive
          ? "bg-ember/15 text-ember border-ember"
          : "text-smoke hover:text-cream hover:bg-ash/30 border-transparent"
        }`}
    >
      <Icon className="w-4 h-4 shrink-0" aria-hidden />
      {label}
    </Link>
  );
}

export default function SlugAdminShell({ restaurant, slug, children }: Props) {
  const base = `/${slug}/admin`;

  const NAV = [
    { href: `${base}/overview`, label: "Overview",   icon: LayoutDashboard },
    { href: `${base}/menu`,     label: "Menu",        icon: UtensilsCrossed },
    { href: `${base}/orders`,   label: "Orders",      icon: ShoppingBag },
    { href: `${base}/tables`,   label: "Tables",      icon: TableIcon },
    { href: `${base}/staff`,    label: "Staff",       icon: Users },
    { href: `${base}/billing`,  label: "Billing",     icon: Receipt },
    { href: `${base}/feedback`, label: "Feedback",    icon: MessageSquare },
    { href: `${base}/settings`, label: "Settings",    icon: Settings },
  ];

  return (
    <div className="flex min-h-screen bg-void text-cream">
      {/* Sidebar */}
      <aside className="w-[220px] shrink-0 h-screen sticky top-0 bg-glass border-r border-ash flex flex-col">
        {/* Brand */}
        <div className="px-5 py-5 border-b border-ash">
          {restaurant.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={restaurant.logoUrl} alt={restaurant.name} className="h-8 w-auto mb-1" />
          ) : (
            <p className="text-xs font-bold text-cream truncate">{restaurant.name}</p>
          )}
          <p className="text-[9px] font-mono uppercase tracking-[0.3em] text-smoke mt-0.5">Admin Console</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 flex flex-col gap-0.5 overflow-y-auto">
          {NAV.map((item) => (
            <NavItem key={item.href} {...item} />
          ))}
        </nav>

        {/* Kitchen shortcut */}
        <div className="px-3 pb-4 border-t border-ash pt-4">
          <Link
            href={`/${slug}/kitchen`}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-smoke hover:text-cream hover:bg-ash/30 transition-all border-l-[3px] border-transparent pl-[9px]"
          >
            <ChefHat className="w-4 h-4" aria-hidden />
            Kitchen View
          </Link>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto min-h-screen">{children}</main>
    </div>
  );
}
