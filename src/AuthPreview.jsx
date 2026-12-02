import { lazy, Suspense, useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import ProfileSetup from './ProfileSetup.jsx';
import AccountActions from './AccountActions.jsx';
import { normalizeUsername } from './profileForm.js';

const App = lazy(() => import('./App.jsx'));
const profileFields = 'id, username, display_name, profession, avatar_url, avatar_crop, app_theme, celebration_style, points, connections_count, deactivated_at, profile_details(contact_email, contact_phone, business_name, business_website, business_address)';
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabase = url && key?.startsWith('sb_publishable_') ? createClient(url, key) : null;

export default function AuthPreview() {
  const [session, setSession] = useState(undefined);
  const [profile, setProfile] = useState(null);
  const [profileError, setProfileError] = useState(false);
  const [profileAttempt, setProfileAttempt] = useState(0);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [editing, setEditing] = useState(false);
  const [managing, setManaging] = useState(false);
  const [providers, setProviders] = useState({});
  const [usernameLogin, setUsernameLogin] = useState(import.meta.env.VITE_HELLOW_USERNAME_LOGIN === 'true');
  const userId = session?.user.id;

  useEffect(() => {
    if (!supabase) return;
    const request = new AbortController();
    fetch(new URL('/auth/v1/settings', url), { headers: { apikey: key }, signal: request.signal })
      .then(response => response.ok ? response.json() : {})
      .then(settings => { if (!request.signal.aborted) setProviders(settings.external || {}); })
      .catch(() => {});
    if (window.location.hostname === 'development.hellow-app.pages.dev') {
      fetch(new URL('/functions/v1/username-login', url), { headers: { apikey: key }, signal: request.signal })
        .then(response => { if (!request.signal.aborted) setUsernameLogin(response.status === 405); })
        .catch(() => {});
    }
    return () => request.abort();
  }, []);

  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => setSession(nextSession)
    );
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    setProfile(null);
    setEditing(false);
    setManaging(false);
    setProfileError(false);
    if (!userId) return;
    const request = new AbortController();
    supabase.from('profiles').select(profileFields)
      .eq('id', userId).abortSignal(request.signal).single()
      .then(({ data, error }) => {
        if (request.signal.aborted) return;
        if (error) setProfileError(true);
        else setProfile(data);
      });
    return () => request.abort();
  }, [userId, profileAttempt]);

  useEffect(() => {
    if (!userId) return;
    const interval = setInterval(() => refreshConnections().catch(() => {}), 20000);
    return () => clearInterval(interval);
  }, [userId]);

  async function refreshConnections() {
    const { data, error } = await supabase.from('profiles').select('connections_count, deactivated_at').eq('id', userId).single();
    if (error) throw error;
    setProfile(current => current?.id === userId
      ? { ...current, ...data }
      : current);
  }

  async function socialSignIn(provider) {
    setStatus('');
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: new URL('/auth', window.location.origin).href }
      });
      if (error) throw error;
    } catch {
      setStatus('Social sign-in could not start. Try again.');
      setBusy(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const identifier = String(fields.get('identifier')).trim();
    const password = String(fields.get('password'));
    setBusy(true);
    setStatus('');

    try {
      if (registering) {
        const { data, error } = await supabase.auth.signUp({
          email: identifier,
          password,
          options: { emailRedirectTo: new URL('/auth', window.location.origin).href },
        });
        if (error) throw error;
        if (!data.session) setStatus('Check your inbox for the confirmation link, then return here to sign in if prompted.');
      } else if (usernameLogin && !identifier.slice(1).includes('@')) {
        const { data, error } = await supabase.functions.invoke('username-login', {
          body: { username: normalizeUsername(identifier), password }
        });
        if (error || !data?.access_token || !data?.refresh_token) throw new Error('Invalid sign-in credentials.');
        const { error: sessionError } = await supabase.auth.setSession(data);
        if (sessionError) throw sessionError;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: identifier, password });
        if (error) throw error;
      }
    } catch (error) {
      setStatus(error.message || 'Authentication failed. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setStatus('');
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) throw error;
      setRegistering(false);
    } catch {
      setStatus('Sign-out failed. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function saveProfile(updates) {
    const { error } = await supabase.from('profiles').update(updates).eq('id', userId).select('id').single();
    if (error) throw error;
    setProfile(current => current?.id === userId ? { ...current, ...updates } : current);
  }

  async function saveAccount(values) {
    const { error } = await supabase.rpc('save_hellow_profile', values);
    if (error) throw error;
    const { data, error: profileError } = await supabase.from('profiles').select(profileFields).eq('id', userId).single();
    if (profileError) throw profileError;
    setProfile(data);
    setEditing(false);
  }

  async function manageAccount(action, confirmation) {
    const { error } = await supabase.rpc('hellow_account_action', { p_action: action, p_confirmation: confirmation });
    if (error) throw error;

    if (action === 'reactivate') {
      setProfile(current => current?.id === userId ? { ...current, deactivated_at: null } : current);
      setManaging(false);
      return;
    }

    setEditing(false);
    setManaging(false);
    if (action === 'deactivate') {
      setProfile(current => current?.id === userId ? { ...current, deactivated_at: new Date().toISOString(), connections_count: 0, points: 0 } : current);
    }
    const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
    if (signOutError && action === 'deactivate') return;
    setSession(null);
    setRegistering(false);
    setStatus(action === 'delete' ? 'Your account was permanently deleted.' : 'Your account was deactivated.');
  }

  if (profile?.id === userId && userId) {
    if (profile.deactivated_at) {
      return <AccountActions deactivated onAction={manageAccount} onSignOut={signOut} />;
    }
    const accountDialog = managing && (
      <div className="fixed inset-0 z-[200] overflow-y-auto" role="dialog" aria-modal="true" aria-label="Manage account">
        <AccountActions onAction={manageAccount} onClose={() => setManaging(false)} />
      </div>
    );
    if (!profile.profile_details) {
      return <>
        <div inert={managing}>
          <ProfileSetup profile={profile} onSave={saveAccount} onSignOut={signOut} onManageAccount={() => setManaging(true)} />
        </div>
        {accountDialog}
      </>;
    }
    return (
      <Suspense fallback={<main className="min-h-screen bg-[#141518] p-6 text-white" role="status">Loading HELLOW…</main>}>
        {status && <p className="fixed inset-x-4 top-4 z-50 mx-auto max-w-sm rounded-xl bg-[#29293a] px-4 py-3 text-white" role="alert">{status}</p>}
        <div inert={managing || editing}>
          <App key={userId} profile={profile} client={supabase} onRefreshConnections={refreshConnections} onEditAccount={() => setEditing(true)} onManageAccount={() => setManaging(true)} onSaveProfile={saveProfile} onSignOut={signOut} signingOut={busy} />
        </div>
        {editing && (
          <div className="fixed inset-0 z-[150] overflow-y-auto" role="dialog" aria-modal="true" aria-label="Profile settings, account details">
            <ProfileSetup profile={profile} onSave={saveAccount} onCancel={() => setEditing(false)} />
          </div>
        )}
        {accountDialog}
      </Suspense>
    );
  }

  const field = 'mt-1 block w-full rounded-xl border border-white/25 bg-white/5 px-3 py-2.5 text-base text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-secondary)]';

  return (
    <main data-theme="violet-crimson" className="flex min-h-svh items-center justify-center bg-[var(--app-outer-bg)] px-5 py-10 text-white">
      <section className="w-full max-w-sm rounded-3xl border border-white/15 bg-[var(--surface-top)] p-6 shadow-xl sm:p-8">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-[var(--accent-secondary)]">HELLOW Developer Preview</p>
        <h1 className="mb-5 text-2xl font-semibold">
          {session ? 'Your account' : registering ? 'Create your account' : 'Sign in to HELLOW'}
        </h1>
        {!supabase ? (
          <p className="text-white/75">Authentication is unavailable in this build.</p>
        ) : session === undefined ? (
          <p role="status">Loading account…</p>
        ) : session ? (
          <div className="space-y-4">
            {profileError ? (
              <>
                <p role="alert">Your profile could not be loaded.</p>
                <button type="button" className="underline" onClick={() => setProfileAttempt(attempt => attempt + 1)}>Try again</button>
              </>
            ) : <p role="status">Loading your profile…</p>}
            <button type="button" disabled={busy} onClick={signOut} className="block underline">Sign out</button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {['google', 'apple'].filter(provider => providers[provider]).map(provider => (
              <button key={provider} type="button" disabled={busy} onClick={() => socialSignIn(provider)} className="w-full rounded-xl border border-white/25 px-4 py-2 text-sm font-semibold">
                Continue with {provider === 'google' ? 'Google' : 'Apple'}
              </button>
            ))}
            <label className="block">
              {registering || !usernameLogin ? 'Email' : 'Email or username'}
              <input className={field} required name="identifier" type={registering || !usernameLogin ? 'email' : 'text'} autoComplete="username" autoCapitalize="none" />
            </label>
            <label className="block">
              Password
              <input className={field} required name="password" type="password" minLength={registering ? 6 : undefined} autoComplete={registering ? 'new-password' : 'current-password'} />
            </label>
            <button type="submit" disabled={busy} className="w-full rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 font-semibold text-white disabled:opacity-60">
              {busy ? 'Please wait…' : registering ? 'Create account' : 'Sign in'}
            </button>
            <button type="button" disabled={busy} className="text-sm text-white/85 underline underline-offset-4" onClick={() => { setRegistering(!registering); setStatus(''); }}>
              {registering ? 'Return to sign in' : 'Create an account'}
            </button>
          </form>
        )}
        {status && <p className="mt-4 text-sm text-white/85" role="status">{status}</p>}
      </section>
    </main>
  );
}
