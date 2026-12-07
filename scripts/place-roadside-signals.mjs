import { readFile } from 'node:fs/promises';

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !process.argv[2]) {
  throw new Error('Supply verified roadside segment data and secure Supabase credentials.');
}
const origin = new URL(SUPABASE_URL);
if (origin.protocol !== 'https:' || !origin.hostname.endsWith('.supabase.co') || origin.username || origin.password) {
  throw new Error('Use the HTTPS Supabase project URL.');
}
const sponsors = process.argv[3] === '--sponsors';
const segments = JSON.parse(await readFile(process.argv[2], 'utf8'));
if (!Array.isArray(segments)) throw new Error('Expected an array of verified roadside segments.');

let inserted = 0;
for (const segment of segments) {
  if (segment.publicPedestrianAccess !== true || segment.hazardous !== false || !segment.source) continue;
  if (!sponsors && (!Number.isFinite(segment.maxMph) || segment.maxMph < 1 || segment.maxMph >= 45)) continue;
  const response = await fetch(new URL(sponsors ? '/rest/v1/rpc/hellow_generate_roadside_sponsors' : '/rest/v1/rpc/hellow_generate_roadside_signals', origin), {
    method: 'POST', redirect: 'error',
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` },
    body: JSON.stringify({ p_road: segment.road, p_public_area: segment.pedestrianArea, p_exclusions: segment.exclusions,
      p_class: segment.roadClass, p_max_mph: segment.maxMph, p_road_width_m: segment.roadWidthMeters })
  });
  if (!response.ok) throw new Error(`Roadside placement failed (${response.status}).`);
  inserted += Number(await response.json());
}
console.log(`Generated ${inserted} ${sponsors ? 'Sponsors' : 'Signals'} in verified public roadside areas.`);
