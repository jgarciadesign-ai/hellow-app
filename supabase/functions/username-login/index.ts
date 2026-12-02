const projectUrl = Deno.env.get('SUPABASE_URL');
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const publicKey = Deno.env.get('SUPABASE_ANON_KEY');
const origins = (Deno.env.get('HELLOW_AUTH_ORIGINS') ?? 'https://development.hellow-app.pages.dev').split(',');

Deno.serve(async (request) => {
  const origin = request.headers.get('origin') ?? '';
  if (!origins.includes(origin)) return new Response(null, { status: 403 });
  const responseHeaders = {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  };
  if (request.method === 'OPTIONS') return new Response(null, { headers: responseHeaders });
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: responseHeaders });

  const error = (status = 401) => Response.json({ error: 'Unable to sign in with these credentials.' }, { status, headers: responseHeaders });
  if (!projectUrl || !serviceKey || !publicKey) return error(503);
  const deadline = AbortSignal.timeout(8000);

  async function rpc(method: string, username: string) {
    const response = await fetch(`${projectUrl}/rest/v1/rpc/${method}`, {
      method: 'POST', signal: deadline,
      headers: { apikey: serviceKey!, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_username: username }),
    });
    if (!response.ok) throw new Error('Lookup failed');
    return response.json();
  }

  try {
    const length = Number(request.headers.get('content-length'));
    if (length > 4096) return error(413);
    const text = await request.text();
    if (text.length > 4096) return error(413);
    const { username, password } = JSON.parse(text);
    if (typeof username !== 'string' || !/^[a-z0-9_]{3,24}$/.test(username) ||
        typeof password !== 'string' || !password || password.length > 256) return error();

    if (!await rpc('hellow_allow_username_attempt', username)) return error(429);
    const email = await rpc('hellow_login_email', username);
    // Make the same Auth request for a missing username so callers cannot look up emails.
    const login = await fetch(`${projectUrl}/auth/v1/token?grant_type=password`, {
      method: 'POST', signal: deadline,
      headers: { apikey: publicKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email || 'missing-account@example.invalid', password }),
    });
    if (!email || !login.ok) return error(login.status === 429 ? 429 : 401);
    const session = await login.json();
    return Response.json({
      access_token: session.access_token, refresh_token: session.refresh_token,
    }, { headers: responseHeaders });
  } catch {
    return error();
  }
});
