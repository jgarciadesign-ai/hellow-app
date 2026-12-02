import { useRef, useState } from 'react';
import { User, X } from 'lucide-react';
import { profileInput, wordCount } from './profileForm.js';
import { preparePortrait } from './profilePortrait.js';

const defaultCrop = { zoom: 1.05, x: 50, y: 18 };
const inputClass = 'mt-1 w-full rounded-xl border border-white/25 bg-white/5 px-3 py-2.5 text-base text-white focus-visible:outline-2';
const embeddedInput = 'mt-1 w-full rounded-full wood-glass-pill px-3.5 py-2.5 text-base text-white focus-visible:outline-2 focus-visible:outline-offset-2';

function Field({ label, embedded, ...props }) {
  return (
    <label className={embedded ? 'block text-[11px] font-semibold uppercase tracking-wide text-white/80' : 'block text-sm'}>
      {label}
      <input className={embedded ? embeddedInput : inputClass} {...props} />
    </label>
  );
}

function PhotoCrop({ avatar, crop, setCrop }) {
  return (
    <div className="wood-glass-pill space-y-3 rounded-2xl p-3">
      <div className="mx-auto aspect-square w-full max-w-36 overflow-hidden rounded-xl bg-black/30">
        <img src={avatar} alt="Square crop preview" className="h-full w-full object-cover" style={{
          objectPosition: `${crop.x}% ${crop.y}%`, transform: `scale(${crop.zoom})`,
          transformOrigin: `${crop.x}% ${crop.y}%`
        }} />
      </div>
      {[['zoom', 'Zoom', 1, 2.2, .05], ['x', 'Horizontal framing', 0, 100, 1], ['y', 'Vertical framing', 0, 100, 1]]
        .map(([key, label, min, max, step]) => (
          <label key={key} className="block text-xs">
            {label}
            <input type="range" min={min} max={max} step={step} className="block w-full accent-[var(--accent-primary)]" value={crop[key]} onChange={event => setCrop({ ...crop, [key]: Number(event.target.value) })} />
          </label>
        ))}
    </div>
  );
}

export default function ProfileSetup({ profile, onSave, onCancel, onSignOut, onManageAccount, embedded = false }) {
  const existing = profile.profile_details;
  const [avatar, setAvatar] = useState(profile.avatar_url);
  const [crop, setCrop] = useState(profile.avatar_crop || defaultCrop);
  const [cropOpen, setCropOpen] = useState(false);
  const [title, setTitle] = useState(profile.profession || '');
  const [error, setError] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const photoRequest = useRef(0);
  const photoInput = useRef(null);

  async function selectPhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';
    const request = ++photoRequest.current;
    setChecking(true);
    setPhotoError('');
    try {
      const photo = await preparePortrait(file);
      if (photoRequest.current === request) {
        setAvatar(photo);
        setCrop(defaultCrop);
      }
    } catch (reason) {
      if (photoRequest.current === request) setPhotoError(reason.message);
    } finally {
      if (photoRequest.current === request) setChecking(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (busy || checking) return;
    setError('');
    setBusy(true);
    try {
      await onSave(profileInput(new FormData(event.currentTarget), avatar), embedded ? crop : null);
    } catch (reason) {
      setError(reason.code === '23505' ? 'That username is taken. Try another.' : reason.message || 'Could not save your profile.');
    } finally {
      setBusy(false);
    }
  }

  const fields = (
    <>
      {embedded && (
        <div className="flex items-center gap-3">
          <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/20 bg-black/25">
            {avatar ? <img src={avatar} alt="Your profile photo" className="h-full w-full object-cover" style={{ objectPosition: `${crop.x}% ${crop.y}%`, transform: `scale(${crop.zoom})`, transformOrigin: `${crop.x}% ${crop.y}%` }} /> : <User aria-hidden="true" className="h-6 w-6 text-[var(--accent-secondary)]" />}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => photoInput.current?.click()} className="wood-glass-pill rounded-full px-3 py-1.5 text-xs font-semibold">Change Photo</button>
            <button type="button" disabled={!avatar} aria-expanded={cropOpen} onClick={() => setCropOpen(value => !value)} className="wood-glass-pill rounded-full px-3 py-1.5 text-xs font-semibold disabled:opacity-45">Crop 1:1</button>
          </div>
          <input ref={photoInput} aria-label="Profile photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={selectPhoto} className="hidden" />
        </div>
      )}
      {embedded && cropOpen && avatar && <PhotoCrop avatar={avatar} crop={crop} setCrop={setCrop} />}
      <Field embedded={embedded} label={existing ? "Username · locked" : "Username"} name="username" readOnly={Boolean(existing)} required maxLength={25} autoComplete="username" autoCapitalize="none" placeholder="@member" defaultValue={existing ? '@' + profile.username : ''} />
      {!existing && <p className="text-xs text-white/70">Choose carefully. Your @username is permanent after you save it.</p>}
      <Field embedded={embedded} label="Preferred name" name="displayName" required maxLength={80} autoComplete="nickname" defaultValue={profile.display_name === 'HELLOW member' ? '' : profile.display_name} />
      <Field embedded={embedded} label={`Professional title (${wordCount(title)}/5 words)`} name="profession" maxLength={80} value={title} onChange={event => setTitle(event.target.value)} />
      {!embedded && (
        <label className="block text-sm">
          Profile photo
          <input className={inputClass} type="file" accept="image/jpeg,image/png,image/webp" onChange={selectPhoto} aria-describedby="photo-help" />
        </label>
      )}
      <p id="photo-help" className="text-xs text-white/70">Use a clear professional photo of just yourself.</p>
      {checking && <p role="status">Checking your photo…</p>}
      {photoError && <p role="alert">{photoError}</p>}
      {!embedded && avatar && <img src={avatar} alt="Your profile photo" className="h-20 w-20 rounded-2xl object-cover" />}
      <fieldset className="min-w-0 space-y-3 border-t border-white/15 pt-3">
        <legend className="px-1 text-sm font-medium">Contact details</legend>
        <Field embedded={embedded} label="Contact email" name="contactEmail" type="email" maxLength={254} defaultValue={existing?.contact_email || ''} />
        <Field embedded={embedded} label="Phone number" name="contactPhone" type="tel" maxLength={40} defaultValue={existing?.contact_phone || ''} />
      </fieldset>
      <fieldset className="min-w-0 space-y-3 border-t border-white/15 pt-3">
        <legend className="px-1 text-sm font-medium">Business</legend>
        <Field embedded={embedded} label="Business name" name="businessName" maxLength={100} defaultValue={existing?.business_name || ''} />
        <Field embedded={embedded} label="Business website" name="businessWebsite" inputMode="url" maxLength={300} placeholder="example.com" defaultValue={existing?.business_website || ''} />
        <Field embedded={embedded} label="Business address" name="businessAddress" maxLength={240} defaultValue={existing?.business_address || ''} />
      </fieldset>
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
    </>
  );
  const save = <button disabled={busy || checking} className="theme-cta-btn w-full rounded-full px-4 py-2.5 text-sm font-semibold disabled:opacity-50">{busy ? 'Saving…' : 'Save profile'}</button>;

  if (embedded) {
    return (
      <form onClick={event => event.stopPropagation()} onSubmit={submit} className="apple-glass-strong flex max-h-full min-w-0 w-full flex-col overflow-hidden rounded-[30px] shadow-2xl">
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-3">
          <h3 className="font-editorial text-xl">Edit account details</h3>
          <button type="button" aria-label="Back to profile settings" onClick={onCancel} className="wood-glass-pill rounded-full p-2"><X className="h-4 w-4" /></button>
        </div>
        <div className="min-h-0 space-y-3 overflow-y-auto no-scrollbar overscroll-contain px-5 py-4">
          {fields}
          <div className="border-t border-white/10 pt-4">{save}</div>
        </div>
      </form>
    );
  }

  return (
    <main data-theme="violet-crimson" className="min-h-svh bg-[var(--app-outer-bg)] px-5 py-8 text-white">
      <section className="mx-auto w-full max-w-lg rounded-3xl border border-white/15 bg-[var(--surface-top)] p-6 sm:p-8">
        <h1 className="mb-5 text-2xl font-semibold">Set up your HELLOW profile</h1>
        <form className="space-y-4" onSubmit={submit}>
          {fields}
          {save}
          <button type="button" disabled={busy} onClick={onManageAccount} className="mr-4 text-sm underline">Manage account</button>
          <button type="button" disabled={busy} onClick={onSignOut} className="text-sm underline">Sign out</button>
        </form>
      </section>
    </main>
  );
}
