import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

export default function MyConversations({ client, onClose, onProfile }) {
  const [rows, setRows] = useState([]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [topic, setTopic] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  useEffect(() => {
    let active = true;
    client.rpc('hellow_my_conversations').then(({ data, error }) => {
      if (!active) return;
      if (error) setError('Could not load conversations.');
      else { setRows(data); setHasMore(data.length === 30); }
    });
    return () => { active = false; };
  }, [client]);

  async function loadMore() {
    setPending(true);
    const last = rows.at(-1);
    try {
      const { data, error } = await client.rpc('hellow_my_conversations', { p_before: last.met_at, p_before_id: last.id });
      if (error) setError('Could not load more conversations.');
      else { setRows(previous => [...previous, ...data]); setHasMore(data.length === 30); }
    } finally { setPending(false); }
  }

  async function collect(event) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const { error } = await client.rpc('hellow_collect_conversation', { p_encounter: selected, p_topic: topic.trim() });
      if (error) setError(error.message);
      else {
        setRows(previous => previous.map(row => row.id === selected ? { ...row, collected: true, topic: topic.trim() } : row));
        setSelected(null);
      }
    } finally { setPending(false); }
  }

  const saved = rows.filter(row => row.collected);
  const visible = rows.filter(row => [row.name, row.topic, row.profession].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="absolute inset-0 z-[130] grid place-items-center bg-black/75 p-4">
    <section role="dialog" aria-modal="true" aria-label="My Conversations" className="apple-glass-strong max-h-full w-full max-w-md space-y-3 overflow-y-auto rounded-3xl p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-editorial text-2xl">My Conversations</h2>
        <button type="button" aria-label="Close My Conversations" onClick={onClose}><X className="size-5" /></button>
      </div>
      <p className="text-xs text-white/75">{saved.length}{hasMore ? '+' : ''} collected · {new Set(saved.map(row => row.peer_id)).size}{hasMore ? '+' : ''} people</p>
      <input aria-label="Search conversations" placeholder="Search by person, topic, or profession" value={query} onChange={event => setQuery(event.target.value)}
        className="wood-glass-pill w-full rounded-xl px-3 py-2 text-sm" />
      {error && <p role="alert" className="text-xs">{error}</p>}
      {!visible.length && <p className="text-sm text-white/75">{query ? 'No matching conversations.' : 'Your completed in-person conversations appear here.'}</p>}
      {visible.map(row => <article key={row.id} className="wood-glass-pill space-y-2 rounded-xl p-3">
        <button type="button" className="flex items-center gap-2 text-sm font-semibold" onClick={() => onProfile(row)}>
          {row.photo && <img src={row.photo} alt="" className="size-8 rounded-full object-cover" />}{row.name}
        </button>
        <p className="text-xs text-white/70">{new Date(row.met_at).toLocaleDateString()} · Verified in person</p>
        {row.topic && <p className="text-sm">{row.topic}</p>}
        {selected === row.id ? <form onSubmit={collect} className="space-y-2">
          <label className="block text-sm">What did you talk about?
            <input autoFocus className="wood-glass-pill mt-1 w-full rounded-lg px-2 py-1.5" value={topic}
              onChange={event => setTopic(event.target.value)} maxLength={160} placeholder="Optional private topic" />
          </label>
          <button disabled={pending} className="theme-cta-btn rounded-full px-3 py-1.5 text-xs">Save conversation</button>
        </form> : <button type="button" className="wood-glass-pill rounded-full px-3 py-1.5 text-xs"
          onClick={() => { setSelected(row.id); setTopic(row.topic || ''); }}>
          {row.collected ? 'Edit private topic' : 'Collect conversation'}
        </button>}
      </article>)}
      {hasMore && <button type="button" disabled={pending} className="wood-glass-pill rounded-full px-3 py-1.5 text-xs" onClick={() => void loadMore()}>Load earlier conversations</button>}
    </section>
  </div>;
}
