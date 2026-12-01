# HELLOW v1.1 — local prototype foundation

Original App.jsx and CSS are preserved. This package adds the missing Vite entry point, React mounting, Tailwind plugin configuration, environment template and a separate fail-closed database security migration.

## Run on your Mac
1. Unzip the folder and open Terminal in it.
2. Run `npm install`, then `npm run dev`.
3. Open the local URL printed by Vite. Run `npm run build` to check production compilation.

## Status and limitations
- Dependency installation was attempted but the npm registry was unreachable in the preparation environment. Build and browser behavior are unverified.
- This is still a prototype: App.jsx contains simulated rewards, movement and conversation interactions. It does not connect to Supabase. Do not treat its points or GPS unlocks as verified.
- The original SQL is retained for reference. In a fresh test Supabase project, apply it and immediately apply `supabase/01_security_baseline.sql` before allowing client access. The migration is untested against a running database and deliberately disables unsafe RPCs and private-field access; it is not a complete backend. Do not deploy to production.
- Next: authentication/profile creation, consent-based radar with coarse location and expiry, mutual QR confirmation, server-authoritative idempotent point awards, and partner redemption verification. GPS alone cannot prove five-foot proximity; native NFC/UWB requires separate compatibility testing.
- The original LAUNCH_GUIDE.md is historical; follow this file instead.
