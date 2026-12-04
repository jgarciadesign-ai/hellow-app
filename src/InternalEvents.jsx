import React, { useCallback, useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';

export const interests = [
  ['Arts & Cinema', '🎬'], ['Coffee & Culinary', '☕'], ['Nature & Outdoors', '🌲'],
  ['Sports & Fitness', '🏃'], ['Live Music', '🎵'], ['Community & Crafts', '🏺'],
  ['Charity', '🤝'], ['Networking', '🤝']
];

const field = 'wood-glass-pill w-full rounded-xl px-3 py-2 text-sm';
const pill = 'wood-glass-pill rounded-full px-3 py-2 text-xs font-semibold';
const primary = 'theme-cta-btn rounded-full px-4 py-2 text-xs font-semibold';
const consent = 'I confirm that I own the designated property or have permission from the property owner or venue operator. I grant HELLOW permission to place virtual rewards within the approved area during this event.';

export function useInterests(client) {
  const [selected, setSelected] = useState([]);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let active = true;
    client.rpc('hellow_my_interests').then(({ data }) => { if (active && data) setSelected(data); });
    return () => { active = false; };
  }, [client]);

  async function toggle(name, notify) {
    setSaving(true);
    try {
      const next = selected.includes(name) ? selected.filter(item => item !== name) : [...selected, name];
      const { data, error } = await client.rpc('hellow_my_interests', { p_interests: next });
      if (error) notify(error.message);
      else setSelected(data || []);
    } finally {
      setSaving(false);
    }
  }
  return { selected, saving, toggle };
}

export function InterestPicker({ preferences, notify }) {
  return <fieldset className="space-y-2">
    <legend className="text-xs font-semibold text-white/80">Interests</legend>
    <div className="flex flex-wrap gap-1.5">
      {interests.map(([name, emoji]) => <button key={name} type="button" disabled={preferences.saving}
        aria-pressed={preferences.selected.includes(name)}
        className={preferences.selected.includes(name) ? primary : pill}
        onClick={() => void preferences.toggle(name, notify)}>{emoji} {name}</button>)}
    </div>
  </fieldset>;
}

function localTime(value) {
  if (!value) return '';
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

function EventEditor({ event, host, onClose, onSave }) {
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [zone, setZone] = useState(Boolean(event?.boundary));
  const [error, setError] = useState('');
  function review(formEvent) {
    formEvent.preventDefault();
    const data = new FormData(formEvent.currentTarget);
    try {
      const detail = Object.fromEntries(data);
      detail.starts_at = new Date(detail.starts_at).toISOString();
      detail.ends_at = new Date(detail.ends_at).toISOString();
      if (detail.starts_at >= detail.ends_at || Date.parse(detail.ends_at) <= Date.now()) {
        throw new Error('Enter a future end time after the start time.');
      }
      detail.private_event = detail.visibility === 'private';
      detail.boundary = zone ? JSON.parse(detail.boundary) : null;
      detail.exclusions = zone && detail.exclusions.trim() ? JSON.parse(detail.exclusions) : null;
      detail.consent = zone && data.has('consent');
      setError('');
      setPreview(detail);
    } catch (failure) {
      setError(failure instanceof SyntaxError ? 'Enter a GeoJSON polygon for each event area.' : failure.message);
    }
  }
  async function publish() {
    setBusy(true);
    try {
      await onSave(preview);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return <section role="dialog" aria-modal="true" aria-label="Host an Event"
    className="absolute inset-0 z-[116] flex items-center justify-center bg-black/75 p-5 pb-24">
    <div className="apple-glass-strong max-h-full w-full space-y-3 overflow-y-auto no-scrollbar rounded-[30px] p-5">
      <div className="flex justify-between"><h3 className="font-editorial text-xl">{preview ? 'Review event' : event ? 'Edit event' : 'Host an Event'}</h3>
        <button type="button" className={pill} aria-label="Close event editor" onClick={onClose}><X className="size-4" /></button></div>
      <form hidden={Boolean(preview)} onSubmit={review} className="space-y-3 text-xs">
        <label className="block">Event name<input className={field} name="title" defaultValue={event?.title} required maxLength={120} /></label>
        <label className="block">Host or organization<input className={field} name="host_name" defaultValue={event?.host_name || host} required maxLength={120} /></label>
        <label className="block">Category<select className={field} name="category" defaultValue={event?.category || 'Networking'}>
          {interests.map(([name]) => <option key={name}>{name}</option>)}
        </select></label>
        <label className="block">Description<textarea className={field} name="description" defaultValue={event?.description} maxLength={3000} /></label>
        <label className="block">Event location<input className={field} name="location" defaultValue={event?.location} required maxLength={300} /></label>
        <label className="block">Start date and time<input className={field} name="starts_at" type="datetime-local" defaultValue={localTime(event?.starts_at)} required /></label>
        <label className="block">End date and time<input className={field} name="ends_at" type="datetime-local" defaultValue={localTime(event?.ends_at)} required /></label>
        <label className="block">Admission<select className={field} name="admission"><option value="free">Free</option><option disabled>Paid — unavailable</option></select></label>
        <label className="block">Visibility<select className={field} name="visibility" defaultValue={event?.private_event ? 'private' : 'public'}>
          <option value="public">Public</option><option value="private">Invited members only</option>
        </select></label>
        <label className="flex items-start gap-2"><input type="checkbox" checked={zone} onChange={e => setZone(e.target.checked)} />Authorize Signal reward placement</label>
        {zone && <>
          <label className="block">Event area<select className={field} name="area_kind" defaultValue={event?.area_kind || 'outdoor'}>
            <option value="outdoor">Outdoor</option><option value="indoor">Indoor</option><option value="mixed">Indoor and outdoor</option>
          </select></label>
          <label className="block">Authorized boundary (GeoJSON polygon)<textarea className={field} name="boundary" defaultValue={event?.boundary && JSON.stringify(event.boundary)} required /></label>
          <label className="block">Restricted areas (optional GeoJSON)<textarea className={field} name="exclusions" defaultValue={event?.exclusions && JSON.stringify(event.exclusions)} /></label>
          <label className="flex items-start gap-2"><input type="checkbox" name="consent" required />{consent}</label>
        </>}
        <button type="submit" className={primary}>Review event</button>
      </form>
      {preview && <div className="space-y-3 text-sm">
        <h4 className="font-editorial text-xl">{preview.title}</h4>
        <p>{preview.host_name} · {preview.category}</p>
        <p className="whitespace-pre-wrap">{preview.description}</p>
        <p>{preview.location}</p>
        <p>{new Date(preview.starts_at).toLocaleString()} – {new Date(preview.ends_at).toLocaleString()}</p>
        <p>Free admission · {preview.private_event ? 'Invited members only' : 'Public'}</p>
        {preview.consent && <p>Signal placement authorized for the provided area.</p>}
        <div className="flex gap-2">
          <button type="button" className={pill} disabled={busy} onClick={() => setPreview(null)}>Edit details</button>
          <button type="button" className={primary} disabled={busy} onClick={() => void publish()}>{event ? 'Save changes' : 'Publish event'}</button>
        </div>
      </div>}
      {error && <p role="alert" className="text-xs text-white/80">{error}</p>}
    </div>
  </section>;
}

export default function InternalEvents({ client, profile, preferences, notify }) {
  const [events, setEvents] = useState([]);
  const [selected, setSelected] = useState(null);
  const [editor, setEditor] = useState(null);
  const [filters, setFilters] = useState(false);
  const [onlyInterests, setOnlyInterests] = useState(false);
  const [guest, setGuest] = useState('');
  const [attendees, setAttendees] = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [readError, setReadError] = useState(false);
  const reload = useCallback(async () => {
    const { data, error } = await client.rpc('hellow_internal_events');
    setReadError(Boolean(error));
    if (data) setEvents(data);
  }, [client]);
  useEffect(() => {
    void reload();
    const timer = setInterval(reload, 30000);
    return () => clearInterval(timer);
  }, [reload]);

  const active = events.filter(e => !e.canceled_at && Date.parse(e.ends_at) > Date.now());
  const visible = active.filter(e => e.organizer || !onlyInterests || preferences.selected.includes(e.category));
  const detail = events.find(e => e.id === selected && !e.canceled_at && Date.parse(e.ends_at) > Date.now());
  async function action(command) {
    setBusy(true);
    try {
      const { error } = await client.rpc('hellow_internal_event_action', {
        p_id: detail.id, p_action: command, p_username: guest.trim() || null
      });
      if (error) notify(error.message);
      else {
        await reload();
        if (command === 'cancel') setSelected(null);
        if (command === 'allow' || command === 'remove') notify('Attendee access updated.');
      }
    } finally { setBusy(false); }
  }
  async function loadAttendees() {
    const { data, error } = await client.rpc('hellow_event_attendees', { p_id: detail.id });
    if (error) notify(error.message);
    else setAttendees(data || []);
  }

  return <div className="flex min-h-full flex-col space-y-4">
    <div className="flex items-center justify-between gap-2">
      <h2 className="font-editorial text-2xl">Local Events</h2>
      <button type="button" className={pill} aria-expanded={filters} onClick={() => setFilters(!filters)}>Interests</button>
    </div>
    {filters && <div className="apple-glass-strong space-y-3 rounded-2xl p-3.5">
      <InterestPicker preferences={preferences} notify={notify} />
      <label className="flex gap-2 text-xs"><input type="checkbox" checked={onlyInterests} onChange={e => setOnlyInterests(e.target.checked)} />Show my interests only</label>
    </div>}
    {readError && <p role="status" className="text-xs text-white/70">Events are temporarily unavailable.</p>}
    {!readError && onlyInterests && active.length > 0 && !visible.length && <p className="text-xs text-white/70">No upcoming events match your interests.</p>}
    <div className="space-y-3.5">
      {visible.map(event => <button key={event.id} type="button" onClick={() => { setSelected(event.id); setGuest(''); setAttendees(null); setConfirmCancel(false); }}
        className="apple-glass-strong block w-full space-y-1 rounded-[28px] border border-white/15 p-4 text-left">
        <span className="text-[10px] font-semibold uppercase text-[var(--accent-secondary)]">{event.category}</span>
        <h3 className="font-editorial text-lg">{event.title}</h3>
        <p className="text-xs text-white/80">{new Date(event.starts_at).toLocaleString()} · {event.attendee_count} going</p>
        <p className="text-xs text-white/70">{event.location}</p>
      </button>)}
    </div>
    <div className="mt-auto flex justify-center pb-5 pt-8">
      <button type="button" onClick={() => setEditor({})}
        className="theme-cta-btn first-icebreaker-cta flex items-center gap-1 rounded-full px-7 py-3 text-sm font-bold"><Plus className="size-4" />Host an Event</button>
    </div>
    {detail && !editor && <div className="absolute inset-0 z-[115] flex items-center justify-center bg-black/75 p-5 pb-24">
      <section role="dialog" aria-modal="true" aria-label={detail.title}
        className="apple-glass-strong max-h-full w-full space-y-3 overflow-y-auto no-scrollbar rounded-[30px] p-5 text-sm">
        <div className="flex justify-between"><h3 className="font-editorial text-xl">{detail.title}</h3>
          <button type="button" aria-label="Close event" className={pill} onClick={() => setSelected(null)}><X className="size-4" /></button></div>
        <p>{detail.host_name} · {detail.category}</p><p className="whitespace-pre-wrap">{detail.description}</p>
        <p>{detail.location}</p><p>{new Date(detail.starts_at).toLocaleString()} – {new Date(detail.ends_at).toLocaleString()}</p>
        <p>Free admission · {detail.attendee_count} going</p>
        <button type="button" disabled={busy} className={primary} onClick={() => void action(detail.registered ? 'leave' : 'register')}>{detail.registered ? 'Cancel RSVP' : 'Register to attend'}</button>
        {detail.organizer && <div className="space-y-2 border-t border-white/15 pt-3">
          <div className="flex flex-wrap gap-2">
            <button type="button" className={pill} onClick={() => setEditor(detail)}>Edit event</button>
            <button type="button" className={pill} onClick={() => void loadAttendees()}>View attendees</button>
            {detail.boundary && <button type="button" className={pill} disabled={busy} onClick={() => void action('revoke')}>Revoke reward placement</button>}
            <button type="button" className={pill} onClick={() => setConfirmCancel(true)}>Cancel event</button>
          </div>
          {confirmCancel && <button type="button" className={primary} disabled={busy} onClick={() => void action('cancel')}>Confirm cancellation</button>}
          {attendees && <ul className="text-xs">{attendees.length ? attendees.map(person => <li key={person.username}>{person.display_name} (@{person.username})</li>) : <li>No registrations yet.</li>}</ul>}
          {detail.private_event && <div className="space-y-2">
            <input aria-label="Attendee username" className={field} placeholder="@username" value={guest} onChange={event => setGuest(event.target.value)} />
            <div className="flex gap-2">
              <button type="button" className={pill} disabled={busy || !guest.trim()} onClick={() => void action('allow')}>Allow attendee</button>
              <button type="button" className={pill} disabled={busy || !guest.trim()} onClick={() => void action('remove')}>Remove access</button>
            </div>
          </div>}
        </div>}
      </section>
    </div>}
    {editor && <EventEditor event={editor.id ? editor : null} host={profile.display_name} onClose={() => setEditor(null)}
      onSave={async event => {
        const { error } = await client.rpc('hellow_save_internal_event', { p_id: editor.id || null, p_event: event });
        if (error) throw new Error(error.message);
        await reload();
        setEditor(null);
      }} />}
  </div>;
}
