import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabase = url && key?.startsWith('sb_publishable_') ? createClient(url, key) : null;

export default function AuthPreview() {
  const [session, setSession] = useState(undefined);
  const [profile, setProfile] = useState(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [registering, setRegistering] = useState(false);
  const userId = session?.user.id;

  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => setSession(nextSession)
    );
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    setProfile(null);
    if (!userId) return;
    const request = new AbortController();
    supabase.from('profiles').select('display_name, points')
      .eq('id', userId).abortSignal(request.signal).single()
      .then(({ data, error }) => {
        if (request.signal.aborted) return;
        if (error) setStatus('The profile could not be loaded.');
        else setProfile(data);
      });
    return () => request.abort();
  }, [userId]);

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get('email')).trim();
    const password = String(fields.get('password'));
    setBusy(true);
    setStatus('');

    try {
      if (registering) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: new URL('/auth', window.location.origin).href },
        });
        if (error) throw error;
        if (!data.session) setStatus('Check your inbox for the confirmation link.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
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
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch {
      setStatus('Sign-out failed. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main data-theme="violet-crimson" className="flex min-h-screen items-center justify-center bg-[var(--app-outer-bg)] px-5 text-white">
      <section className="w-full max-w-sm rounded-3xl border border-white/15 bg-[var(--surface-top)] p-6">
        <h1 className="mb-5 text-2xl font-semibold">HELLOW account preview</h1>
        {!supabase ? (
          <p>Authentication is unavailable in this build.</p>
        ) : session === undefined ? (
          <p role="status">Loading account…</p>
        ) : session ? (
          <div className="space-y-4">
            <p>Signed in as {session.user.email}</p>
            {profile && <p>{profile.display_name} · {profile.points} points</p>}
            <button type="button" disabled={busy} onClick={signOut} className="underline">Sign out</button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <label className="block">
              Email
              <input className="mt-1 block w-full rounded-lg border border-white/30 px-3 py-2" required name="email" type="email" autoComplete="email" />
            </label>
            <label className="block">
              Password
              <input className="mt-1 block w-full rounded-lg border border-white/30 px-3 py-2" required name="password" type="password" autoComplete={registering ? 'new-password' : 'current-password'} />
            </label>
            <button type="submit" disabled={busy} className="w-full rounded-lg bg-[var(--accent-primary)] px-4 py-2 font-semibold">
              {registering ? 'Create account' : 'Sign in'}
            </button>
            <button type="button" disabled={busy} className="underline" onClick={() => { setRegistering(!registering); setStatus(''); }}>
              {registering ? 'Return to sign in' : 'Create an account'}
            </button>
          </form>
        )}
        {status && <p className="mt-4" role="status">{status}</p>}
      </section>
    </main>
  );
}
