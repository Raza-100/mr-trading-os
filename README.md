# MR Trading Co. OS

Next.js 16 + Supabase. Owner signs in with email (`/login/owner`); customers and workers use +91 phone OTP (`/login`).

## Environment checklist
- `.env.local` and host settings: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (see `.env.example`). Set them before building.
- Production web server also needs `NEXT_PUBLIC_CAPTCHA_SITE_KEY`, `CAPTCHA_SECRET_KEY`, `OTP_GRANT_SECRET` (optional `NEXT_PUBLIC_CAPTCHA_PROVIDER`). Without them no OTP is sent.
- No service-role key or SMS secret belongs in the web app.
- Edge Function secrets only: `SEND_SMS_HOOK_SECRET`, `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID`, `DLT_ENTITY_ID`, `DLT_SENDER_ID`, `DLT_TEMPLATE_ID`, optional `MSG91_OTP_VARIABLE`.

## SQL run order (SQL Editor; take a backup first)
1. `0001_mr_trading_schema.sql` and `0002_auth_profiles_trigger.sql`: only if never run. 0001 is not re-runnable.
2. `0003_worker_access_requests.sql`
3. `0004_security_hardening.sql`
4. `bootstrap_owner.sql`, then check both result lists.
5. `0005_offboarding.sql`, then `0006_otp_grants_and_people_search.sql`. Run 0006 before deploying this code.

Deploy the new app code right after step 3: the old code and new policies do not match.

## Pre-launch hardening
- Auth > Providers > Email: turn off "Allow new users to sign up" only if phone signups still work afterwards (that switch can be project-wide). The database blocks owner self-promotion either way.
- Keep "Confirm email" and "Confirm phone" on. Use a strong owner password and enable MFA on your Supabase account.
- Auth > Rate limits: keep low SMS limits. Leave Supabase's own CAPTCHA protection **off**: tokens are single-use and this app verifies them itself.
- Run Database > Advisors and fix anything reported.
- Test as anonymous, customer, pending worker, approved worker and owner.

## Phone login (when you are ready to pay for SMS)
1. Free testing: Auth > Providers > Phone, add test numbers with fixed OTPs. Remove them before launch.
2. India needs TRAI DLT registration: entity, sender header and OTP template, linked in MSG91.
3. `supabase functions deploy send-sms`
4. SQL Editor: `select private.set_otp_grant_secret('<same value as OTP_GRANT_SECRET>');` (32+ random characters; do not commit it).
   The hook is what enforces the CAPTCHA, so use it as the only SMS sender. Test numbers bypass it.
   Auth > Hooks > Send SMS: choose the function URL, generate the `v1,whsec_...` secret, then `supabase secrets set SEND_SMS_HOOK_SECRET=... MSG91_AUTH_KEY=... MSG91_TEMPLATE_ID=... DLT_ENTITY_ID=... DLT_SENDER_ID=... DLT_TEMPLATE_ID=...`
5. Enable the Phone provider. Until then `/login` shows that phone login is off.

## Checks
`rm -rf .next && npx tsc --noEmit && npm run lint && npm run build`

## Smoke check
- Signed out: `/`, `/workers`, `/customers` go to `/login`.
- Customer: `/workers` and `/customers` are refused. Worker: `/customers` opens, `/workers` does not.
- Pending worker: any store page goes to `/pending-approval`.
- Production without CAPTCHA keys: Send OTP says phone login is unavailable.
- Direct Supabase OTP call (no web login): the hook answers 403 and no SMS is sent.
- `/workers` and `/customers`: search and Next/Previous work past 25 records.
