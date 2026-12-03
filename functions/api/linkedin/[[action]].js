const COOKIE = '__Secure-hellow-linkedin';
const PATH = '/api/linkedin';
const MAX_AGE = 600;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function cookie(value, age = MAX_AGE) {
  return `${COOKIE}=${value}; Path=${PATH}; Max-Age=${age}; Secure; HttpOnly; SameSite=Lax`;
}

function json(body, status = 200, clear = false) {
  const headers = { 'Cache-Control': 'no-store' };
  if (clear) headers['Set-Cookie'] = cookie('', 0);
  return Response.json(body, { status, headers });
}

async function flowKey(env) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(env.LINKEDIN_FLOW_SECRET));
  return crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

async function seal(flow, env) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await flowKey(env),
    encoder.encode(JSON.stringify(flow)));
  return btoa(String.fromCharCode(...iv, ...new Uint8Array(encrypted)));
}

async function readFlow(request, env) {
  const value = request.headers.get('Cookie')?.split('; ').find(item => item.startsWith(`${COOKIE}=`));
  if (!value) return null;
  try {
    const bytes = Uint8Array.from(atob(value.slice(COOKIE.length + 1)), char => char.charCodeAt(0));
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) },
      await flowKey(env), bytes.slice(12));
    const flow = JSON.parse(decoder.decode(plain));
    return flow.expires > Date.now() ? flow : null;
  } catch {
    return null;
  }
}

async function memberId(request, env) {
  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return null;
  const response = await fetch(new URL('/auth/v1/user', env.VITE_SUPABASE_URL), {
    headers: { Authorization: authorization, apikey: env.VITE_SUPABASE_PUBLISHABLE_KEY }
  });
  return response.ok ? (await response.json()).id : null;
}

async function readPublicPosts(code, redirectUri, env) {
  const response = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri,
      client_id: env.LINKEDIN_CLIENT_ID, client_secret: env.LINKEDIN_CLIENT_SECRET })
  });
  if (!response.ok) throw new Error('LinkedIn authorization could not be completed. Try importing again.');
  const { access_token: token } = await response.json();
  const headers = { Authorization: `Bearer ${token}` };
  const profile = await fetch('https://api.linkedin.com/v2/me?projection=(id)', { headers });
  if (!profile.ok) throw new Error('LinkedIn could not verify your profile for import.');
  const { id } = await profile.json();
  if (!id) throw new Error('LinkedIn could not verify your profile for import.');
  const author = `urn:li:person:${id}`;
  const url = new URL('https://api.linkedin.com/rest/posts');
  url.search = new URLSearchParams({ author, q: 'author', count: '20', sortBy: 'CREATED' });
  const feed = await fetch(url, { headers: { ...headers, 'LinkedIn-Version': env.LINKEDIN_API_VERSION,
    'X-Restli-Protocol-Version': '2.0.0', 'X-RestLi-Method': 'FINDER' } });
  if (!feed.ok) throw new Error('LinkedIn did not allow HELLOW to read your posts.');
  const { elements } = await feed.json();
  return (elements || []).filter(post => post.author === author && post.visibility === 'PUBLIC'
      && post.lifecycleState === 'PUBLISHED' && !post.reshareContext && typeof post.commentary === 'string')
    .map(post => post.commentary.trim()).filter(Boolean).slice(0, 6).map(post => post.slice(0, 700));
}

export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const action = url.pathname.slice(PATH.length + 1);
  const configured = Boolean(env.LINKEDIN_CLIENT_ID && env.LINKEDIN_CLIENT_SECRET
    && env.LINKEDIN_FLOW_SECRET?.length >= 32 && /^\d{6}$/.test(env.LINKEDIN_API_VERSION || '')
    && env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY);
  if (action === 'status' && request.method === 'GET') return json({ configured });
  if (!configured) return json({ error: 'LinkedIn import is unavailable.' }, 503);
  const redirectUri = `${url.origin}${PATH}/callback`;

  try {
    if (action === 'callback' && request.method === 'GET') {
      const flow = await readFlow(request, env);
      const state = url.searchParams.get('state');
      const code = url.searchParams.get('code');
      let nextCookie = cookie('', 0);
      if (flow?.state && flow.state === state && code && code.length <= 1000 && !url.searchParams.has('error')) {
        nextCookie = cookie(await seal({ member: flow.member, code, expires: flow.expires }, env));
      }
      return new Response(null, { status: 303, headers: {
        Location: '/?socialImport=linkedin', 'Set-Cookie': nextCookie,
        'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer'
      } });
    }

    if (request.method !== 'POST' || !['start', 'result'].includes(action)) return json({}, 404);
    const member = await memberId(request, env);
    if (!member) return json({ error: 'Sign in to HELLOW again to import posts.' }, 401);
    if (action === 'start') {
      const state = crypto.randomUUID();
      const flow = await seal({ member, state, expires: Date.now() + MAX_AGE * 1000 }, env);
      const authorize = new URL('https://www.linkedin.com/oauth/v2/authorization');
      authorize.search = new URLSearchParams({ response_type: 'code', client_id: env.LINKEDIN_CLIENT_ID,
        redirect_uri: redirectUri, state, scope: 'r_liteprofile r_member_social' });
      return Response.json({ url: authorize.href }, { headers: {
        'Cache-Control': 'no-store', 'Set-Cookie': cookie(flow)
      } });
    }

    const flow = await readFlow(request, env);
    if (!flow?.code || flow.member !== member) {
      return json({ error: 'LinkedIn import was cancelled or expired. You can start again.' }, 400, true);
    }
    try {
      return json({ posts: await readPublicPosts(flow.code, redirectUri, env) }, 200, true);
    } catch (error) {
      return json({ error: error instanceof TypeError || error instanceof SyntaxError
        ? 'LinkedIn import is temporarily unavailable.' : error.message }, 502, true);
    }
  } catch {
    return json({ error: 'LinkedIn import is temporarily unavailable.' }, 502, true);
  }
}
