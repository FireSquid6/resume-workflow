export interface ResumeExternals {
  phone?: string;
  email?: string;
  site?: string;
  linkedin?: string;
}

export interface ExperienceEntry {
  company: string;
  role?: string;
  description?: string;
  dates?: string;
  notes?: string[];
}

export interface ProjectEntry {
  name: string;
  description?: string;
  context?: string;
  skills?: string[];
  url?: string;
}

export interface EducationEntry {
  name: string;
  degree?: string;
  start?: string;
  end?: string;
  expected?: boolean;
  notes?: string[];
}

export interface Resume {
  name: string;
  location?: string;
  externals?: ResumeExternals;
  profile?: string;
  skills?: string[];
  maxPages: number;
  experience?: ExperienceEntry[];
  projects?: ProjectEntry[];
  education?: EducationEntry[];
}

export interface ExternalLink {
  text: string;
  href?: string;
}

/**
 * Contact entries in a predictable reading order. Absent values are skipped.
 */
export function externalLinks(
  location: string | undefined,
  externals: ResumeExternals = {},
): ExternalLink[] {
  const links: ExternalLink[] = [];

  if (location) links.push({ text: location });
  if (externals.phone) links.push({ text: externals.phone });
  if (externals.email) {
    links.push({ text: externals.email, href: `mailto:${externals.email}` });
  }

  for (const key of ["site", "linkedin"] as const) {
    const value = externals[key];
    if (!value) continue;
    // Display text is the bare value; the scheme only lives in the href.
    links.push({ text: value, href: webHref(value) });
  }

  return links;
}

/** Terminal period for project and education context lines (never bullets). */
export function withPeriod(text: string): string {
  return /[.!?]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`;
}

/** "{start} – {end}" with a spaced en dash (U+2013). */
export function dateRange(start?: string, end?: string): string {
  if (start && end) return `${start} – ${end}`;
  return start ?? end ?? "";
}

/** Education period with an honest marker for an expected completion date. */
export function educationDateRange(entry: EducationEntry): string {
  const end = entry.expected && entry.end ? `Expected ${entry.end}` : entry.end;
  return dateRange(entry.start, end);
}

/** Add an https scheme for a visible, scheme-less web address. */
export function webHref(value: string): string {
  return /^https?:\/\//i.test(value) ? value : `https://${value.replace(/^www\./, "")}`;
}
