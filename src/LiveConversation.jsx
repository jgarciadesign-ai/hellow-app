import { useCallback, useEffect, useRef, useState } from 'react';
import { Cast, Hand, X } from 'lucide-react';

export function useLiveConversations(client, memberId, { onStarted, onEnded, onPoints }) {
  const [rows, setRows] = useState([]);
  const current = useRef([]);
  const callbacks = useRef({ onStarted, onEnded, onPoints });
  useEffect(() => { callbacks.current = { onStarted, onEnded, onPoints }; }, [onStarted, onEnded, onPoints]);
  const action = useCallback(async (peerId, command, share = {}) => {
    const { error } = await (command === 'wave'
      ? client.rpc('hellow_public_activity_wave', { p_peer: peerId })
      : client.rpc('hellow_social_action', { p_peer: peerId, p_action: command, ...share }));
    if (error) throw error;
  }, [client]);

  const busy = useRef(false);
  const pulsing = useRef(false);
  const refresh = useCallback(async () => {
    if (busy.current || document.hidden) return;
    busy.current = true;
    try {
      const previous = current.current;
      const { data, error } = await client.rpc('list_hellow_social');
      if (error) throw error;
      const records = data || [];
      current.current = records;
      setRows(records);
      records.filter(row => row.session_id).forEach(row => {
        const before = previous.find(item => item.session_id === row.session_id);
        const joined = before && row.members.find(member => !before.members.some(existing => existing.id === member.id));
        if (!before || joined) callbacks.current.onStarted(joined ? { ...row, display_name: joined.name } : row);
      });
      if (previous.some(row => row.session_id) && !records.some(row => row.session_id)) callbacks.current.onEnded();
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

export function usePhoneShake(rooms, sendShake) {
  const [peerId, setPeerId] = useState(null);
  const [mode, setMode] = useState('manual');
  const send = useRef(sendShake);
  const pending = useRef(false);
  const desktop = !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
    && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  useEffect(() => { send.current = sendShake; }, [sendShake]);

  function arm(id) {
    if (desktop) return;
    setPeerId(id);
    const motion = window.DeviceMotionEvent;
    if (!motion) return;
    try {
      const permission = motion.requestPermission ? motion.requestPermission() : Promise.resolve('granted');
      void permission.then(result => setMode(result === 'granted' ? 'motion' : 'manual')).catch(() => setMode('manual'));
    } catch { setMode('manual'); }
  }

  const room = rooms.find(row => row.peer_id === peerId);
  const waiting = Boolean(room?.waved && room?.waved_back && !room?.session_id && !room?.tapped);
  useEffect(() => {
    if (!waiting || mode !== 'motion') return;
    let previousGravity = null;
    let previousPeak = null;
    let reversals = 0;
    function motion(event) {
      if (pending.current || document.hidden) return;
      const linear = event.acceleration;
      const gravity = event.accelerationIncludingGravity;
      const hasLinear = [linear?.x, linear?.y, linear?.z].some(Number.isFinite);
      const hasGravity = [gravity?.x, gravity?.y, gravity?.z].some(Number.isFinite);
      if (!hasLinear && !hasGravity) return;
      const raw = [gravity?.x || 0, gravity?.y || 0, gravity?.z || 0];
      const acceleration = hasLinear ? [linear.x || 0, linear.y || 0, linear.z || 0]
        : raw.map((value, axis) => value - (previousGravity?.[axis] ?? value));
      previousGravity = raw;
      const magnitude = Math.hypot(...acceleration);
      if (magnitude < (hasLinear ? 7 : 4)) return;
      const now = performance.now();
      if (!previousPeak || now - previousPeak.time > 550) {
        previousPeak = { acceleration, magnitude, time: now };
        reversals = 0;
        return;
      }
      const alignment = previousPeak.acceleration.reduce((sum, value, axis) => sum + value * acceleration[axis], 0)
        / (previousPeak.magnitude * magnitude);
      if (now - previousPeak.time < 55 || alignment > -0.5) return;
      previousPeak = { acceleration, magnitude, time: now };
      if (++reversals < 2) return;
      previousPeak = null;
      reversals = 0;
      pending.current = true;
      void Promise.resolve(send.current(peerId)).finally(() => { pending.current = false; });
    }
    window.addEventListener('devicemotion', motion);
    return () => window.removeEventListener('devicemotion', motion);
  }, [waiting, mode, peerId]);

  return { arm, desktop, listening: id => peerId === id && mode === 'motion' };
}

export const publicActivityDisclosure = "If you connect, your display names and profile photos appear in public HELLOW Activity. Your featured Icebreaker titles appear there when the conversation ends.";

export function ConversationSteps({ room, listening, inviting, onWave, onEnableMotion, onShakeHands, onEnd, mapAction, handshakeFeet }) {
  const [confirming, setConfirming] = useState(false);
  async function confirmHandshake() {
    setConfirming(true);
    try { await onShakeHands(); }
    finally { setConfirming(false); }
  }

  const primary = 'theme-cta-btn inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold';
  let status;
  let action;
  if (room?.session_id) {
    status = 'Connected now';
    action = <button type="button" className="wood-glass-pill min-h-9 rounded-full px-3 text-xs" onClick={onEnd}>End conversation</button>;
  } else if (room?.waved && room?.waved_back) {
    const distance = handshakeFeet ? 'Come within ' + handshakeFeet + ' feet' : 'Move closer';
    status = room.tapped ? 'Handshake confirmed. Waiting for the other person…'
      : onShakeHands ? distance + ', then click Shake hands.'
      : distance + ', then shake your phone.' + (listening ? ' Listening for your shake.' : '');
    if (!room.tapped && onShakeHands) action = <button type="button" disabled={confirming} className={primary}
      onClick={() => void confirmHandshake()}>{confirming ? 'Confirming…' : 'Shake hands'}</button>;
    else if (!room.tapped && !listening) action = <button type="button" className={primary} onClick={onEnableMotion}>Enable shake detection</button>;
  } else {
    if (room?.waved && !room?.waved_back) status = 'Waiting for them to wave back.';
    action = <button type="button" className={primary} onClick={onWave}><Hand className="size-4" aria-hidden="true" />
      {room?.waved_back ? 'Wave back' : room?.waved ? 'Wave again' : inviting ? 'Wave to invite' : 'Send a wave'}</button>;
  }

  return <div className="space-y-2">
    {!room?.session_id && !(room?.waved && room?.waved_back) &&
      <p className="text-xs text-white/75">{publicActivityDisclosure}</p>}
    {status && <p role="status" className="text-sm">{status}</p>}
    {(action || mapAction) && <div className="flex items-center justify-between gap-2">{action || <span />}{mapAction}</div>}
  </div>;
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

export function PartyShare({ client, room, peers, onAction, onClose }) {
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [media, setMedia] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    setMedia(null);
    if (room.share_id) client.rpc('hellow_social_media', { p_id: room.share_id }).then(({ data, error }) => {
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
        <h3 className="font-editorial text-xl"><Cast className="mr-2 inline size-4" />Party Share</h3>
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
      <div className="flex flex-wrap items-center gap-3 text-xs">
        {room.members.map(member => {
          const photo = peers.find(peer => peer.id === member.id)?.photo;
          return <div key={member.id} className="flex items-center gap-1.5">
            <span className="party-avatar inline-grid size-9 place-items-center overflow-hidden rounded-full border-2 border-[#EF1E5A] bg-[#292543]">
              {photo ? <img className="size-full object-cover" src={photo} alt="" /> : member.name.slice(0, 1)}
            </span>
            {member.name}
          </div>;
        })}
      </div>
    </section>
  );
}
