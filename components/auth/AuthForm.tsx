"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, Mail, Lock, User, Phone, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface AuthFormProps {
  mode: "login" | "signup";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [isOwnerAccount, setIsOwnerAccount] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isSignup = mode === "signup";

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setMessage(null);

    const supabase = createClient();
    if (!supabase) {
      setErrorMsg("Supabase environment variables are not configured in .env.local.");
      return;
    }

    setLoading(true);
    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: {
              full_name: fullName.trim(),
              phone: phone.trim() || null,
              role: isOwnerAccount ? "owner" : "customer",
            },
          },
        });

        if (error) {
          setErrorMsg(error.message);
          return;
        }

        if (data.session) {
          router.push("/");
          router.refresh();
        } else {
          setMessage("Account created. Check your email if confirmation is enabled, or sign in.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          setErrorMsg(error.message);
          return;
        }

        router.push("/");
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-amber-500/20 bg-zinc-950/90 p-7 text-zinc-100 shadow-2xl">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-400/30 bg-emerald-950 text-amber-400">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-semibold tracking-wider text-amber-400/90 uppercase">
            MR Trading Co. — Retail OS
          </p>
          <h1 className="text-xl font-semibold text-white">
            {isSignup ? "Create Store Account" : "Sign In to Retail OS"}
          </h1>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-red-500/40 bg-red-950/50 px-4 py-3 text-sm text-red-200">
          {errorMsg}
        </div>
      )}

      {message && (
        <div className="mb-4 rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-4 py-3 text-sm text-emerald-200">
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {isSignup && (
          <>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-zinc-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Mohammed Ahamed Raza"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 py-2.5 pr-3 pl-10 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Phone (Optional)
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-zinc-400" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 py-2.5 pr-3 pl-10 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          </>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-300">
            Email Address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-zinc-400" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@mrtrading.co"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 py-2.5 pr-3 pl-10 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-300">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-zinc-400" />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 py-2.5 pr-3 pl-10 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {isSignup && (
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-3 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={isOwnerAccount}
              onChange={(e) => setIsOwnerAccount(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-emerald-600 focus:ring-emerald-500"
            />
            <span>
              Register this first account as <strong className="text-amber-400">Store Owner</strong>{" "}
              (leave unchecked for standard customer access).
            </span>
          </label>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span>{loading ? "Please wait..." : isSignup ? "Create Account" : "Sign In"}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <div className="mt-6 border-t border-zinc-800/80 pt-4 text-center text-xs text-zinc-400">
        {isSignup ? (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-amber-400 hover:underline">
              Sign in
            </Link>
          </>
        ) : (
          <>
            New to MR Trading Co.?{" "}
            <Link href="/signup" className="font-medium text-amber-400 hover:underline">
              Create an account
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
