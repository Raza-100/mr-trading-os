// Supabase "Send SMS" Auth Hook for +91 numbers via an MSG91 DLT-approved Flow.
// Sending costs money per SMS once secrets are set. Without them it fails closed.
import { verifySignature } from "./verify.ts";

const fail = (status: number, message: string) =>
  Response.json({ error: { http_code: status, message } }, { status });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return fail(405, "Method not allowed");

  const secret = Deno.env.get("SEND_SMS_HOOK_SECRET");
  if (!secret) return fail(500, "Hook secret is not configured");

  const body = await req.text();
  if (!(await verifySignature(secret, req.headers, body))) return fail(401, "Invalid signature");

  const payload = JSON.parse(body) as { user?: { phone?: string }; sms?: { otp?: string } };
  const phone = (payload.user?.phone ?? "").replace(/\D/g, "");
  const otp = payload.sms?.otp;
  if (!/^91[6-9]\d{9}$/.test(phone) || !otp) return fail(400, "Only Indian +91 mobile numbers are supported");

  const authKey = Deno.env.get("MSG91_AUTH_KEY");
  const templateId = Deno.env.get("MSG91_TEMPLATE_ID"); // linked to your DLT entity, header and template
  if (!authKey || !templateId) return fail(500, "SMS provider is not configured");

  const otpVariable = Deno.env.get("MSG91_OTP_VARIABLE") ?? "otp";
  try {
    const res = await fetch("https://control.msg91.com/api/v5/flow", {
      method: "POST",
      headers: { authkey: authKey, "content-type": "application/json" },
      body: JSON.stringify({
        template_id: templateId,
        recipients: [{ mobiles: phone, [otpVariable]: otp }],
      }),
      signal: AbortSignal.timeout(4000),
    });
    const result = (await res.json().catch(() => null)) as { type?: string } | null;
    if (!res.ok || result?.type !== "success") return fail(502, "SMS provider rejected the request");
  } catch {
    return fail(502, "SMS provider did not respond");
  }

  // Never log the OTP or the full phone number.
  return Response.json({});
});
