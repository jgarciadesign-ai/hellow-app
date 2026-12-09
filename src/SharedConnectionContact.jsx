import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import ToggleSwitch from './ToggleSwitch.jsx';

const labels = { email: 'Email', phone: 'Phone', business: 'Business name', website: 'Business website', address: 'Business address' };
const profileFields = { email: 'contact_email', phone: 'contact_phone', business: 'business_name', website: 'business_website', address: 'business_address' };

export function ConnectionContactSettings({ client, profile }) {
  const [fields, setFields] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let active = true;
    client.rpc('hellow_contact_sharing').then(({ data, error }) => {
      if (!active) return;
      if (error) setError('Contact sharing preferences could not be loaded.');
      else setFields(data);
    });
    return () => { active = false; };
  }, [client]);

  async function save(field, enabled) {
    setSaving(true);
    setError('');
    try {
      const { data, error } = await client.rpc('hellow_contact_sharing', { p_field: field, p_enabled: enabled });
      if (error) throw error;
      setFields(data);
    } catch { setError('Could not save this sharing preference.'); }
    finally { setSaving(false); }
  }

  return <section aria-label="Connection contact sharing" className="space-y-2">
    <h3 className="text-sm font-semibold">Contact sharing after a Handshake</h3>
    <p className="text-xs text-white/75">Verified connections can see the contact fields you turn on here, including people you’ve already connected with. Turn a field off to revoke access.</p>
    {Object.entries(labels).map(([key, label]) => <ToggleSwitch key={key} label={label} checked={fields?.includes(key) ?? false}
      disabled={!fields || saving || !profile.profile_details?.[profileFields[key]] && !fields.includes(key)}
      onChange={enabled => void save(key, enabled)} />)}
    {error && <p role="alert" className="text-xs">{error}</p>}
  </section>;
}

export default function SharedConnectionContact({ client, peer, onClose }) {
  const [fields, setFields] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    async function refresh() {
      const { data, error } = await client.rpc('hellow_shared_connection_contact', { p_peer: peer.peer_id });
      if (!active) return;
      setError(Boolean(error));
      setFields(error ? null : data);
    }
    void refresh();
    const timer = setInterval(refresh, 8000);
    return () => { active = false; clearInterval(timer); };
  }, [client, peer.peer_id]);

  return <div className="absolute inset-0 z-[130] grid place-items-center bg-black/75 p-4">
    <section role="dialog" aria-modal="true" aria-label="Shared contact" className="apple-glass-strong w-full max-w-sm space-y-3 rounded-3xl p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">{peer.name}</h2>
        <button type="button" aria-label="Close shared contact" onClick={onClose}><X className="size-5" /></button>
      </div>
      {error ? <p role="alert">Could not load shared contact details.</p> : !fields ? <p>Loading shared contact…</p>
        : !Object.keys(fields).length ? <p>No contact details are currently shared.</p>
        : <dl className="space-y-2">{Object.entries(labels).filter(([key]) => fields[key]).map(([key, label]) =>
          <div key={key}><dt className="text-xs text-white/70">{label}</dt><dd className="break-words text-sm">{fields[key]}</dd></div>)}</dl>}
    </section>
  </div>;
}
