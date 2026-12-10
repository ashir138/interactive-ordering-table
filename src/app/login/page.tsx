"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Mail } from "lucide-react";
import type { ApiResponse } from "@/types";

interface LoginData {
  user: { id: string; name: string; email: string; role: string };
  restaurant: { id: string; name: string; slug: string };
  redirectTo: string;
}

function LoginForm() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const from = searchParams.get("from");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data: ApiResponse<LoginData> = await res.json();

      if (data.success) {
        // Honour the original destination if it belongs to the right restaurant
        const destination = from ?? data.data.redirectTo;
        router.push(destination);
      } else {
        setError((data as { message?: string }).message ?? "Invalid email or password.");
      }
    } catch {
      setError("Network error — please retry.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-void text-cream flex flex-col items-center justify-center px-4">
      <div className="mb-10 text-center">
        <p className="text-[10px] font-mono uppercase tracking-[0.35em] text-smoke mb-3">
          Restaurant Platform — Staff Access
        </p>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-cream">
          Welcome back
        </h1>
      </div>

      <div className="w-full max-w-sm bg-glass border border-ash rounded-2xl p-8 shadow-2xl">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="email"
              className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-smoke mb-2"
            >
              <Mail className="w-3 h-3" aria-hidden />
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(null); }}
              placeholder="you@restaurant.com"
              autoComplete="email"
              required
              className={`w-full bg-void border rounded-xl px-4 py-3 text-cream text-sm placeholder:text-smoke/50 outline-none transition-all focus:border-ember focus:ring-2 focus:ring-ember/20 ${error ? "border-red-500" : "border-ash"}`}
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-smoke mb-2"
            >
              <Lock className="w-3 h-3" aria-hidden />
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(null); }}
              placeholder="Your password"
              autoComplete="current-password"
              required
              className={`w-full bg-void border rounded-xl px-4 py-3 text-cream text-sm placeholder:text-smoke/50 outline-none transition-all focus:border-ember focus:ring-2 focus:ring-ember/20 ${error ? "border-red-500" : "border-ash"}`}
            />
          </div>

          {error && (
            <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !email.trim() || !password}
            className="w-full py-3 rounded-xl forno-cta text-void font-bold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {loading ? "Signing in…" : "Sign In →"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-smoke">
          New restaurant?{" "}
          <a href="/register" className="text-ember underline underline-offset-2 hover:opacity-80">
            Create an account
          </a>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
