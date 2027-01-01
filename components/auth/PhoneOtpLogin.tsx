"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Phone,
  KeyRound,
  ShoppingBag,
  Wrench,
  ArrowRight,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseEnvConfig } from "@/lib/supabase/config";
import { getCaptchaConfig } from "@/lib/captcha";
import { authorizeOtpAction } from "@/app/login/actions";
import { CaptchaWidget } from "./CaptchaWidget";

type PortalTab = "customer" | "worker";

const RESEND_SECONDS = 60;
const PHONE_OFF_MESSAGE =
  "Phone login is not switched on yet. Please ask the shop owner.";

/** Keeps the 10-digit mobile number from typed or pasted text (+91, 0 prefix, spaces). */
function toLocalDigits(value: string): string {
  let d = value.replace(/\D/g, "");
  if (value.trim().startsWith("+91") || (d.length === 12 && d.startsWith("91"))) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d.slice(0, 10);
}

function friendlyError(message: string): string {
  if (/unsupported phone provider|phone.*(disabled|not enabled)/i.test(message)) return PHONE_OFF_MESSAGE;
  if (/expired|invalid.*(otp|token)/i.test(message)) return "Wrong or old code. Check the SMS or tap Resend.";
  if (/rate limit|only request this after|too many/i.test(message)) return "Please wait a minute, then try again.";
  if (/not authorized|captcha/i.test(message)) return "Security check failed. Please try again.";
  return message;
}

export function PhoneOtpLogin() {
  const router = useRouter();
  const [portal, setPortal] = useState<PortalTab>("customer");
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [phoneEnabled, setPhoneEnabled] = useState(true);
  const [cooldown, setCooldown] = useState(0);
  const fullPhone = `+91${phone}`;
  const captcha = getCaptchaConfig();
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaRound, setCaptchaRound] = useState(0);

  // Free, public endpoint of your own project that reports which providers are on.
  useEffect(() => {
    const env = getSupabaseEnvConfig();
    if (!env) return;
    let cancelled = false;
    fetch(`${env.url}/auth/v1/settings`, { headers: { apikey: env.anonKey } })
      .then((res) => (res.ok ? res.json() : null))
      .then((settings: { external?: { phone?: boolean } } | null) => {
        if (!cancelled && settings?.external?.phone === false) setPhoneEnabled(false);
      })
      .catch(() => {
        // Unknown state: leave the form usable; sending will report any error.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  function switchPortal(nextPortal: PortalTab) {
    setPortal(nextPortal);
    setOtpSent(false);
    setOtp("");
    setErrorMsg(null);
    setStatusMsg(null);
  }

  async function handleSendOtp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (!/^[6-9]\d{9}$/.test(phone)) {
      setErrorMsg("Enter your 10-digit mobile number.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setErrorMsg("Supabase environment variables are not configured.");
      return;
    }

    setLoading(true);
    try {
      const allowed = await authorizeOtpAction(fullPhone, captchaToken);
      // Tokens are single-use: always fetch a new one for the next attempt.
      setCaptchaToken("");
      setCaptchaRound((n) => n + 1);
      if (!allowed.ok) {
        setErrorMsg(allowed.message);
        return;
      }

      const { error } = await supabase.auth.signInWithOtp({
        phone: fullPhone,
        options: {
          data: {
            full_name: fullName.trim() || (portal === "customer" ? "Customer" : "Worker"),
            role: portal,
          },
        },
      });

      if (error) {
        setErrorMsg(friendlyError(error.message));
        return;
      }

      setOtp("");
      setOtpSent(true);
      setCooldown(RESEND_SECONDS);
      setStatusMsg(`Code sent to ${fullPhone}.`);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (otp.length !== 6) {
      setErrorMsg("Enter the 6-digit code from the SMS.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setErrorMsg("Supabase environment variables are not configured.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        phone: fullPhone,
        token: otp,
        type: "sms",
      });

      if (error) {
        setErrorMsg(friendlyError(error.message));
        return;
      }

      // Profile, customer and request rows are written by database functions.
      if (portal === "customer") {
        const { error: linkError } = await supabase.rpc("link_my_customer", {
          p_full_name: fullName.trim() || null,
        });
        if (linkError) {
          setErrorMsg(linkError.message);
          return;
        }
        router.push("/");
      } else {
        const { data: status, error: requestError } = await supabase.rpc(
          "request_worker_access",
          { p_full_name: fullName.trim() || null }
        );
        if (requestError) {
          setErrorMsg(requestError.message);
          return;
        }
        router.push(status === "approved" ? "/" : "/pending-approval");
      }
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-amber-500/20 bg-zinc-950/95 p-7 text-zinc-100 shadow-2xl">
      <div className="mb-5">
        <p className="text-xs font-semibold tracking-wider text-amber-400/90 uppercase">
          MR Trading Co. — Phone + OTP Login
        </p>
        <h1 className="mt-1 text-xl font-semibold text-white">
          {portal === "customer" ? "Customer Direct Access" : "Worker Access Request"}
        </h1>
        <p className="mt-1 text-xs text-zinc-400">
          {portal === "customer"
            ? "Verify your phone number with OTP to enter your catalog and bills immediately."
            : "Verify your phone number with OTP. The owner must approve your request before store access opens."}
        </p>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl border border-zinc-800 bg-zinc-900/80 p-1">
        <button
          type="button"
          onClick={() => switchPortal("customer")}
          className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
            portal === "customer"
              ? "bg-emerald-700 text-white"
              : "text-zinc-300 hover:text-white"
          }`}
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          <span>Customer</span>
        </button>

        <button
          type="button"
          onClick={() => switchPortal("worker")}
          className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
            portal === "worker"
              ? "bg-amber-500 text-zinc-950"
              : "text-zinc-300 hover:text-white"
          }`}
        >
          <Wrench className="h-3.5 w-3.5" />
          <span>Worker</span>
        </button>
      </div>

      <div
        className={`mb-4 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
          portal === "customer"
            ? "border-emerald-500/30 bg-emerald-950/40 text-emerald-200"
            : "border-amber-500/30 bg-amber-950/35 text-amber-200"
        }`}
      >
        {portal === "customer" ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        ) : (
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        )}
        <span>
          {portal === "customer"
            ? "Instant entry after OTP verification: links your customer account and shows your bills."
            : "Two-step entry: OTP verifies your phone, then the owner approves you in the Owner Dashboard."}
        </span>
      </div>

      {!phoneEnabled && (
        <div role="alert" className="mb-4 rounded-xl border border-amber-500/50 bg-amber-950/50 px-4 py-3 text-sm text-amber-100">
          {PHONE_OFF_MESSAGE}
        </div>
      )}

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-red-500/40 bg-red-950/50 px-4 py-3 text-xs text-red-200">
          {errorMsg}
        </div>
      )}

      {statusMsg && (
        <div className="mb-4 rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-4 py-3 text-xs text-emerald-200">
          {statusMsg}
        </div>
      )}

      <form onSubmit={handleSendOtp} className="space-y-3.5">
        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-300">
            Your Name
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={portal === "customer" ? "e.g. Rajesh Nair" : "e.g. Arjun Kumar"}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-300">
            Phone Number (with country code)
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 focus-within:border-emerald-500">
            <Phone className="h-4 w-4 text-zinc-400" />
            <span className="font-mono text-base text-zinc-300">+91</span>
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              aria-label="10-digit mobile number"
              required
              value={phone}
              onChange={(e) => {
                setPhone(toLocalDigits(e.target.value));
                setOtpSent(false);
                setStatusMsg(null);
              }}
              placeholder="98765 43210"
              className="w-full bg-transparent py-3 font-mono text-base tracking-wider text-white placeholder-zinc-500 focus:outline-none"
            />
          </div>
        </div>

        {captcha?.siteKey && (
          <CaptchaWidget
            key={captchaRound}
            provider={captcha.provider}
            siteKey={captcha.siteKey}
            onToken={setCaptchaToken}
          />
        )}

        <button
          type="submit"
          disabled={loading || !phoneEnabled || cooldown > 0 || Boolean(captcha?.siteKey && !captchaToken)}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-800 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-700 disabled:opacity-60"
        >
          <span>{loading
              ? "Please wait..."
              : cooldown > 0
                ? `Resend in ${cooldown}s`
                : otpSent
                  ? "Resend OTP"
                  : "Send OTP"}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </form>

      {otpSent && (
        <form
          onSubmit={handleVerifyOtp}
          className="mt-4 space-y-3.5 border-t border-zinc-800 pt-4"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              Verification OTP Code
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                onPaste={(e) => {
                  e.preventDefault();
                  const text = e.clipboardData.getData("text");
                  const code = text.match(/\b\d{6}\b/)?.[0] ?? text.replace(/\D/g, "").slice(0, 6);
                  setOtp(code);
                }}
                placeholder="123456"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2.5 pr-3.5 pl-10 font-mono text-sm tracking-widest text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-60"
          >
            <span>
              {loading
                ? "Verifying..."
                : portal === "customer"
                  ? "Verify OTP & Enter Store"
                  : "Verify OTP & Request Owner Approval"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      )}

      <div className="mt-6 border-t border-zinc-800/80 pt-4 text-center text-xs text-zinc-400">
        <Link href="/login/owner" className="font-medium text-amber-400 hover:underline">
          Shop owner? Sign in with email
        </Link>
      </div>
    </div>
  );
}
