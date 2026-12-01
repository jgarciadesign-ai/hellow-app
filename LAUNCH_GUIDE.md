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