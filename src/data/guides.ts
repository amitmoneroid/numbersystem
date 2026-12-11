// Guides published under /knowledge-catalog/.
// Three pages, each answering a different reader task. Do not add a new page
// for a keyword variant of an existing one: consolidate instead.

export interface Guide {
  slug: string;
  /** Reader-facing H1. */
  h1: string;
  /** <title> tag. */
  metaTitle: string;
  description: string;
  /** One-line card summary. */
  summary: string;
  /** Short label used in breadcrumbs and cards. */
  shortLabel: string;
  /** First publication date (ISO). */
  published: string;
  /** Last substantive review (ISO). */
  updated: string;
  readingMinutes: number;
  /** 45–60 word direct answer rendered under the H1. */
  answer: string;
}

export const guides: Guide[] = [
  {
    slug: 'number-system-converter-with-steps',
    h1: 'How to Convert Number Systems, With Every Step Shown',
    metaTitle: 'How to Convert Number Systems, With Every Step Shown',
    description:
      'Work through binary, octal, decimal and hex conversion by hand: positional weights, repeated division, fractions, and lakh/crore examples.',
    summary:
      'Every division, weight and carry written out — for base 2–36 and for lakh/crore naming.',
    shortLabel: 'Worked examples',
    published: '2026-10-14',
    updated: '2026-12-11',
    readingMinutes: 8,
    answer:
      'Converting between number systems takes two moves: multiply each source digit by its positional weight to reach decimal, then divide repeatedly to reach the target base. This page works both directions for 156, 200, 173 and 1A.8, covers fractions, and applies the same idea to lakh, crore, million and billion.',
  },
  {
    slug: 'number-system-conversion-table',
    h1: 'Number System Conversion Table (0–255) and Printable PDF',
    metaTitle: 'Number System Conversion Table 0–255 + Printable PDF',
    description:
      'A full 0–255 decimal, binary, octal and hex table, the lakh/crore reference, powers of two, and a free two-page printable PDF.',
    summary:
      'The 0–255 grid, lakh/crore scales, powers of two and the downloadable two-page chart in one place.',
    shortLabel: 'Table & PDF',
    published: '2026-10-25',
    updated: '2026-12-11',
    readingMinutes: 7,
    answer:
      'A number system conversion table maps one value across several bases on a single row. The 0–255 grid below gives decimal, 8-bit binary, 3-digit octal and 2-digit hex; the scale table gives 1 million = 10 lakh, 1 billion = 1 arab = 100 crore, and 1 trillion = 1 lakh crore. The same charts are available as a free two-page PDF.',
  },
  {
    slug: 'base-converter-calculator',
    h1: 'Base Converter: Binary, Octal, Decimal and Hexadecimal',
    metaTitle: 'Base Converter – Binary, Octal, Decimal and Hex',
    description:
      'Convert between base 2 and base 36 with the working shown, including fractions, and check any result by hand.',
    summary:
      'Any radix from 2 to 36, with the positional expansion and repeated division shown side by side.',
    shortLabel: 'Base converter',
    published: '2026-10-23',
    updated: '2026-12-11',
    readingMinutes: 6,
    answer:
      'A base converter rewrites the same value in a different radix. Base 2 uses 0–1, base 8 uses 0–7, base 10 uses 0–9, and base 16 uses 0–9 plus A–F, up to base 36 with 0–9 and A–Z. Convert in by summing digit × base raised to its position; convert out by repeated division.',
  },
];

export function guideHref(slug: string): string {
  return `/knowledge-catalog/${slug}/`;
}
