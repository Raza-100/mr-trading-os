"use client";

import { useEffect, useRef } from "react";
import { CAPTCHA_PROVIDERS, type CaptchaProvider } from "@/lib/captcha";

interface CaptchaApi {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
}

/** Change the React key to get a fresh single-use token. */
export function CaptchaWidget({
  provider,
  siteKey,
  onToken,
}: {
  provider: CaptchaProvider;
  siteKey: string;
  onToken: (token: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const src = CAPTCHA_PROVIDERS[provider].script;
    let id: string | undefined;
    const api = () => (window as unknown as Record<string, CaptchaApi | undefined>)[provider];
    let script = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = src;
      script.async = true;
      document.head.appendChild(script);
    }
    const timer = window.setInterval(() => {
      const captcha = api();
      if (!captcha?.render || !ref.current) return;
      window.clearInterval(timer);
      id = captcha.render(ref.current, {
        sitekey: siteKey,
        callback: onToken,
        "expired-callback": () => onToken(""),
        "error-callback": () => onToken(""),
      });
    }, 200);

    return () => {
      window.clearInterval(timer);
      if (id !== undefined) api()?.remove(id);
    };
  }, [provider, siteKey, onToken]);

  return <div ref={ref} className="min-h-[65px]" />;
}
