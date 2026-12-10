import Link from "next/link";

export const metadata = {
  title: "Restaurant Platform — Interactive Ordering & Management",
};

export default function HomePage() {
  return (
    <main className="min-h-screen bg-void text-cream flex flex-col items-center justify-center px-4">
      {/* Brand */}
      <div className="mb-12 text-center">
        <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-smoke mb-4">
          Restaurant Platform
        </p>
        <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-cream leading-tight">
          Your restaurant,{" "}
          <span className="text-gradient-forno italic font-display">your brand.</span>
        </h1>
        <p className="mt-5 text-base text-smoke max-w-md mx-auto leading-relaxed">
          Interactive ordering, real-time kitchen management, and billing —
          all under your brand.
        </p>
      </div>

      {/* CTAs */}
      <div className="flex flex-col sm:flex-row gap-4 w-full max-w-xs">
        <Link
          href="/register"
          className="flex-1 py-3.5 rounded-xl forno-cta text-void font-bold text-sm text-center transition-all"
        >
          Register Your Restaurant
        </Link>
        <Link
          href="/login"
          className="flex-1 py-3.5 rounded-xl bg-glass border border-ash text-cream font-semibold text-sm text-center hover:border-cream/30 transition-all"
        >
          Staff Sign In
        </Link>
      </div>

      {/* Features grid */}
      <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-2xl">
        {[
          {
            icon: "🍕",
            title: "Visual Ordering",
            desc: "Customers build orders from an interactive menu at the table.",
          },
          {
            icon: "🧑‍🍳",
            title: "Kitchen Board",
            desc: "Real-time Kanban — orders appear the moment they're placed.",
          },
          {
            icon: "🧾",
            title: "Billing & Payments",
            desc: "Create bills, record payments, and track revenue in one place.",
          },
        ].map((f) => (
          <div
            key={f.title}
            className="bg-glass border border-ash rounded-2xl p-5 text-center"
          >
            <p className="text-3xl mb-3">{f.icon}</p>
            <p className="font-semibold text-cream text-sm mb-1">{f.title}</p>
            <p className="text-xs text-smoke leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
