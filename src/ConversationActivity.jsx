import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, MessageCircle, MoreHorizontal, Share2, UserPlus } from 'lucide-react';

const filters = { all: 'All', nearby: 'Nearby', connections: 'My Connections', mine: 'My Activity' };
const demoEnabled = import.meta.env.VITE_HELLOW_DEMO_ACTIVITY !== 'false'
  && [ 'development.hellow-app.pages.dev', 'localhost', '127.0.0.1' ].includes(window.location.hostname);
const samples = [
  ['Daniel Mercer', 'Michael Ellis', 'Independent filmmaking and their first short'],
  ['Sarah Patel', null, 'Starting a neighborhood bakery'],
  ['Emily Brooks', 'Robert Chen', 'Hiking trails and outdoor photography'],
  ['David Romero', 'Jessica Bell', 'Switching careers into technology'],
  ['Matthew Silva', null, 'Restoring an old house'],
  ['Amanda Reed', 'Christopher Lane', 'Finding customers for a new business'],
  ['Maya Laurent', 'Julian Ford', 'Building a community radio station'],
  ['Nora Foster', null, 'Learning to make pasta from scratch'],
  ['Elias Morgan', 'Gabriela Ortiz', 'Designing a more accessible museum'],
  ['Leah Kim', 'Theo Wilson', 'Hosting a board game night'],
].map(([name, peer, topic], index) => ({
  id: 'sample-' + index, demo: true, author: { name }, peer: peer && { name: peer }, topic,
  date: new Date(Date.now() - (index + 1) ** 2 * 720000).toISOString(),
  likes: index % 4, liked: false,
}));

function ActivityCard({ entry, onLike, onComments, onComment, onDelete }) {
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState([]);
  const [body, setBody] = useState('');
  const [options, setOptions] = useState(false);
  const [demoProfile, setDemoProfile] = useState(null);
  const [message, setMessage] = useState('');
  const [hidden, setHidden] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadComments = useCallback(async () => {
    const rows = await onComments(entry.id);
    if (rows) setComments(rows);
  }, [entry.id, onComments]);

  async function interact(action) {
    setBusy(true);
    setMessage('');
    try { await action(); }
    catch (error) { setMessage(error.message || 'Could not update activity.'); }
    finally { setBusy(false); }
  }

  useEffect(() => {
    if (!open || entry.demo) return;
    const refresh = () => { if (!document.hidden) void loadComments().catch(() => {}); };
    const timer = setInterval(refresh, 12000);
    return () => clearInterval(timer);
  }, [open, entry.demo, loadComments]);

  if (hidden) return null;
  const demoAction = (label) => setMessage(label + ' simulated for this sample.');
  const name = (person) => entry.demo
    ? <button type="button" className="underline decoration-white/30" onClick={() => setDemoProfile(person)}>{person.name}</button>
    : person.name;
  return <article className="apple-glass-strong space-y-3 rounded-2xl p-4" aria-label={entry.demo ? 'Sample conversation' : 'Published conversation'}>
    <div className="flex items-start gap-3">
      {entry.author.photo
        ? <img src={entry.author.photo} alt="" className="size-10 shrink-0 rounded-full object-cover" />
        : <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-violet-500/30 font-semibold">{entry.author.name.split(' ').slice(0, 2).map(part => part[0]).join('')}</span>}
      <div className="min-w-0 flex-1">
        <p className="text-sm"><strong>{name(entry.author)}</strong> spoke with {entry.peer ? <strong className="inline">
          {entry.peer.photo && <img src={entry.peer.photo} alt="" className="mx-1 inline size-5 rounded-full object-cover align-middle" />}
          {name(entry.peer)}</strong> : 'a private connection'} about <span className="break-words">{entry.topic}</span></p>
        <p className="mt-1 text-xs text-white/65"><time dateTime={entry.date}>{new Date(entry.date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</time>{entry.demo ? ' · Sample Activity' : entry.personalOnly ? ' · Personal history' : ''}</p>
      </div>
      <button type="button" aria-label="Activity options" aria-expanded={options} onClick={() => setOptions(!options)}><MoreHorizontal className="size-5" /></button>
    </div>
    {!entry.personalOnly && <div className="flex flex-wrap items-center gap-4 border-t border-white/10 pt-2 text-xs">
      <button type="button" aria-label={entry.liked ? 'Unlike' : 'Like'} aria-pressed={entry.liked} disabled={busy}
        className="flex items-center gap-1" onClick={() => void interact(() => onLike(entry))}>
        <Heart className={entry.liked ? 'size-4 fill-rose-500 text-rose-500' : 'size-4'} />{entry.likes}
      </button>
      <button type="button" className="flex items-center gap-1" aria-expanded={open}
        onClick={() => { setOpen(!open); if (!open) void interact(loadComments); }}><MessageCircle className="size-4" /> Comments</button>
      {entry.demo && <button type="button" className="flex items-center gap-1" onClick={() => demoAction('Connection request')}><UserPlus className="size-4" /> Request Connection</button>}
      {entry.demo && <button type="button" className="flex items-center gap-1" onClick={() => demoAction('Connection share')}><Share2 className="size-4" /> Share Connection</button>}
    </div>}
    {options && <div className="flex gap-3 text-xs">
      <button type="button" onClick={() => setHidden(true)}>{entry.demo ? 'Hide sample' : 'Hide from this view'}</button>
      {entry.demo && <button type="button" onClick={() => demoAction('Report')}>Report sample</button>}
    </div>}
    {demoProfile && <div className="wood-glass-pill rounded-xl p-3 text-sm">
      <p className="font-semibold">{demoProfile.name}</p>
      <p className="text-xs text-white/70">Fictional profile</p>
      <button type="button" className="mt-2 underline" onClick={() => setDemoProfile(null)}>Close profile</button>
    </div>}
    {open && <div className="space-y-2 text-sm">
      {comments.map(comment => <div key={comment.id} className="wood-glass-pill rounded-xl p-2">
        <strong>{comment.author}</strong><p className="break-words">{comment.body}</p>
        {comment.mine && <button type="button" className="text-xs underline" disabled={busy}
          onClick={() => void interact(async () => setComments(await onDelete(entry.id, comment.id)))}>Delete comment</button>}
      </div>)}
      <form className="flex gap-2" onSubmit={event => {
        event.preventDefault();
        void interact(async () => { setComments(await onComment(entry.id, body.trim())); setBody(''); });
      }}>
        <input aria-label="Write a comment" placeholder="Write a comment" maxLength={280}
          className="wood-glass-pill min-w-0 flex-1 rounded-full px-3 py-2" value={body} onChange={event => setBody(event.target.value)} />
        <button disabled={!body.trim() || busy} className="theme-cta-btn rounded-full px-3">Post</button>
      </form>
    </div>}
    {message && <p role="status" className="text-xs text-white/75">{message}</p>}
  </article>;
}

export default function ConversationActivity({ client }) {
  const [filter, setFilter] = useState('all');
  const [feed, setFeed] = useState(null);
  const [error, setError] = useState('');
  const [pageCount, setPageCount] = useState(1);
  const [demoLimit, setDemoLimit] = useState(5);
  const [demoLikes, setDemoLikes] = useState({});
  const demoComments = useRef({});
  const firstPage = useRef(0);

  useEffect(() => {
    let active = true;
    let loading = false;
    async function refresh() {
      if (loading) return;
      loading = true;
      const generation = ++firstPage.current;
      try {
        const rows = [];
        let more = true;
        for (let page = 0; page < pageCount && more; page++) {
          const last = rows.at(-1);
          const personal = filter === 'mine';
          const { data, error } = await client.rpc(personal ? 'hellow_personal_activity' : 'hellow_list_activity', {
            ...(!personal && { p_filter: filter }), ...(last && { p_before: last.date, p_before_id: last.id }),
          });
          if (error) throw error;
          if (!active) return;
          rows.push(...data);
          more = data.length === 10;
        }
        if (active && generation === firstPage.current) {
          setError('');
          setFeed({ filter, rows, more, pageCount });
        }
      } catch {
        if (active) setError('Live activity is temporarily unavailable.');
      } finally { loading = false; }
    }
    void refresh();
    const timer = setInterval(() => { if (!document.hidden) void refresh(); }, 12000);
    return () => { active = false; clearInterval(timer); };
  }, [client, filter, pageCount]);

  const action = useCallback(async (id, type, body, comment) => {
    if (id.startsWith('sample-')) {
      let rows = demoComments.current[id] || [];
      if (type === 'comment') rows = [{ id: crypto.randomUUID(), body, author: 'You', mine: true }, ...rows];
      if (type === 'delete_comment') rows = rows.filter(row => row.id !== comment);
      demoComments.current[id] = rows;
      return rows;
    }
    const { data, error } = await client.rpc('hellow_activity_interact', { p_entry: id, p_action: type, p_body: body ?? null, p_comment: comment ?? null });
    if (error) throw error;
    return data;
  }, [client]);
  const onComments = useCallback(id => action(id, 'comments'), [action]);

  const current = feed?.filter === filter ? feed : null;
  const real = current?.rows || [];
  const demoCount = demoEnabled && filter !== 'mine' && current && !error ? Math.max(0, 10 - real.length) : 0;
  const display = [...real, ...samples.slice(0, Math.min(demoCount, demoLimit)).map(sample => ({
    ...sample, liked: Boolean(demoLikes[sample.id]), likes: sample.likes + Number(Boolean(demoLikes[sample.id])),
  }))];

  return <section aria-label="Conversation Activity" className="space-y-4 px-5 pt-6 pb-36 text-white">
    <h1 className="font-editorial text-3xl">Activity</h1>
    <div aria-label="Filter activity" className="flex flex-wrap gap-1.5">
      {Object.entries(filters).map(([value, label]) => <button type="button" key={value} aria-pressed={filter === value}
        className={`rounded-full px-3 py-2 text-xs font-semibold ${filter === value ? 'bg-white text-black' : 'wood-glass-pill'}`}
        onClick={() => { setFilter(value); setPageCount(1); setDemoLimit(5); setError(''); }}>{label}</button>)}
    </div>
    {error && <p role="status" className="text-xs">{error}</p>}
    {!display.length && !error && <p className="text-sm text-white/75">{current ? (filter === 'mine' ? 'No conversations yet.' : 'No published conversations in this feed yet.') : 'Loading activity…'}</p>}
    {display.map(entry => <ActivityCard key={entry.id} entry={entry} onComments={onComments}
      onComment={(id, body) => action(id, 'comment', body)} onDelete={(id, comment) => action(id, 'delete_comment', null, comment)}
      onLike={async row => {
        if (row.demo) { setDemoLikes(previous => ({ ...previous, [row.id]: !row.liked })); return; }
        await action(row.id, row.liked ? 'unlike' : 'like');
        setFeed(previous => previous && ({ ...previous, rows: previous.rows.map(item => item.id === row.id && item.liked === row.liked
          ? { ...item, liked: !row.liked, likes: item.likes + (row.liked ? -1 : 1) } : item) }));
      }} />)}
    {(current?.more || demoLimit < demoCount) && <button type="button" className="wood-glass-pill rounded-full px-4 py-2 text-sm"
      disabled={current?.more && current.pageCount !== pageCount}
      onClick={() => current?.more ? setPageCount(pageCount + 1) : setDemoLimit(demoCount)}>Load more activity</button>}
  </section>;
}
