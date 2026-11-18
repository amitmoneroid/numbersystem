// Site-level facts that appear in more than one place.
// Keep publisher identity and review dates here so the footer, the about page,
// the editorial policy and the structured data cannot drift apart.

export const publisher = {
  name: 'Spaarc Digital',
  /** The operating brand shown in bylines. */
  brand: 'NumSys',
  url: 'https://www.spaarcdigital.com/',
  email: 'hello@numbersystemconverter.com',
  correctionsEmail: 'feedback@numbersystemconverter.com',
  editorialTeam: 'NumSys editorial team at Spaarc Digital',
} as const;

/** Latest editorial review across the site. Update when guides are re-checked. */
export const siteLastUpdated = '2026-11-06';

/** Human-readable date in the visitor's locale, for the footer. */
export function formatReviewDate(locale: string, isoDate: string = siteLastUpdated): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  try {
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    return isoDate;
  }
}
