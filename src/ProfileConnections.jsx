import { useEffect, useState } from 'react';

const connectionDate = new Intl.DateTimeFormat('en-US', { month: '2-digit', day: '2-digit', year: '2-digit', timeZone: 'UTC' });

export default function ProfileConnections({ client, revision, onProfile }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    async function refresh() {
      if (document.hidden) return;
      const { data, error } = await client.rpc('hellow_verified_connections');
      if (!active) return;
      setError(Boolean(error));
      if (!error) setRows(data);
    }
    void refresh();
    const timer = setInterval(refresh, 12000);
    return () => { active = false; clearInterval(timer); };
  }, [client, revision]);

  return <section aria-label="Connections" className="apple-glass-strong rounded-3xl p-4">
    <h3 className="text-xs font-semibold uppercase tracking-wide">Connections{rows && ` · ${rows.length}`}</h3>
    {error && <p role="status" className="mt-2 text-xs">Could not load connections.</p>}
    {rows?.length === 0 && <p className="mt-2 text-xs text-white/70">Verified connections will appear here.</p>}
    <ul className="divide-y divide-white/10">
      {rows?.map(row => <li key={row.peer_id}>
        <button type="button" onClick={() => onProfile(row)} className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 py-2 text-left text-xs">
          <span className="truncate font-semibold">{row.name}</span><span className="truncate text-right text-white/70">@{row.username}</span>
          <time dateTime={row.verified_at} className="tabular-nums text-white/75">{connectionDate.format(new Date(row.verified_at)).replaceAll('/', '.')}</time>
        </button>
      </li>)}
    </ul>
  </section>;
}
