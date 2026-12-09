import { useEffect, useState } from 'react';
import { Contact } from 'lucide-react';

const connectionDate = new Intl.DateTimeFormat('en-US', { month: '2-digit', day: '2-digit', year: '2-digit', timeZone: 'UTC' });

export default function ProfileConnections({ client, revision, onProfile, onContact }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    async function refresh() {
      if (document.hidden) return;
      const { data, error } = await client.rpc('hellow_connection_directory');
      if (!active) return;
      setError(Boolean(error));
      if (!error) setRows(data);
    }
    void refresh();
    const timer = setInterval(refresh, 12000);
    return () => { active = false; clearInterval(timer); };
  }, [client, revision]);

  return <section aria-label="Connections" className="@container apple-glass-strong rounded-3xl p-4">
    <h3 className="text-xs font-semibold uppercase tracking-wide">Connections{rows && ` · ${rows.length}`}</h3>
    {error && <p role="status" className="mt-2 text-xs">Could not load connections.</p>}
    {rows?.length === 0 && <p className="mt-2 text-xs text-white/70">Verified connections will appear here.</p>}
    <ul className="divide-y divide-white/10">
      {rows?.map(row => <li key={row.peer_id} className="flex items-center gap-2 py-2">
        <button type="button" onClick={() => onProfile(row)}
          className="flex min-w-0 flex-1 items-center gap-2 whitespace-nowrap text-left text-xs">
          {row.photo ? <img src={row.photo} alt="" className="size-7 shrink-0 rounded-full object-cover" />
            : <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-violet-500/30">{row.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('')}</span>}
          <span className="min-w-0 flex-1 truncate whitespace-pre font-semibold">{row.name}</span>
          <span className="hidden max-w-[34%] truncate text-right text-[var(--accent-secondary)] @min-[16rem]:inline">@{row.username}</span>
          <time dateTime={row.verified_at} className="shrink-0 tabular-nums text-white/75">{connectionDate.format(new Date(row.verified_at)).replaceAll('/', '.')}</time>
        </button>
        <button type="button" disabled={!row.contact_available} onClick={() => onContact(row)}
          aria-label={row.contact_available ? `View shared contact for ${row.name}` : 'No contact shared in HELLOW'}
          className="map-control-glass grid size-7 shrink-0 place-items-center rounded-full disabled:opacity-50"><Contact className="size-3.5" /></button>
      </li>)}
    </ul>
  </section>;
}
