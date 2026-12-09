import IcebreakerCover from './IcebreakerCover.jsx';
import React, { useEffect, useState } from 'react';
import ToggleSwitch from './ToggleSwitch.jsx';

function ActivitySharing({ client, row, cards, onClose, onChanged }) {
  const [draft, setDraft] = useState(undefined);
  const [included, setIncluded] = useState(() => cards.map(card => card.id));
  const [privateIdentity, setPrivateIdentity] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    client.rpc('hellow_activity_draft', { p_encounter: row.id }).then(({ data, error }) => {
      if (!active) return;
      if (error) setError('Could not load Activity sharing.');
      else setDraft(data);
    });
    return () => { active = false; };
  }, [client, row.id]);

  async function update(action) {
    setBusy(true);
    setError('');
    try {
      const { data, error } = action === 'propose'
        ? await client.rpc('hellow_propose_icebreaker_activity', { p_encounter: row.id, p_cards: included, p_private: privateIdentity })
        : await client.rpc('hellow_activity_draft', {
          p_encounter: row.id, p_action: action, p_private: privateIdentity,
          p_topic: draft?.topic ?? null, p_expected_private: draft?.authorPrivate ?? null,
        });
      if (error) throw error;
      setDraft(data);
      onChanged();
    } catch (error) {
      setError(error.message || 'Could not update Activity sharing.');
    } finally { setBusy(false); }
  }

  return <div className="space-y-2 border-t border-white/15 pt-2 text-sm">
    <div className="flex items-center justify-between gap-2">
      <h3 className="font-semibold">Activity sharing</h3>
      <button type="button" className="text-xs underline" disabled={busy} onClick={onClose}>Close sharing</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {draft === undefined && !error && <p>Loading sharing options…</p>}
    {draft && <>
      <p className="break-words">{draft.topic}</p>
      <p className="text-xs text-white/75">{draft.published ? (draft.private ? 'Published · Private connection' : 'Published · Both names visible')
        : draft.mine ? 'Waiting for the other person to approve.' : 'Review the topic before approving publication.'}</p>
      {!draft.published && !draft.mine && <>
        {draft.authorPrivate ? <p className="text-xs">The author requested that your identity stay private.</p>
          : <ToggleSwitch label="Keep my identity private" checked={privateIdentity} onChange={setPrivateIdentity} disabled={busy} />}
        <button type="button" className="theme-cta-btn rounded-full px-3 py-2 text-xs" disabled={busy} onClick={() => void update('approve')}>Approve and publish</button>
      </>}
      <button type="button" className="block text-xs underline" disabled={busy} onClick={() => void update('withdraw')}>
        {draft.published ? 'Remove from Activity' : draft.mine ? 'Withdraw proposal' : 'Decline proposal'}
      </button>
    </>}
    {draft === null && (cards.length ? <form className="space-y-2" onSubmit={event => {
      event.preventDefault();
      if (included.length) void update('propose');
    }}>
      <p>Choose the titles you want to share.</p>
      {cards.map(card => <button key={card.id} type="button" aria-pressed={included.includes(card.id)}
        className={`mr-1 rounded-full border px-3 py-1 text-xs ${included.includes(card.id) ? 'border-rose-500' : 'border-white/20'}`}
        onClick={() => setIncluded(ids => ids.includes(card.id) ? ids.filter(id => id !== card.id) : [...ids, card.id])}>{card.title}</button>)}
      <ToggleSwitch label="Keep the other person’s identity private" checked={privateIdentity} onChange={setPrivateIdentity} disabled={busy} />
      <p className="text-xs text-white/75">Leave out any titles that would identify a private participant.</p>
      <button className="theme-cta-btn rounded-full px-3 py-2 text-xs" disabled={busy || !included.length}>Send for approval</button>
    </form> : <p className="text-xs">Save the Icebreakers you discussed to share them in Activity.</p>)}

  </div>;
}


export default function EncounterTopics({ client, entry, onChanged, onClose }) {
  const [record, setRecord] = useState(null);
  const [chosen, setChosen] = useState([]);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    let active = true;
    client.rpc('hellow_encounter_icebreakers', { p_encounter: entry.id }).then(({ data, error }) => {
      if (!active) return;
      if (error || !data) { setError('Could not load conversation Icebreakers.'); return; }
      setRecord(data);
      setEditing(!data.saved.length);
      const initial = data.saved.length ? data.saved.map(card => card.id) : data.suggested ?? [];
      setChosen(initial.filter(id => data.cards.some(card => card.id === id)));
    });
    return () => { active = false; };
  }, [client, entry.id]);

  async function save(event) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const { data, error } = await client.rpc('hellow_collect_icebreakers', { p_encounter: entry.id, p_cards: chosen });
      if (error) throw error;
      setRecord(previous => ({ ...previous, saved: data }));
      setEditing(false);
      onChanged();
    } catch (error) { setError(error.message); }
    finally { setPending(false); }
  }

  return <section aria-label="Conversation topics" className="space-y-3 border-t border-white/10 pt-3">
    {error && <p role="alert" className="text-xs">{error}</p>}
    {!record && !error && <p className="text-xs">Loading Icebreakers…</p>}
    {record && editing && <form onSubmit={save} className="space-y-2">
      {[true, false].map(mine => <div key={String(mine)} className="space-y-1">
        <h3 className="text-sm font-semibold">{mine ? 'My Icebreakers' : 'Their Icebreakers'}</h3>
        {!record.cards.some(card => card.mine === mine) && <p className="text-xs text-white/70">No Icebreakers available.</p>}
        {record.cards.filter(card => card.mine === mine).map(card => <button key={card.id} type="button"
          className={`wood-glass-pill block w-full rounded-xl border p-2 text-left text-xs ${chosen.includes(card.id) ? 'border-rose-500' : 'border-white/15'}`}
          aria-pressed={chosen.includes(card.id)} disabled={pending || !chosen.includes(card.id) && chosen.length >= 5}
          onClick={() => setChosen(ids => ids.includes(card.id) ? ids.filter(id => id !== card.id) : [...ids, card.id])}>
          {card.media ? <IcebreakerCover media={card.media} title={card.title} /> : card.title}
        </button>)}
      </div>)}
      <button disabled={pending || !chosen.length} className="theme-cta-btn rounded-full px-3 py-1.5 text-xs">Save topics</button>
    </form>}
    {record && <>
      {!editing && <button type="button" className="text-xs underline" onClick={() => setEditing(true)}>Edit selected Icebreakers</button>}
      <ActivitySharing key={record.saved.map(card => card.id).join(',')} client={client} row={entry} cards={record.saved}
        onClose={onClose} onChanged={onChanged} />
    </>}
  </section>;
}
