/**
 * The identity of the site, in one place: whoever takes the concept on changes
 * the name, wordmark, operator and address here (colours: globals.css). The
 * names below are working titles. Nothing here may imply an official status or
 * endorsement that does not exist.
 */

import type { Localized } from "@/content/types";

export const brand = {
  /** Full name, used in titles and structured data. */
  name: {
    en: "Gusinje & Vusanje Valley Guide",
    sq: "Udhëzuesi i Luginës së Gucisë dhe Vuthajve",
    cnr: "Vodič kroz dolinu Gusinja i Vusanja",
  } satisfies Localized,
  /** Wordmark in the nav. */
  wordmark: { en: "Valley Guide", sq: "Udhëzuesi i Luginës", cnr: "Vodič kroz dolinu" } satisfies Localized,
  /** Small line under the wordmark. */
  region: "Gusinje · Vusanje · Prokletije",
  /**
   * Who runs the site, once someone does: named in the footer and in the
   * structured data. null = a concept, run by nobody yet. An operator that
   * also owns a listed business discloses it there (`disclosure` in types.ts).
   */
  host: null as { name: string; website: string } | null,
  /** Where interested destinations can write (shown on /partners). null = no contact shown. */
  contactEmail: (process.env.NEXT_PUBLIC_CONTACT_EMAIL || null) as string | null,
  /** Public origin, no trailing slash: canonical URLs, sitemap, share links and QR codes. */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://valley-guide.example").replace(/\/+$/, ""),
  /** Base path the static export is served under (GitHub Pages: /<repo>). */
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "",
  /**
   * Where editorial submissions would go once approved. null = submissions
   * are closed and forms run in preview mode (nothing is sent or stored).
   */
  submissionsEndpoint: null as string | null,
  /** Theme colour for browsers. */
  themeColor: "#0f3b3f",
  copyrightYear: 2026,
} as const;

/** Absolute URL of a file on this site (link-preview pictures, structured data). */
export const fileUrl = (path: string) => `${brand.url}${path}`;

/** Absolute URL of a path on this site (for sharing, QR codes, structured data). */
export function absoluteUrl(path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  const withSlash = clean.endsWith("/") || clean.includes("#") || clean.includes("?") ? clean : `${clean}/`;
  return `${brand.url}${withSlash}`;
}
