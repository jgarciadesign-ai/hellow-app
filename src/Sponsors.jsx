import React, { useEffect, useState } from 'react';
import { Hand, X } from 'lucide-react';

export function useSponsors(client, enabled) {
  const [sponsors, setSponsors] = useState([]);
  useEffect(() => {
    if (!enabled) { setSponsors([]); return; }
    let active = true;
    async function refresh() {
      const { data } = await client.rpc('hellow_nearby_sponsors');
      if (active) setSponsors(data || []);
    }
    void refresh();
    const timer = setInterval(refresh, 12000);
    return () => { active = false; clearInterval(timer); };
  }, [client, enabled]);
  return sponsors;
}

export function SponsorMarker({ sponsor, style, onOpen, track }) {
  const marker = React.useRef(null);
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.intersectionRatio > 0.6)) {
        track(sponsor.id, 'marker');
        observer.disconnect();
      }
    }, { threshold: 0.6 });
    if (marker.current) observer.observe(marker.current);
    return () => observer.disconnect();
  }, [sponsor.id, track]);
  return <button ref={marker} type="button" aria-label={`Sponsor ${sponsor.character_name}`}
    onClick={event => { event.stopPropagation(); onOpen(sponsor); }} style={style}
    className="pointer-events-auto absolute z-[45] -translate-x-1/2 -translate-y-full flex flex-col items-center">
    <img src={sponsor.portrait_url} alt="" className="size-10 rounded-full border-2 border-[#a69afa] object-cover shadow-lg" />
    <span className="rounded-full border border-white/20 bg-black/85 px-2 py-0.5 text-[9px] font-semibold">Sponsored</span>
  </button>;
}

export function NearbyProfileFrame({ image, name, tag, subtitle, label, badges, dark = false, onClose, children }) {
  return <div onClick={onClose} className="absolute inset-0 z-[116] flex items-center justify-center bg-black/75 p-5 pb-24">
    <section role="dialog" aria-label={label} onClick={event => event.stopPropagation()}
      className={`apple-glass-strong max-h-full w-full overflow-y-auto no-scrollbar rounded-3xl ${dark ? 'bg-[#0c0d14]/85' : ''}`}>
      <div className="relative h-60">
        <div className="absolute inset-x-0 top-0 h-[calc(100%+1.75rem)] overflow-hidden [mask-image:linear-gradient(to_bottom,black_0%,black_67%,transparent_100%)]">
          {image}
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/45 to-transparent" />
        {badges && <div className="absolute left-4 right-16 top-4 flex flex-wrap items-start gap-1.5">{badges}</div>}
        <div className="absolute inset-x-4 bottom-4">
          <p className="text-xs font-semibold text-[var(--accent-secondary)]">{tag}</p>
          <h2 className="font-editorial text-3xl">{name}</h2>
          <p className="text-sm text-white/75">{subtitle}</p>
        </div>
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-end p-3">
          <button type="button" aria-label={dark ? 'Close sponsored profile' : 'Close nearby profile'}
            className="pointer-events-auto grid size-11 place-items-center rounded-full border border-white/35 bg-black/55 text-white backdrop-blur-md" onClick={onClose}><X className="size-5" /></button>
        </div>
      </div>
      <div className="relative space-y-3 p-4">{children}</div>
    </section>
  </div>;
}

export function SponsorProfile({ sponsor, track, onClose }) {
  const [reply, setReply] = useState('');
  function respond(next, action) {
    track(sponsor.id, action);
    setReply(next);
  }
  return <NearbyProfileFrame dark label={`Sponsored profile of ${sponsor.character_name}`}
    image={<img src={sponsor.portrait_url} alt={sponsor.character_name} className="absolute inset-0 size-full object-cover object-top" />}
    name={sponsor.character_name} tag={sponsor.brand_tag} subtitle={`${sponsor.brand_name} · Test advertisement`} onClose={onClose}>
    <div className="wood-glass-pill space-y-1 rounded-2xl bg-black/40 p-3">
      <p className="text-xs font-semibold text-[var(--accent-secondary)]"><span aria-hidden="true">{sponsor.brand_logo} </span>Sponsored</p>
      <p className="text-sm">{sponsor.pitch}</p>
      <p className="text-[11px] text-white/65">Virtual representative</p>
    </div>
    {reply ? <div role="region" aria-label="Sponsored conversation" className="wood-glass-pill space-y-2 rounded-2xl p-3 text-sm">
      <p aria-live="polite">{reply}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="wood-glass-pill rounded-full px-3 py-2 text-xs" onClick={() => respond(sponsor.description, 'reply')}>Tell me more</button>
        {sponsor.offer_title && <button type="button" className="wood-glass-pill rounded-full px-3 py-2 text-xs"
          onClick={() => respond([sponsor.offer_title, sponsor.offer_code].filter(Boolean).join(' · '), 'offer')}>Show me the offer</button>}
        <button type="button" className="wood-glass-pill rounded-full px-3 py-2 text-xs" onClick={onClose}>Not interested</button>
      </div>
    </div> : <button type="button" className="theme-cta-btn flex w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-xs font-semibold"
      onClick={() => respond(sponsor.greeting, 'wave')}><Hand className="size-4" />Send a wave</button>}
  </NearbyProfileFrame>;
}
