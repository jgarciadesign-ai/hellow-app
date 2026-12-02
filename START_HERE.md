# HELLOW v1.1 development preview

Run `npm ci` and `npm run dev` to start Vite locally. Use `npm run build` to check compilation.

The development preview starts at sign-in on both `/` and `/auth`. A verified Supabase session loads the signed-in tester’s profile and starting points, then opens the app. The Persona screen saves display name, profession, theme, and celebration preferences to that tester’s profile. To enable it, set only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. In Cloudflare Pages, use the Preview environment associated with the development branch. Keep database passwords and server credentials outside Vite and Cloudflare Pages.

Use the timestamped migration in `supabase/migrations` for a fresh HELLOW development project. Run it atomically. `database_schema.sql`, `supabase/01_security_baseline.sql`, and `LAUNCH_GUIDE.md` are historical exports. The assertions in `supabase/tests/security.sql` run as the database owner and roll back the synthetic users and data.

The Auth trigger provisions private profiles with zero points and radar off. Enable email confirmation and allow only the exact development preview callback URL. Supabase's default mail service is for limited testing with authorized recipients. Wider registration testing needs a configured mail provider.

The Radar starts off and shows no sample profiles. Turning it on can use GPS locally for the demo map. Cross-account discovery and connections are pending backend integration. Wallet reward activity and event RSVPs are local previews. The development database keeps exact location and reward data off the browser API.

The tester profile migration adds unique handles, private contact and business details, and mutual connection requests. Signed-out users can reach only the username-login function once its legacy JWT gateway is disabled. That function delegates password verification to Supabase Auth and limits repeated username attempts. Test sign-in with a development account before enabling the feature for testers.

Google and Apple buttons appear when the corresponding provider is enabled in Supabase. Configure each provider as a web client with the development Supabase callback. The Contact QR is generated on-device from the fields the user selects. Radar signal odds are preview-only and based on the server-recorded connection count.
