# HELLOW — Complete GitHub Export, Design System & Deployment Package

Everything you need to upload **HELLOW v1** to GitHub and begin the next stage (live Supabase backend, GPS proximity rewards, NFC/UWB phone-touch connections, and Vercel / iOS Capacitor deployment) is included in these exported files:

1. **`App.jsx`** — Complete React frontend (Radar Map with 11 Salem St anchor, Impact.com Partner Signal Inspect & 5-foot GPS open mechanic, Fanned Liquid-Glass Cards Carousel, My Persona with 11-tier progression meter, Active 1-on-1 & Group Conversations with Party Share, Found Rewards categorized by rarity with live red-glass connection highlight, and Local Events).
2. **`index.css`** — Standalone CSS file containing all theme tokens (`violet-crimson`, `forest-mint`, `silver-azure`), Apple Liquid Glass (`Frost: 0`, `Refraction: 100`, `Dispersion: 100`) styles, and animations.
3. **`database_schema.sql`** — Production PostgreSQL + PostGIS schema for **Supabase**, including the 5-foot GPS proximity check (`open_impact_signal_drop`), daily 1x area scan & 3x free signal open quotas, `+5 pts/min` conversation timer (`award_conversation_minute`), and Row-Level Security (RLS).
4. **`package.json`** — Ready-to-install dependencies (`react`, `lucide-react`, `@supabase/supabase-js`, `tailwindcss`).

---

## Step 1: Set Up the Project Locally
```bash
npm create vite@latest hellow-app -- --template react
cd hellow-app
```
Replace `package.json`, `src/App.jsx`, and `src/index.css` with the downloaded files, place `database_schema.sql` and `LAUNCH_GUIDE.md` in your root folder, and run:
```bash
npm install
npm run dev
```

## Step 2: Push Everything to GitHub
Create a new repository at [github.com/new](https://github.com/new) named `hellow-app`, then run:
```bash
git init
git add .
git commit -m "Initial commit: HELLOW v1 full app, CSS, and PostGIS schema"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/hellow-app.git
git push -u origin main
```

## Step 3: Connect Supabase & Deploy Live
1. Create a new project in [supabase.com](https://supabase.com), open **SQL Editor**, paste **`database_schema.sql`**, and click **Run**.
2. Add your Supabase keys to `.env`:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```
3. Import your `hellow-app` GitHub repository into [vercel.com](https://vercel.com) to get an instant live HTTPS URL (required for real mobile GPS `watchPosition` and Web NFC testing on iPhone/Android).
## LinkedIn import for icebreakers

LinkedIn currently lists `r_member_social` as closed to new requests. Enable import only if the LinkedIn app already has access to that permission, `r_liteprofile`, and approval for this use case. Add `https://development.hellow-app.pages.dev/api/linkedin/callback` to the approved redirect URLs in the LinkedIn app. On Cloudflare Pages, use server-side preview bindings for `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `LINKEDIN_FLOW_SECRET` (a random secret of at least 32 characters), and `LINKEDIN_API_VERSION` (an active `YYYYMM` version). The function also needs the existing Supabase URL and publishable key as runtime bindings. Keep secrets in the hosting dashboard.

The import is a one-time action each time the member chooses it. It checks recent posts authored by that member and uses published public text to suggest icebreakers. Members can edit suggestions before saving or explicitly feature one for Nearby. The flow does not retain LinkedIn access tokens.

## Feedico Signal rewards

Apply the Supabase Feedico Signal, event-zone and roadside migrations in order after the existing affiliate migration. Existing offer and Wallet tables are reused. Refresh runs require a verified Feedico Partner token and a server-only Supabase key.

- Run `node scripts/import-feedico-offers.mjs` from an approved scheduler with `FEEDICO_PARTNER_TOKEN`, `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Run a manual staging sync before configuring scheduled imports. The local implementation patch includes an optional GitHub workflow that requires separate workflow write access before it can be installed. The script samples up to 2,000 US catalogue rows per run and refreshes stored availability. New rows require operator activation. The 24-hour freshness window suppresses unavailable or unsynchronized offers. Set `HELLOW_ALLOW_FEEDICO_TEST=true` only for a development test catalogue. Test records have distinct IDs and never reveal redemption links.
- After confirming the merchant terms fit the HELLOW experience, enable vetted offers in Supabase. Organizer-authorized zones take effect at the scheduled time and automatically lose access at the end or upon revocation. Attendee access does not use ordinary RSVP records as authorization.
- For roadside deployment, run `node scripts/place-roadside-signals.mjs path/to/verified-segments.json`. Supply real surveyed or open map geometry with per-segment `source`, `publicPedestrianAccess`, `hazardous`, `road` (GeoJSON line), `pedestrianArea` (verified public polygon), `exclusions` (GeoJSON geometry), `roadClass`, `maxMph` and `roadWidthMeters`. Prefer mapped sidewalks where supported, and use lawful pedestrian-access areas where no sidewalk is mapped. The inputs must exclude private parcels, crossings, restricted areas and construction. A road centerline or missing property data alone is insufficient.
- Fresh device location and the 100-foot Signal radius are checked in Supabase. Nearby location remains device-reported and does not prove physical presence against a determined attacker. Indoor GPS may fail to produce an accurate fix.
- The private revenue table can record reconciled Feedico, advertising and partnership amounts, with currency, status and funding eligibility. Load only actual network or payor records. Set a planning percentage in `hellow_rewards_fund_policy` only after approval. The private estimate groups eligible received funds by currency. No funding, payout provider, or automated transfers are configured.

## Phase 2 events and Sponsors

Apply the internal events and sponsored profiles migrations after all Feedico migrations. Existing members, Signal Wallet entries and event records are preserved. The discovery RPC only includes internally published events. Event fees and paid admission are inactive.

Event organizers can include a consented GeoJSON area with excluded polygons in the same creation or edit form. Private events are visible only to organizers and explicitly allowed members. The ordinary RSVP does not grant access to an invite-only event. Canceling or removing authorization revokes event Signal access without deleting collected Wallet entries.

Two fictional Sponsor campaigns use original generated portraits. Provision demonstration markers with `node scripts/place-roadside-signals.mjs path/to/verified-segments.json --sponsors` using the same verified roadside geometry expected for Signals. Campaigns do not appear until they have a verified placement. Change the server's display limit in `hellow_sponsor_display_policy` if needed. Clients show one marker when members are nearby and up to two otherwise. No seeded real-world location or provider offer is enabled.

Advertising analytics use separate hourly counters and a temporary member-specific rate limiter. Sponsor Waves leave human connection and point accounting alone. Event sponsorship fields are present for a future explicit authorization flow. Live campaign delivery, provider conversion reconciliation, Feedico conversational advertising and event charges are inactive.
