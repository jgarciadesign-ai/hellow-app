import { useRef, useState } from 'react';
import { profileInput, wordCount } from './profileForm.js';
import { preparePortrait } from './profilePortrait.js';

const inputClass = 'mt-1 w-full rounded-xl border border-white/25 bg-white/5 px-3 py-2.5 text-base text-white focus-visible:outline-2';

function Field({ label, ...props }) {
  return <label className="block text-sm">{label}<input className={inputClass} {...props} /></label>;
}

export default function ProfileSetup({ profile, onSave, onCancel, onSignOut, onManageAccount }) {
  const existing = profile.profile_details;
  const [avatar, setAvatar] = useState(profile.avatar_url);
  const [title, setTitle] = useState(profile.profession || '');
  const [error, setError] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const photoRequest = useRef(0);

  async function selectPhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const request = ++photoRequest.current;
    setChecking(true);
    setPhotoError('');
    try {
      const photo = await preparePortrait(file);
      if (photoRequest.current === request) setAvatar(photo);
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
      await onSave(profileInput(new FormData(event.currentTarget), avatar));
    } catch (reason) {
      setError(reason.code === '23505' ? 'That username is taken. Try another.' : reason.message || 'Could not save your profile.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main data-theme="violet-crimson" className="min-h-svh bg-[var(--app-outer-bg)] px-5 py-8 text-white">
      <section className="mx-auto w-full max-w-lg rounded-3xl border border-white/15 bg-[var(--surface-top)] p-6 sm:p-8">
        {existing && <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-secondary)]">Profile settings</p>}
        <h1 className="mb-5 text-2xl font-semibold">{existing ? 'Edit account details' : 'Set up your HELLOW profile'}</h1>
        <form className="space-y-4" onSubmit={submit}>
          <Field label="Username" name="username" required maxLength={25} autoComplete="username" autoCapitalize="none" placeholder="@member" defaultValue={existing ? '@' + profile.username : ''} />
          <Field label="Preferred name" name="displayName" required maxLength={80} autoComplete="nickname" defaultValue={profile.display_name === 'HELLOW member' ? '' : profile.display_name} />
          <Field label={`Professional title (${wordCount(title)}/5 words)`} name="profession" maxLength={80} value={title} onChange={event => setTitle(event.target.value)} />
          <label className="block text-sm">
            Profile photo
            <input className={inputClass} type="file" accept="image/jpeg,image/png,image/webp" onChange={selectPhoto} aria-describedby="photo-help" />
          </label>
          <p id="photo-help" className="text-sm text-white/70">Use a clear professional photo of just yourself.</p>
          {checking && <p role="status">Checking your photo…</p>}
          {photoError && <p role="alert">{photoError}</p>}
          {avatar && <img src={avatar} alt="Your profile photo" className="h-20 w-20 rounded-2xl object-cover" />}
          <fieldset className="space-y-4 border-t border-white/15 pt-3">
            <legend className="px-1 font-medium">Contact details</legend>
            <p className="text-sm text-white/70">You choose which details go into your contact QR code.</p>
            <Field label="Contact email" name="contactEmail" type="email" maxLength={254} defaultValue={existing?.contact_email || ''} />
            <Field label="Phone number" name="contactPhone" type="tel" maxLength={40} defaultValue={existing?.contact_phone || ''} />
          </fieldset>
          <fieldset className="space-y-4 border-t border-white/15 pt-3">
            <legend className="px-1 font-medium">Business</legend>
            <Field label="Business name" name="businessName" maxLength={100} defaultValue={existing?.business_name || ''} />
            <Field label="Business website" name="businessWebsite" inputMode="url" maxLength={300} placeholder="example.com" defaultValue={existing?.business_website || ''} />
            <Field label="Business address" name="businessAddress" maxLength={240} defaultValue={existing?.business_address || ''} />
          </fieldset>
          {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
          <button disabled={busy || checking} className="w-full rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 font-semibold disabled:opacity-50">{busy ? 'Saving…' : 'Save profile'}</button>
          {onManageAccount && <button type="button" disabled={busy} onClick={onManageAccount} className="mr-4 text-sm underline">Manage account</button>}
          <button type="button" disabled={busy} onClick={onCancel || onSignOut} className="text-sm underline">{onCancel ? 'Back to profile settings' : 'Sign out'}</button>
        </form>
      </section>
    </main>
  );
}
