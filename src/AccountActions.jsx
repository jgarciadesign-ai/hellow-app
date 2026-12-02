import { useState } from 'react';

const actions = {
  deactivate: {
    title: 'Deactivate account',
    description: 'You can sign in later and reactivate this profile. Your connections, conversation progress, and rewards will reset. You’ll return at Level 1 with 0 points.'
  },
  delete: {
    title: 'Delete account',
    description: 'Permanently delete your profile and its account data, including connections and rewards. If you create a new account, you’ll start at Level 1 with 0 points.'
  }
};

export default function AccountActions({ deactivated, onAction, onClose, onSignOut, embedded = false }) {
  const [action, setAction] = useState(null);
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const expected = action?.toUpperCase();

  function choose(nextAction) {
    setAction(nextAction);
    setConfirmation('');
    setError('');
  }

  async function submit(nextAction, message) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await onAction(nextAction, message);
    } catch (reason) {
      setError(reason.message || 'Could not update your account. Try again.');
    } finally {
      setBusy(false);
    }
  }

  const panel = (
      <section onClick={event => event.stopPropagation()} className={embedded
        ? 'apple-glass-strong max-h-full w-full max-w-md space-y-5 overflow-y-auto no-scrollbar overscroll-contain rounded-[30px] p-5 text-white shadow-2xl'
        : 'mx-auto w-full max-w-md space-y-5 rounded-3xl border border-white/15 bg-[var(--surface-top)] p-6 sm:p-8'}>
        <h1 className="text-2xl font-semibold">{deactivated ? 'Your account is deactivated' : 'Manage account'}</h1>
        {action ? (
          <form className="space-y-4" onSubmit={event => {
            event.preventDefault();
            if (confirmation === expected) void submit(action, confirmation);
          }}>
            <h2 className="text-lg font-semibold">Are you sure you want to {action} your account?</h2>
            <p className="text-sm text-white/80">{actions[action].description}</p>
            <label className="block text-sm">
              Type <strong>{expected}</strong> to confirm
              <input value={confirmation} onChange={event => setConfirmation(event.target.value)} disabled={busy} autoComplete="off" spellCheck={false} className="mt-2 w-full rounded-xl border border-white/25 bg-white/5 px-3 py-2.5 text-base" />
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" disabled={busy} onClick={() => choose(null)} className="rounded-xl border border-white/25 px-3 py-2 text-sm">Cancel</button>
              <button type="submit" disabled={busy || confirmation !== expected} className="rounded-xl bg-rose-700 px-3 py-2 text-sm font-semibold disabled:opacity-50">{busy ? 'Please wait…' : actions[action].title}</button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            {deactivated ? (
              <>
                <p className="text-sm text-white/80">Reactivate to return to your profile and start again at Level 1 with 0 points.</p>
                <button type="button" disabled={busy} onClick={() => submit('reactivate', 'REACTIVATE')} className="block rounded-xl bg-[var(--accent-primary)] px-3 py-2 text-sm font-semibold">Reactivate account</button>
              </>
            ) : (
              <button type="button" disabled={busy} onClick={() => choose('deactivate')} className="block rounded-xl border border-white/25 px-3 py-2 text-sm">Deactivate account</button>
            )}
            <button type="button" disabled={busy} onClick={() => choose('delete')} className="block rounded-xl border border-rose-400/60 px-3 py-2 text-sm text-rose-200">Delete account</button>
            <button type="button" disabled={busy} onClick={deactivated ? onSignOut : onClose} className="text-sm underline">{deactivated ? 'Sign out' : embedded ? 'Back to profile settings' : 'Back to profile'}</button>
          </div>
        )}
        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      </section>
  );

  if (embedded) return panel;
  return (
    <main data-theme="violet-crimson" className="min-h-svh bg-[var(--app-outer-bg)] px-5 py-8 text-white">
      {panel}
    </main>
  );
}
