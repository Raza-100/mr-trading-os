// Supabase "Send SMS" Auth Hook for +91 numbers via an MSG91 DLT-approved Flow.
// Sending costs money per SMS once secrets are set. Without them it fails closed.
import { loadSmsConfig } from "./config.ts";
import { verifySignature } from "./verify.ts";

const fail = (status: number, message: string) =>
  Response.json({ error: { http_code: status, message } }, { status });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return fail(405, "Method not allowed");

  const secret = Deno.env.get("SEND_SMS_HOOK_SECRET");
  if (!secret) return fail(500, "Hook secret is not configured");

  const body = await req.text();
  if (!(await verifySignature(secret, req.headers, body))) return fail(401, "Invalid signature");

  let payload: { user?: { phone?: string }; sms?: { otp?: string } };
  try {
    payload = JSON.parse(body);
  } catch {
    return fail(400, "Invalid payload");
  }
  const phone = (payload.user?.phone ?? "").replace(/\D/g, "");
  const otp = payload.sms?.otp;
  if (!/^91[6-9]\d{9}$/.test(phone) || !otp) return fail(400, "Only Indian +91 mobile numbers are supported");

  const config = loadSmsConfig((name) => Deno.env.get(name));
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!config || !url || !serviceKey) return fail(500, "SMS is not configured");

  try {
    // No grant means the request skipped the CAPTCHA-checked web login.
    const grant = await fetch(`${url}/rest/v1/rpc/consume_otp_grant`, {
      method: "POST",
      headers: { apikey: serviceKey, authorization: `Bearer ${serviceKey}`, "content-type": "application/json" },
      body: JSON.stringify({ p_phone: `+${phone}` }),
      signal: AbortSignal.timeout(1500),
    });
    if (!grant.ok || (await grant.json()) !== true) return fail(403, "OTP request was not authorized");

    const res = await fetch("https://control.msg91.com/api/v5/flow", {
      method: "POST",
      headers: { authkey: config.authKey, "content-type": "application/json" },
      body: JSON.stringify({
        template_id: config.msg91TemplateId,
        recipients: [{ mobiles: phone, [config.otpVariable]: otp }],
      }),
      signal: AbortSignal.timeout(3000),
    });
    const result = (await res.json().catch(() => null)) as { type?: string } | null;
    if (!res.ok || result?.type !== "success") return fail(502, "SMS provider rejected the request");
  } catch {
    return fail(502, "SMS could not be sent");
  }

  // Never log the OTP or the phone number.
  return Response.json({});
});
