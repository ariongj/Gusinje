import type { Metadata } from "next";
import Link from "next/link";

import { ModerationPreview } from "@/components/admin/ModerationPreview";
import { PageIntro } from "@/components/content/PageIntro";
import { Notice } from "@/components/ui/Notice";
import { businesses, guides, itineraries, places, recordPath, routes, tours } from "@/content";
import type { AnyRecord } from "@/content/types";
import { getMessages, resolveLocale } from "@/i18n";
import { formatDate, href, type Locale } from "@/i18n/config";
import { fill, loc } from "@/i18n/localize";
import type { Messages } from "@/i18n/messages/en";
import { pageMetadata } from "@/lib/seo";
import ui from "@/styles/ui.module.css";

import styles from "./admin.module.css";

export async function generateMetadata({ params }: PageProps<"/[lang]/admin">): Promise<Metadata> {
  const lang = resolveLocale((await params).lang);
  const t = getMessages(lang);
  return pageMetadata({ lang, path: "/admin", title: t.admin.title, description: t.admin.intro, noindex: true });
}

/** Practical fields still empty — what an editor should check next. */
function missing(r: AnyRecord, lang: Locale, gaps: Messages["admin"]["gaps"]): string[] {
  switch (r.kind) {
    case "place":
      return [
        !r.location && gaps.coordinates,
        !r.access && gaps.access,
        !r.accessibility && gaps.accessibility,
        !r.seasonality && gaps.season,
        !r.duration && gaps.timeNeeded,
        !r.fees && gaps.fees,
        !r.hours && gaps.openingTimes,
        r.photos.length === 0 && gaps.photo,
      ].filter(Boolean) as string[];
    case "business":
      return [
        !r.location && !r.partOf && gaps.coordinates,
        !r.contact.phones && !r.contact.email && !r.contact.website && gaps.contact,
        !r.hours && gaps.openingTimes,
        !r.prices && gaps.prices,
        r.photos.length === 0 && gaps.photo,
        !r.claimed && gaps.unclaimed,
        r.photos.some((p) => p.rights === "owner-pending") && gaps.photoRights,
      ].filter(Boolean) as string[];
    case "route":
      return [
        !r.distanceKm && gaps.distance,
        !r.ascentM && gaps.ascent,
        !r.duration && gaps.duration,
        !r.difficulty && gaps.difficulty,
        !r.seasonality && gaps.season,
        !r.equipment && gaps.equipment,
        r.status !== "published" && gaps.fieldCheck,
      ].filter(Boolean) as string[];
    case "guide":
      return r.sections.filter((s) => s.status === "needs-local-review").map((s) => fill(gaps.localReview, { part: loc(s.heading, lang) }));
    default:
      return [];
  }
}

export default async function AdminPage({ params }: PageProps<"/[lang]/admin">) {
  const lang = resolveLocale((await params).lang);
  const t = getMessages(lang);
  const records: AnyRecord[] = [...places, ...businesses, ...routes, ...guides, ...tours, ...itineraries];
  const name = (r: AnyRecord) => (r.kind === "business" ? r.name : r.kind === "place" || r.kind === "route" ? loc(r.name, lang) : loc(r.title, lang));
  const counts = records.reduce<Record<string, number>>((acc, r) => {
    acc[r.verification.status] = (acc[r.verification.status] ?? 0) + 1;
    return acc;
  }, {});
  return (
    <>
      <PageIntro lang={lang} t={t} title={t.admin.title} lead={t.admin.intro} crumbs={[[t.nav.home, href(lang)]]} />
      <div className={ui.wrap}>
        <section className={ui.section} aria-labelledby="status">
          <h2 id="status" className={ui.h2}>
            {t.verification.title}
          </h2>
          <p className={ui.chips}>
            {Object.entries(counts).map(([status, n]) => (
              <span key={status} className={ui.badge}>
                {t.verification.status[status as keyof typeof t.verification.status]}: {n}
              </span>
            ))}
          </p>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">{t.admin.record}</th>
                  <th scope="col">{t.admin.kind}</th>
                  <th scope="col">{t.admin.status}</th>
                  <th scope="col">{t.admin.checked}</th>
                  <th scope="col">{t.admin.missing}</th>
                  <th scope="col">{t.admin.translations}</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={`${r.kind}:${r.slug}`}>
                    <th scope="row">
                      <Link href={href(lang, recordPath(r.kind, r.slug))} className={ui.textLink}>
                        {name(r)}
                      </Link>
                    </th>
                    <td>{t.search.kind[r.kind]}</td>
                    <td data-status={r.verification.status}>{t.verification.status[r.verification.status]}</td>
                    <td>{r.verification.lastChecked ? formatDate(r.verification.lastChecked, lang) : t.verification.neverChecked}</td>
                    <td className={styles.missing}>
                      {missing(r, lang, t.admin.gaps).join(", ") || "—"}
                    </td>
                    <td>
                      sq: {r.translations.sq ? t.admin.translation[r.translations.sq] : "—"}
                      <br />
                      cnr: {r.translations.cnr ? t.admin.translation[r.translations.cnr] : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className={ui.section} aria-labelledby="moderation">
          <h2 id="moderation" className={ui.h2}>
            {t.admin.moderationTitle}
          </h2>
          <Notice tone="preview">{t.admin.moderationText}</Notice>
          <div style={{ marginTop: 14 }}>
            <ModerationPreview />
          </div>
        </section>
      </div>
    </>
  );
}
