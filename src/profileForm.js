export function normalizeUsername(value) {
  return value.trim().replace(/^@/, '').toLowerCase();
}

export function wordCount(value) {
  return value.trim().split(/\s+/u).filter(Boolean).length;
}

export function profileInput(form, avatar) {
  const value = name => String(form.get(name) || '').trim();
  const username = normalizeUsername(value('username'));
  if (!/^[a-z0-9_]{3,24}$/.test(username) || username.startsWith('member_')) {
    throw new Error('Use 3–24 letters, numbers or underscores for your username.');
  }
  const title = value('profession');
  if (wordCount(title) > 5) throw new Error('Your professional title can have up to five words.');
  let website = value('businessWebsite');
  if (website) {
    const url = new URL(website.includes('://') ? website : 'https://' + website);
    if (!['https:', 'http:'].includes(url.protocol) || !url.hostname.includes('.') || url.username || url.password) {
      throw new Error('Enter a valid business website.');
    }
    website = url.href;
  }
  return {
    p_username: username,
    p_name: value('displayName'),
    p_title: title || null,
    p_contact_email: value('contactEmail') || null,
    p_contact_phone: value('contactPhone') || null,
    p_business_name: value('businessName') || null,
    p_business_website: website || null,
    p_business_address: value('businessAddress') || null,
    p_avatar: avatar || null,
  };
}
