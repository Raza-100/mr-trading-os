"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const INPUT =
  "w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-3 text-base text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none";

/** Owner-only email sign-in. There is deliberately no signup or role picker. */
export function AuthForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    const supabase = createClient();
    if (!supabase) {
      setErrorMsg("Supabase environment variables are not configured.");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role, is_active")
        .eq("id", data.user.id)
        .maybeSingle<{ role: string; is_active: boolean }>();

      if (!profile?.is_active || profile.role !== "owner") {
        await supabase.auth.signOut();
        setErrorMsg("This account is not an active owner account.");
        return;
      }

      router.push("/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-amber-500/20 bg-zinc-950/90 p-7 text-zinc-100 shadow-2xl">
      <h1 className="mb-5 flex items-center gap-3 text-xl font-semibold text-white">
        <ShieldCheck className="h-6 w-6 text-amber-400" />
        Owner Sign In
      </h1>

      {errorMsg && (
        <div role="alert" className="mb-4 rounded-xl border border-red-500/40 bg-red-950/50 px-4 py-3 text-sm text-red-200">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-sm text-zinc-300">
          Email
          <input type="email" required autoComplete="username" value={email}
            onChange={(e) => setEmail(e.target.value)} className={`mt-1 ${INPUT}`} />
        </label>
        <label className="block text-sm text-zinc-300">
          Password
          <input type="password" required autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} className={`mt-1 ${INPUT}`} />
        </label>
        <button type="submit" disabled={loading}
          className="w-full rounded-xl bg-emerald-700 px-4 py-3 text-base font-semibold text-white hover:bg-emerald-600 disabled:opacity-60">
          {loading ? "Please wait..." : "Sign In"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-zinc-400">
        <Link href="/login" className="text-amber-400 hover:underline">
          Customer or worker? Use phone login
        </Link>
      </p>
    </div>
  );
}
