"use server";

import { CAPTCHA_PROVIDERS, getCaptchaConfig } from "@/lib/captcha";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; message: string };

const UNAVAILABLE: Result = { ok: false, message: "Phone login is unavailable. Please ask the shop owner." };
const FAILED: Result = { ok: false, message: "Security check failed. Please try again." };

/** Verifies the CAPTCHA, then records a one-use grant that the Send SMS hook requires. */
export async function authorizeOtpAction(phone: string, token: string): Promise<Result> {
  if (typeof phone !== "string" || !/^\+91[6-9]\d{9}$/.test(phone) || typeof token !== "string") {
    return { ok: false, message: "Enter your 10-digit mobile number." };
  }

  const captcha = getCaptchaConfig();
  const secret = process.env.CAPTCHA_SECRET_KEY?.trim();
  const grantSecret = process.env.OTP_GRANT_SECRET?.trim();

  // Production fails closed. Development may run with everything unset.
  if (!captcha || Boolean(captcha.siteKey) !== Boolean(secret)) return UNAVAILABLE;
  if (process.env.NODE_ENV === "production" && (!secret || !grantSecret)) return UNAVAILABLE;

  if (secret) {
    if (!token || token.length > 4096) return FAILED;
    try {
      const res = await fetch(CAPTCHA_PROVIDERS[captcha.provider].verify, {
        method: "POST",
        body: new URLSearchParams({ secret, response: token }),
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      const body = (await res.json()) as { success?: boolean };
      if (!res.ok || body.success !== true) return FAILED;
    } catch {
      return FAILED;
    }
  }

  if (grantSecret) {
    const supabase = await createClient();
    if (!supabase) return UNAVAILABLE;
    const { error } = await supabase.rpc("create_otp_grant", { p_phone: phone, p_secret: grantSecret });
    if (error) {
      return /too many/i.test(error.message) ? { ok: false, message: error.message } : UNAVAILABLE;
    }
  }

  return { ok: true };
}
