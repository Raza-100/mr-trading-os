# MR Trading Co. OS

Next.js 16 + Supabase. Owner signs in with email (`/login/owner`); customers and workers use +91 phone OTP (`/login`).

## Environment checklist
- `.env.local` and host settings: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (see `.env.example`). Set them before building.
- No service-role key or SMS secret belongs in the web app.
- Edge Function secrets only: `SEND_SMS_HOOK_SECRET`, `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID`, optional `MSG91_OTP_VARIABLE`.

## SQL run order (SQL Editor; take a backup first)
1. `0001_mr_trading_schema.sql` and `0002_auth_profiles_trigger.sql`: only if never run. 0001 is not re-runnable.
2. `0003_worker_access_requests.sql`
3. `0004_security_hardening.sql`
4. `bootstrap_owner.sql`, then check both result lists.

Deploy the new app code right after step 3: the old code and new policies do not match.

## Pre-launch hardening
- Auth > Providers > Email: turn off "Allow new users to sign up" only if phone signups still work afterwards (that switch can be project-wide). The database blocks owner self-promotion either way.
- Keep "Confirm email" and "Confirm phone" on. Use a strong owner password and enable MFA on your Supabase account.
- Auth > Rate limits: keep low SMS limits, and add CAPTCHA before launch to stop SMS-bombing costs (needs client token support).
- Run Database > Advisors and fix anything reported.
- Test as anonymous, customer, pending worker, approved worker and owner.

## Phone login (when you are ready to pay for SMS)
1. Free testing: Auth > Providers > Phone, add test numbers with fixed OTPs. Remove them before launch.
2. India needs TRAI DLT registration: entity, sender header and OTP template, linked in MSG91.
3. `supabase functions deploy send-sms`
4. Auth > Hooks > Send SMS: choose the function URL, generate the `v1,whsec_...` secret, then `supabase secrets set SEND_SMS_HOOK_SECRET=... MSG91_AUTH_KEY=... MSG91_TEMPLATE_ID=...`
5. Enable the Phone provider. Until then `/login` shows that phone login is off.

## Checks
`rm -rf .next && npx tsc --noEmit && npm run lint && npm run build`
