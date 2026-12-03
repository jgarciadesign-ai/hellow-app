import { useCallback, useEffect, useRef, useState } from 'react';
import { Cast, X } from 'lucide-react';

export function useLiveConversations(client, memberId, { onStarted, onPoints }) {
  const [rows, setRows] = useState([]);
  const current = useRef([]);
  const callbacks = useRef({ onStarted, onPoints });
  useEffect(() => { callbacks.current = { onStarted, onPoints }; }, [onStarted, onPoints]);
  const action = useCallback(async (peerId, command, share = {}) => {
    const { error } = await client.rpc('hellow_conversation', { p_peer: peerId, p_action: command, ...share });
    if (error) throw error;
  }, [client]);

  const busy = useRef(false);
  const pulsing = useRef(false);
  const refresh = useCallback(async () => {
    if (busy.current || document.hidden) return;
    busy.current = true;
    try {
      const previous = current.current;
      const { data, error } = await client.rpc('list_hellow_conversations');
      if (error) throw error;
      const records = data || [];
      current.current = records;
      setRows(records);
      records.filter(row => row.session_id && !previous.some(item => item.session_id === row.session_id))
        .forEach(row => callbacks.current.onStarted(row));
      if (records.some(row => row.session_id) || previous.some(row => row.session_id)) {
        const { data: balance } = await client.from('profiles').select('points').eq('id', memberId).single();
        if (Number.isInteger(balance?.points)) callbacks.current.onPoints(balance.points);
      }
    } finally {
      busy.current = false;
    }
  }, [client, memberId]);

  useEffect(() => {
    async function update() {
      if (document.hidden || pulsing.current) return;
      pulsing.current = true;
      try {
        for (const row of current.current.filter(row => row.session_id)) {
          await action(row.peer_id, 'pulse').catch(() => {});
        }
        await refresh().catch(() => {});
      } finally {
        pulsing.current = false;
      }
    }
    void update();
    const timer = setInterval(update, 3000);
    document.addEventListener('visibilitychange', update);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', update); };
  }, [action, refresh]);

  return { rows, action: async (...args) => { await action(...args); await refresh().catch(() => {}); } };
}

export function ConversationSteps({ room, onAction, prepareAudio }) {
  const [armed, setArmed] = useState(false);
  const onActionRef = useRef(onAction);
  useEffect(() => { onActionRef.current = onAction; }, [onAction]);
  const canTap = room?.waved && room?.waved_back && !room?.session_id;
  useEffect(() => {
    if (!armed || !canTap || room.tapped) return;
    let sensed = false;
    function motion(event) {
      const { x, y, z } = event.acceleration || {};
      if (sensed || Math.hypot(x || 0, y || 0, z || 0) < 13) return;
      sensed = true;
      setArmed(false);
      void onActionRef.current('tap');
    }
    window.addEventListener('devicemotion', motion);
    return () => window.removeEventListener('devicemotion', motion);
  }, [armed, canTap, room?.tapped]);

  if (room?.session_id) return <p className="rounded-xl red-glass px-3 py-2 text-sm">Connected now</p>;
  if (canTap) return (
    <div className="space-y-2">
      <p className="text-xs text-white/75">Stay within 25 feet. Tap the phones together with motion enabled, or tap Confirm on both screens within 15 seconds.</p>
      {room.tapped ? <p role="status" className="text-sm">Waiting for their tap…</p> : (
        <div className="flex flex-wrap gap-2">
          {'DeviceMotionEvent' in window && <button type="button" className="wood-glass-pill rounded-full px-3 py-2 text-xs" onClick={async () => {
            prepareAudio();
            try {
              if (!DeviceMotionEvent.requestPermission || await DeviceMotionEvent.requestPermission() === 'granted') setArmed(true);
            } catch { setArmed(false); }
          }}>{armed ? 'Listening for phone tap' : 'Enable phone tap'}</button>}
          <button type="button" className="theme-cta-btn rounded-full px-3 py-2 text-xs font-semibold" onClick={() => { prepareAudio(); void onAction('tap'); }}>Confirm tap</button>
        </div>
      )}
    </div>
  );
  return <button type="button" className="theme-cta-btn rounded-full px-4 py-2 text-sm font-semibold" onClick={() => { prepareAudio(); void onAction('wave'); }}>
    {room?.waved_back ? 'Wave back' : room?.waved ? 'Wave again' : 'Send a wave'}
  </button>;
}

function videoEmbed(value) {
  const url = new URL(value);
  const hosts = ['www.youtube.com', 'youtube.com', 'm.youtube.com'];
  const youtubeId = hosts.includes(url.hostname) ? url.searchParams.get('v') || url.pathname.match(/^\/shorts\/([^/]+)/)?.[1]
    : url.hostname === 'youtu.be' ? url.pathname.slice(1) : null;
  if (youtubeId && /^[\w-]{11}$/.test(youtubeId)) return `https://www.youtube-nocookie.com/embed/${youtubeId}`;
  if (['vimeo.com', 'www.vimeo.com'].includes(url.hostname) && /^\/\d+$/.test(url.pathname)) return `https://player.vimeo.com/video${url.pathname}`;
  return null;
}

export function PartyShare({ client, room, peer, onAction, onClose }) {
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [media, setMedia] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    setMedia(null);
    if (room.share_id) client.rpc('hellow_shared_media', { p_id: room.share_id }).then(({ data, error }) => {
      if (!active) return;
      if (error) setError('Could not load the shared media.');
      else setMedia(data);
    });
    return () => { active = false; };
  }, [client, room.share_id]);

  async function share(kind, name, value) {
    setBusy(true);
    setError('');
    try { await onAction('share', { p_kind: kind, p_name: name.slice(0, 180), p_value: value }); }
    catch (reason) { setError(reason.message || 'Could not share this item.'); }
    finally { setBusy(false); }
  }

  const embed = media && room.share_kind === 'link' ? videoEmbed(media) : null;
  return (
    <section role="dialog" aria-label="Party Share" className="apple-glass-strong max-h-full w-full space-y-4 overflow-y-auto no-scrollbar rounded-3xl p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-editorial text-xl"><Cast className="mr-2 inline size-4" />Party Share with {room.display_name}</h3>
        <button type="button" aria-label="Close Party Share" onClick={onClose}><X className="size-5" /></button>
      </div>
      {!room.share_id ? <>
        <label className="block space-y-2 text-sm">Upload a file · up to 1.5 MB
          <input type="file" accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm,audio/mpeg,audio/wav,application/pdf"
            disabled={busy} className="block w-full rounded-xl wood-glass-pill p-2" onChange={event => {
              const file = event.target.files[0];
              if (!file) return;
              if (file.size > 1500000) { setError('Choose a file under 1.5 MB.'); return; }
              const reader = new FileReader();
              reader.onload = () => { void share('file', file.name, reader.result); };
              reader.onerror = () => setError('Could not read this file.');
              reader.readAsDataURL(file);
            }} />
        </label>
        <form className="flex flex-wrap gap-2" onSubmit={event => {
          event.preventDefault();
          try {
            const url = new URL(link.trim());
            if (url.protocol !== 'https:') throw new Error();
            void share('link', url.hostname, url.href);
          } catch { setError('Enter an HTTPS video or web link.'); }
        }}>
          <input aria-label="Video or web link" type="url" required value={link} onChange={event => setLink(event.target.value)} placeholder="Video or web link" className="min-w-0 flex-1 rounded-xl wood-glass-pill p-2 text-base" />
          <button type="submit" disabled={busy} className="theme-cta-btn rounded-xl px-3 text-sm">Share link</button>
        </form>
      </> : <>
        <p className="text-sm">{room.share_name}</p>
        {embed && <iframe title="Shared video" src={embed} allowFullScreen className="aspect-video w-full rounded-xl" />}
        {media?.startsWith('data:image/') && <img src={media} alt={room.share_name} className="max-h-80 w-full rounded-xl object-contain" />}
        {media?.startsWith('data:video/') && <video src={media} controls playsInline className="w-full rounded-xl" />}
        {media?.startsWith('data:application/pdf;') && <object data={media} type="application/pdf" aria-label="Shared PDF" className="h-64 w-full rounded-xl" />}
        {media?.startsWith('data:audio/') && <audio src={media} controls className="w-full" />}
        {media && room.share_kind === 'link' && <a href={media} target="_blank" rel="noreferrer" className="block text-sm underline">Open shared link</a>}
        {media && room.share_kind === 'file' && <a href={media} download={room.share_name} className="block text-sm underline">Download shared file</a>}
        {room.sharing && <button type="button" className="rounded-full red-glass px-3 py-2 text-xs" onClick={() => void onAction('stop_share').catch(reason => setError(reason.message))}>Stop sharing</button>}
      </>}
      {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
      <div className="flex items-center gap-2 text-xs">
        <span className="party-avatar inline-grid size-9 place-items-center overflow-hidden rounded-full border-2 border-[#EF1E5A] bg-[#292543]">
          {peer?.photo ? <img className="size-full object-cover" src={peer.photo} alt="" /> : room.display_name.slice(0, 1)}
        </span>
        {room.display_name}
      </div>
    </section>
  );
}
