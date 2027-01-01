export type CaptchaProvider = "turnstile" | "hcaptcha";

export const CAPTCHA_PROVIDERS: Record<CaptchaProvider, { script: string; verify: string }> = {
  turnstile: {
    script: "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit",
    verify: "https://challenges.cloudflare.com/turnstile/v0/siteverify",
  },
  hcaptcha: {
    script: "https://js.hcaptcha.com/1/api.js?render=explicit",
    verify: "https://api.hcaptcha.com/siteverify",
  },
};

/** Public settings. Returns null for an unknown provider name. */
export function getCaptchaConfig(): { provider: CaptchaProvider; siteKey: string } | null {
  const provider = process.env.NEXT_PUBLIC_CAPTCHA_PROVIDER?.trim() || "turnstile";
  if (provider !== "turnstile" && provider !== "hcaptcha") return null;
  return { provider, siteKey: process.env.NEXT_PUBLIC_CAPTCHA_SITE_KEY?.trim() ?? "" };
}
