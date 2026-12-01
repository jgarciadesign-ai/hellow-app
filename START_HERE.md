# HELLOW v1.1 development preview

Run `npm ci` and `npm run dev` to start Vite locally. Use `npm run build` to check compilation.

The app at `/` remains the approved prototype. The `/auth` preview handles Supabase registration, email confirmation, sign-in and sign-out, and reads the signed-in user's profile and starting points. To enable it, set only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. In Cloudflare Pages, use the Preview environment associated with the development branch. Keep database passwords and server credentials outside Vite and Cloudflare Pages.

Use the timestamped migration in `supabase/migrations` for a fresh HELLOW development project. Run it atomically. `database_schema.sql`, `supabase/01_security_baseline.sql`, and `LAUNCH_GUIDE.md` are historical exports. The assertions in `supabase/tests/security.sql` run as the database owner and roll back the synthetic users and data.

The Auth trigger provisions private profiles with zero points and radar off. Enable email confirmation and allow only the exact development preview callback URL. Supabase's default mail service is for limited testing with authorized recipients. Wider registration testing needs a configured mail provider.

GPS may update the prototype map locally. Peer discovery, waves, QR or NFC/UWB handshakes, conversations and sharing, live points, partner rewards and redemption, event listings and RSVPs are prototype behavior. The development database keeps exact location and reward data off the browser API.
