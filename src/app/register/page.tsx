"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, User, Mail, Store } from "lucide-react";
import type { ApiResponse } from "@/types";

interface RegisterData {
  user: { id: string; name: string; email: string; role: string };
  restaurant: { id: string; name: string; slug: string };
  redirectTo: string;
}

export default function RegisterPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    restaurantName: "",
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  function set(field: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors([]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors([]);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data: ApiResponse<RegisterData> = await res.json();

      if (data.success) {
        router.push(data.data.redirectTo);
      } else {
        setErrors((data as { errors?: string[]; message?: string }).errors?.length
          ? (data as { errors: string[] }).errors
          : [(data as { message?: string }).message ?? "Registration failed"]);
      }
    } catch {
      setErrors(["Network error — please retry."]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-void text-cream flex flex-col items-center justify-center px-4 py-12">
      <div className="mb-10 text-center">
        <p className="text-[10px] font-mono uppercase tracking-[0.35em] text-smoke mb-3">
          Restaurant Platform
        </p>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-cream">
          Get started
        </h1>
        <p className="mt-2 text-sm text-cream/50">
          Create your restaurant account in seconds
        </p>
      </div>

      <div className="w-full max-w-sm bg-glass border border-ash rounded-2xl p-8 shadow-2xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field
            id="restaurantName"
            label="Restaurant Name"
            icon={<Store className="w-3 h-3" />}
            type="text"
            value={form.restaurantName}
            onChange={(v) => set("restaurantName", v)}
            placeholder="Forno Pizza"
            autoComplete="organization"
          />
          <Field
            id="name"
            label="Your Name"
            icon={<User className="w-3 h-3" />}
            type="text"
            value={form.name}
            onChange={(v) => set("name", v)}
            placeholder="Hassan Raza"
            autoComplete="name"
          />
          <Field
            id="email"
            label="Email"
            icon={<Mail className="w-3 h-3" />}
            type="email"
            value={form.email}
            onChange={(v) => set("email", v)}
            placeholder="you@restaurant.com"
            autoComplete="email"
          />
          <Field
            id="password"
            label="Password"
            icon={<Lock className="w-3 h-3" />}
            type="password"
            value={form.password}
            onChange={(v) => set("password", v)}
            placeholder="Min. 8 characters"
            autoComplete="new-password"
          />

          {errors.length > 0 && (
            <ul className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2 space-y-1">
              {errors.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl forno-cta text-void font-bold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed mt-2"
          >
            {loading ? "Creating account…" : "Create Account →"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-smoke">
          Already have an account?{" "}
          <a href="/login" className="text-ember underline underline-offset-2 hover:opacity-80">
            Sign in
          </a>
        </p>
      </div>
    </div>
  );
}

function Field({
  id,
  label,
  icon,
  type,
  value,
  onChange,
  placeholder,
  autoComplete,
}: {
  id: string;
  label: string;
  icon: React.ReactNode;
  type: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  autoComplete?: string;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-smoke mb-2"
      >
        {icon}
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required
        className="w-full bg-void border border-ash rounded-xl px-4 py-3 text-cream text-sm placeholder:text-smoke/50 outline-none transition-all focus:border-ember focus:ring-2 focus:ring-ember/20"
      />
    </div>
  );
}
