import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';

function makeDrafts(sources) {
  const drafts = [];
  const seen = new Set();
  for (const source of sources) {
    const cleaned = source.replace(/https?:\/\/\S+/giu, '').replace(/\s+/gu, ' ').trim();
    const excerpt = cleaned.length > 210 ? cleaned.slice(0, 208).replace(/\s+\S*$/u, '').trim() + '…' : cleaned;
    const words = excerpt.match(/[\p{L}\p{N}][\p{L}\p{N}'’–-]*/gu) || [];
    const key = excerpt.toLowerCase();
    if (words.length < 4 || seen.has(key)) continue;
    seen.add(key);
    drafts.push({
      title: words.slice(0, 6).join(' ') + (words.length > 6 ? '…' : ''),
      prompt: `Ask me about this: “${excerpt}”`
    });
    if (drafts.length === 3) break;
  }
  return drafts;
}

async function linkedInRequest(client, action) {
  const { data } = await client.auth.getSession();
  if (!data.session) throw new Error('Sign in to HELLOW again to import posts.');
  const response = await fetch(`/api/linkedin/${action}`, {
    method: 'POST', headers: { Authorization: `Bearer ${data.session.access_token}` }
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'LinkedIn import is temporarily unavailable.');
  return result;
}

const platforms = ['LinkedIn', 'Instagram', 'Facebook', 'TikTok', 'X (Twitter)'];

export default function SocialIcebreakers({ client, returnFromImport = false, onDraft, showPlatforms = false, manualOnly = false }) {
  const [available, setAvailable] = useState(false);
  const [busy, setBusy] = useState(returnFromImport);
  const [text, setText] = useState('');
  const [drafts, setDrafts] = useState([]);
  const [message, setMessage] = useState('');
  const importRequest = useRef(null);

  useEffect(() => {
    if (!showPlatforms || manualOnly) return;
    const controller = new AbortController();
    fetch('/api/linkedin/status', { signal: controller.signal })
      .then(response => response.ok ? response.json() : {})
      .then(result => setAvailable(result.configured === true))
      .catch(() => {});
    return () => controller.abort();
  }, [showPlatforms, manualOnly]);

  useEffect(() => {
    if (!returnFromImport || !new URLSearchParams(window.location.search).has('socialImport')) return;
    let active = true;
    importRequest.current ||= linkedInRequest(client, 'result');
    importRequest.current.then(({ posts }) => {
      if (!active) return;
      const next = makeDrafts(posts);
      setDrafts(next);
      if (!next.length) setMessage('No recent public LinkedIn posts with enough text were found.');
    }).catch(error => {
      if (active) setMessage(error.message);
    }).finally(() => {
      if (!active) return;
      const url = new URL(window.location.href);
      url.searchParams.delete('socialImport');
      window.history.replaceState(window.history.state, '', url);
      setBusy(false);
    });
    return () => { active = false; };
  }, [client, returnFromImport]);

  async function startImport() {
    setBusy(true);
    setMessage('');
    try {
      const { url } = await linkedInRequest(client, 'start');
      window.location.assign(url);
    } catch (error) {
      setMessage(error.message);
      setBusy(false);
    }
  }

  if (showPlatforms) {
    return (
      <section aria-labelledby="connect-platforms-heading" className="wood-glass-pill space-y-2 rounded-2xl p-3.5">
        <h4 id="connect-platforms-heading" className="text-sm font-semibold">Connect Platforms</h4>
        <ul className="space-y-1">
          {platforms.map(platform => (
            <li key={platform} className="flex min-h-9 items-center justify-between gap-2 px-1 text-xs">
              <span className="font-medium">{platform}</span>
              {platform === 'LinkedIn' && available ? (
                <button type="button" disabled={busy} onClick={startImport}
                  className="theme-cta-btn rounded-full px-3 py-1.5 font-semibold disabled:opacity-60">
                  {busy ? 'Opening LinkedIn…' : 'Import public posts'}
                </button>
              ) : <span className="text-white/65">Import unavailable</span>}
            </li>
          ))}
        </ul>
        {message && <p role="status" className="text-xs text-white/85">{message}</p>}
      </section>
    );
  }

  return (
    <section aria-label="Icebreakers from your posts" className="wood-glass-pill space-y-3 rounded-2xl p-3.5">
      <h4 className="flex items-center gap-1.5 text-sm font-semibold"><Sparkles aria-hidden="true" className="size-4 text-[var(--accent-secondary)]" /> Icebreakers from your posts</h4>
      {busy && <p role="status" className="text-xs">Importing your public posts…</p>}
      <label className="block space-y-1.5 text-xs text-white/85">
        <span>Paste text from your public bio or posts. Use a blank line between posts.</span>
        <textarea rows={3} maxLength={6000} value={text} onChange={event => setText(event.target.value)}
          className="wood-glass-pill w-full rounded-2xl px-3 py-2 text-xs" />
      </label>
      <button type="button" disabled={!text.trim()} onClick={() => {
        const next = makeDrafts(text.split(/\n\s*\n/u));
        setDrafts(next);
        setMessage(next.length ? '' : 'Add at least four words from your bio or post.');
        if (next.length) setText('');
      }} className="wood-glass-pill-inner rounded-full px-3 py-2 text-xs font-semibold disabled:opacity-50">Suggest icebreakers</button>
      {message && <p role="status" className="text-xs text-white/85">{message}</p>}
      {drafts.length > 0 && <div className="space-y-2">
        <p className="text-xs text-white/75">Choose a suggestion to edit before saving.</p>
        {drafts.map(draft => <button key={draft.prompt} type="button" onClick={() => onDraft(draft)}
          className="wood-glass-pill-inner block w-full rounded-xl px-3 py-2 text-left text-xs">
          <strong className="block">{draft.title}</strong>
          <span className="text-white/80">{draft.prompt}</span>
        </button>)}
      </div>}
    </section>
  );
}
