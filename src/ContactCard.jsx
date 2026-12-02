import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

function escapeCard(value) {
  return value.replaceAll('\\', '\\\\').replace(/\r?\n/g, '\\n').replaceAll(';', '\\;').replaceAll(',', '\\,');
}

export function contactCardText(profile, fields) {
  const user = profile.profile_details || {};
  const details = [
    ['email', 'EMAIL', user.contact_email], ['phone', 'TEL;TYPE=CELL', user.contact_phone],
    ['business', 'ORG', user.business_name], ['website', 'URL', user.business_website],
    ['address', 'ADR;TYPE=WORK', user.business_address]
  ];
  return [
    'BEGIN:VCARD', 'VERSION:3.0', `FN:${escapeCard(profile.display_name)}`,
    `N:${escapeCard(profile.display_name)};;;;`, `NICKNAME:@${profile.username}`,
    ...details.filter(([id, , value]) => fields[id] && value).map(([id, type, value]) => `${type}:${id === 'address' ? ';;' + escapeCard(value) + ';;;;' : escapeCard(value)}`),
    'END:VCARD'
  ].join('\r\n');
}

export default function ContactCard({ profile, onClose }) {
  const [fields, setFields] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const details = profile.profile_details;
  const options = [
    ['email', 'Email', details?.contact_email], ['phone', 'Phone', details?.contact_phone],
    ['business', 'Business name', details?.business_name], ['website', 'Business website', details?.business_website],
    ['address', 'Business address', details?.business_address]
  ];
  const card = contactCardText(profile, fields);

  useEffect(() => {
    let cancelled = false;
    import('qrcode').then(({ default: qr }) => qr.toDataURL(card, { width: 280, margin: 2 }))
      .then(src => { if (!cancelled) setResult({ card, src }); })
      .catch(() => { if (!cancelled) setError('Could not create the QR code. You can still download your contact card.'); });
    return () => { cancelled = true; };
  }, [card]);

  function download() {
    const url = URL.createObjectURL(new Blob([card], { type: 'text/vcard;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = profile.username + '.vcf';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="absolute inset-0 z-[130] grid place-items-center bg-black/80 p-4" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="contact-heading" className="apple-glass-strong max-h-full w-full max-w-sm space-y-3 overflow-y-auto rounded-3xl p-4" onClick={event => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-2">
          <h2 id="contact-heading" className="text-xl font-semibold">Share contact QR</h2>
          <button type="button" aria-label="Close contact card" onClick={onClose}><X className="size-5" /></button>
        </div>
        <p className="text-xs text-white/75">Your name and @username are always included. Choose any other details to share.</p>
        {options.filter(([, , value]) => value).map(([id, label]) => (
          <label key={id} className="flex gap-2 text-sm">
            <input type="checkbox" checked={!!fields[id]} onChange={event => { setError(''); setFields({ ...fields, [id]: event.target.checked }); }} /> {label}
          </label>
        ))}
        {result?.card === card && <img src={result.src} alt="Contact QR code" className="mx-auto w-40 rounded bg-white" />}
        {error && <p role="alert" className="text-sm">{error}</p>}
        <button type="button" className="theme-cta-btn w-full rounded-lg px-3 py-2 text-sm" onClick={download}>Download contact card</button>
      </section>
    </div>
  );
}
