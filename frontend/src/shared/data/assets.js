// Brand logo, editorial hero/banner artwork, and section cover graphics in /public/images.
export const IMG = {
  logo: '/images/brand/cadetx-logo.svg', // shield + wordmark, for dark backgrounds
  mark: '/images/brand/cadetx-mark.svg', // shield badge only
  hero: '/images/hero-campus.svg',
  banner: '/images/banner-tactical.svg',
  sections: {
    verbal: '/images/sec-verbal.svg',
    nonverbal: '/images/sec-nonverbal.svg',
    academic: '/images/sec-academic.svg',
    gk: '/images/sec-gk.svg'
  }
};

export function initialsFor(name = '', email = '') {
  const clean = name.trim();
  if (clean) {
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    return clean.slice(0, 2).toUpperCase();
  }
  return (email.trim().slice(0, 2) || 'CX').toUpperCase();
}
