import { useEffect, useState } from 'react';
import { normalizeUsername } from './profileForm.js';

export default function ConnectionsPanel({ client, onChange, onAccepted }) {
  const [requests, setRequests] = useState([]);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    const { data, error } = await client.rpc('list_hellow_connections');
    if (error) throw error;
    setRequests(data);
  }

  useEffect(() => {
    load().catch(() => setStatus('Connections could not be loaded.'));
  }, []);

  async function submit(event) {
    event.preventDefault();
    const username = normalizeUsername(new FormData(event.currentTarget).get('username'));
    if (!/^[a-z0-9_]{3,24}$/.test(username)) {
      setStatus('Enter a valid HELLOW username.');
      return;
    }
    const form = event.currentTarget;
    if (await act('request_hellow_connection', { p_username: username }, 'Connection request sent.')) form.reset();
  }

  async function act(rpc, args, message) {
    setBusy(true);
    try {
      const { error } = await client.rpc(rpc, args);
      if (error) throw error;
      setStatus(message);
      await Promise.allSettled([load(), onChange()]);
      return true;
    } catch (error) {
      setStatus(error.message || 'Could not update the connection.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-0 space-y-3 overflow-y-auto">
      <form className="flex gap-2" onSubmit={submit}>
        <input name="username" aria-label="HELLOW username" placeholder="@username" autoCapitalize="none" autoComplete="off" required className="min-w-0 flex-1 rounded-lg border border-white/25 bg-white/5 px-2 text-base" />
        <button disabled={busy} className="theme-cta-btn rounded-lg px-3 py-2 text-xs font-semibold">Connect</button>
      </form>
      <button type="button" className="text-xs underline" onClick={() => load().catch(() => setStatus('Connections could not be loaded.'))}>Refresh requests</button>
      {status && <p role="status" className="text-xs">{status}</p>}
      {requests.length === 0 && <p className="text-xs text-white/70">No connections yet. Ask another tester for their HELLOW username.</p>}
      <ul className="space-y-2">
        {requests.map(request => (
          <li key={request.id} className="rounded-xl border border-white/15 p-2 text-sm">
            <span>{request.preferred_name} · @{request.username}</span>
            <span className="ml-2 text-xs text-white/65">{request.accepted ? 'Connected' : request.incoming ? 'Incoming request' : 'Pending'}</span>
            {!request.accepted && request.incoming && (
              <div className="mt-2 flex gap-3 text-xs underline">
                {[true, false].map(accept => <button key={String(accept)} type="button" disabled={busy} onClick={async () => {
                  const saved = await act('respond_hellow_connection', { p_id: request.id, p_accept: accept }, accept ? 'Connection accepted.' : 'Request declined.');
                  if (saved && accept) onAccepted(request.preferred_name);
                }}>{accept ? 'Accept' : 'Decline'}</button>)}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
