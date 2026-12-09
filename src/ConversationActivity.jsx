import { useCallback, useEffect, useState } from 'react';
import { Heart, MessageCircle, MoreHorizontal, Share2 } from 'lucide-react';
import EncounterTopics from './EncounterTopics.jsx';

const filters = { all: 'All', nearby: 'Nearby', connections: 'My Connections', mine: 'My Activity' };
const dateFormat = new Intl.DateTimeFormat('en-US', { month: '2-digit', day: '2-digit', year: 'numeric', timeZone: 'UTC' });

function Participant({ person }) {
  if (!person) return 'a private connection';
  const initials = person.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('');
  return <strong className="font-semibold">
    {person.photo ? <img src={person.photo} alt="" className="mr-1 inline size-6 rounded-full object-cover align-middle" />
      : <span aria-hidden="true" className="mr-1 inline-grid size-6 place-items-center rounded-full bg-violet-500/30 align-middle text-[10px]">{initials}</span>}
    <span className="whitespace-pre-wrap">{person.name}</span>
  </strong>;
}

function ActivityEntry({ entry, client, onAction, onChanged }) {
  const [comments, setComments] = useState(null);
  const [body, setBody] = useState('');
  const [options, setOptions] = useState(false);
  const [topics, setTopics] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function interact(action) {
    setBusy(true);
    setMessage('');
    try { await action(); }
    catch (error) { if (error.name !== 'AbortError') setMessage(error.message || 'Could not update activity.'); }
    finally { setBusy(false); }
  }

  async function share() {
    const url = new URL(window.location.pathname, window.location.origin);
    url.searchParams.set('activity', entry.id);
    if (navigator.share) await navigator.share({ title: 'HELLOW connection', url: url.href });
    else {
      await navigator.clipboard.writeText(url.href);
      setMessage('Activity link copied.');
    }
  }

  const commentsOpen = comments !== null;
  useEffect(() => {
    if (!commentsOpen || !entry.published) return;
    const timer = setInterval(() => {
      if (!document.hidden) onAction(entry.id, 'comments').then(setComments).catch(() => {});
    }, 12000);
    return () => clearInterval(timer);
  }, [commentsOpen, entry.id, entry.published, onAction]);

  if (hidden) return null;
  return <article className="space-y-2.5 border-b border-white/10 py-4 last:border-0" aria-label="Genuine connection activity">
    <div className="flex items-center justify-between gap-2 text-xs text-white/65">
      <time dateTime={entry.date}>{dateFormat.format(new Date(entry.date)).replaceAll('/', '.')}</time>
      <div className="flex items-center gap-2">
        <span>{entry.category}</span>
        <button type="button" aria-label="Activity options" aria-expanded={options} onClick={() => setOptions(!options)}><MoreHorizontal className="size-4" /></button>
      </div>
    </div>
    <p className="break-words text-sm leading-relaxed">
      {entry.own ? 'You' : <Participant person={entry.author} />} connected with <Participant person={entry.peer} />
      {entry.topic ? <> about {entry.topic}.</> : '.'}
    </p>
    <div className="flex items-center gap-3 whitespace-nowrap text-xs">
      <button type="button" aria-label={entry.liked ? 'Unlike' : 'Like'} aria-pressed={entry.liked} disabled={busy || !entry.published}
        className="flex items-center gap-1 disabled:opacity-45" onClick={() => void interact(async () => {
          await onAction(entry.id, entry.liked ? 'unlike' : 'like'); onChanged();
        })}><Heart className={entry.liked ? 'size-4 fill-rose-500 text-rose-500' : 'size-4'} />{entry.likes}</button>
      <button type="button" className="flex items-center gap-1 disabled:opacity-45" aria-expanded={commentsOpen} disabled={busy || !entry.published}
        onClick={() => commentsOpen ? setComments(null) : void interact(async () => setComments(await onAction(entry.id, 'comments')))}>
        <MessageCircle className="size-4" /> Comments
      </button>
      <button type="button" className="flex items-center gap-1 disabled:opacity-45" disabled={busy || !entry.published}
        onClick={() => void interact(share)}><Share2 className="size-4" /> Share Connection</button>
    </div>
    {entry.own && entry.ended && !topics && <button type="button" className="text-xs font-medium text-[var(--accent-secondary)]"
      onClick={() => setTopics(true)}>{entry.published ? 'Manage topics and privacy' : 'Add or review topics'}</button>}
    {entry.own && entry.live && <p role="status" className="activity-live-status flex items-center gap-2 text-xs font-semibold">
      <span className="activity-live-dot" aria-hidden="true" />Conversation in progress
    </p>}
    {topics && <EncounterTopics client={client} entry={entry} onClose={() => setTopics(false)} onChanged={onChanged} />}
    {options && <button type="button" className="text-xs underline" onClick={() => setHidden(true)}>Hide from this view</button>}
    {commentsOpen && <div className="space-y-2 text-sm">
      {comments.map(comment => <div key={comment.id} className="border-l border-white/20 pl-2">
        <strong>{comment.author}</strong><p className="break-words">{comment.body}</p>
        {comment.mine && <button type="button" className="text-xs underline" disabled={busy}
          onClick={() => void interact(async () => setComments(await onAction(entry.id, 'delete_comment', null, comment.id)))}>Delete comment</button>}
      </div>)}
      <form className="flex gap-2" onSubmit={event => {
        event.preventDefault();
        void interact(async () => { setComments(await onAction(entry.id, 'comment', body.trim())); setBody(''); });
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
  const [linkedEntry, setLinkedEntry] = useState(() => {
    const id = new URLSearchParams(window.location.search).get('activity');
    return /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id ?? '') ? id : null;
  });
  const [feed, setFeed] = useState(null);
  const [error, setError] = useState('');
  const [pageCount, setPageCount] = useState(1);
  const [revision, setRevision] = useState(0);
  const onChanged = useCallback(() => setRevision(value => value + 1), []);

  useEffect(() => {
    let active = true;
    let loading = false;
    async function refresh() {
      if (loading || document.hidden) return;
      loading = true;
      try {
        const rows = [];
        let more = !linkedEntry;
        for (let page = 0; page < pageCount && (page === 0 || more); page++) {
          const last = rows.at(-1);
          const { data, error } = await client.rpc('hellow_connection_activity', {
            p_filter: filter, p_entry: linkedEntry, ...(last && { p_before: last.date, p_before_id: last.id }),
          });
          if (error) throw error;
          if (!active) return;
          rows.push(...data);
          more = !linkedEntry && data.length === 10;
        }
        setError('');
        setFeed({ filter, linkedEntry, rows, more, pageCount });
      } catch {
        if (active) setError('Live activity is temporarily unavailable.');
      } finally { loading = false; }
    }
    void refresh();
    const timer = setInterval(refresh, 12000);
    document.addEventListener('visibilitychange', refresh);
    return () => { active = false; clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
  }, [client, filter, linkedEntry, pageCount, revision]);

  const onAction = useCallback(async (id, type, body, comment) => {
    const { data, error } = await client.rpc('hellow_activity_interact', { p_entry: id, p_action: type, p_body: body ?? null, p_comment: comment ?? null });
    if (error) throw error;
    return data;
  }, [client]);
  const current = feed?.filter === filter && feed.linkedEntry === linkedEntry ? feed : null;

  return <section aria-label="Connection Activity" className="space-y-4 px-5 pt-6 pb-36 text-white">
    <h1 className="font-editorial text-3xl">Activity</h1>
    <div aria-label="Filter activity" className="flex flex-wrap gap-1.5">
      {Object.entries(filters).map(([value, label]) => <button type="button" key={value} aria-pressed={filter === value && !linkedEntry}
        className={`rounded-full px-3 py-2 text-xs font-semibold ${filter === value && !linkedEntry ? 'bg-white text-black' : 'wood-glass-pill'}`}
        onClick={() => { setFilter(value); setLinkedEntry(null); setPageCount(1); setError(''); }}>{label}</button>)}
    </div>
    {error && <p role="status" className="text-xs">{error}</p>}
    {!current?.rows.length && !error && <p className="text-sm text-white/75">{current ? linkedEntry ? 'This activity is unavailable.' : 'No activity yet.' : 'Loading activity…'}</p>}
    <div>{current?.rows.map(entry => <ActivityEntry key={entry.id} entry={entry} client={client} onAction={onAction} onChanged={onChanged} />)}</div>
    {current?.more && <button type="button" className="wood-glass-pill rounded-full px-4 py-2 text-sm"
      disabled={current.pageCount !== pageCount} onClick={() => setPageCount(pageCount + 1)}>Load more activity</button>}
  </section>;
}
