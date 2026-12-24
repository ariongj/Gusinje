import type { Metadata } from "next";
import Link from "next/link";

import { PageIntro } from "@/components/content/PageIntro";
import { Prose } from "@/components/content/Prose";
import { TranslationNotice } from "@/components/content/TranslationNotice";
import { Notice } from "@/components/ui/Notice";
import { Photo } from "@/components/ui/Photo";
import { absoluteUrl, brand } from "@/config/brand";
import { hunts, places, routes, tours } from "@/content";
import { partners } from "@/content/pages";
import { sources } from "@/content/sources";
import { getMessages, resolveLocale } from "@/i18n";
import { href, locales } from "@/i18n/config";
import { loc } from "@/i18n/localize";
import { pageMetadata } from "@/lib/seo";
import ui from "@/styles/ui.module.css";

import styles from "./partners.module.css";

export async function generateMetadata({ params }: PageProps<"/[lang]/partners">): Promise<Metadata> {
  const lang = resolveLocale((await params).lang);
  const t = getMessages(lang);
  return pageMetadata({ lang, path: "/partners", title: t.partners.title, description: loc(partners.lead, lang), image: places.find((p) => p.slug === "vusanje")?.photos[0] });
}

/** The concept, for whoever might take it on: what it is, its working parts, and what is left to do. */
export default async function PartnersPage({ params }: PageProps<"/[lang]/partners">) {
  const lang = resolveLocale((await params).lang);
  const t = getMessages(lang);
  const embedUrl = absoluteUrl(`${href(lang, "/explore")}/?view=map`);
  // Counted from the content itself, so the page can't drift from the site.
  const figures: [number, string][] = [
    [places.length, t.nav.places],
    [routes.length, t.footer.hikes],
    [tours.length, t.footer.tours],
    [hunts.length, t.partners.hunts],
    [locales.length, t.partners.languages],
    [Object.keys(sources).length, t.credits.sourcesTitle],
  ];
  return (
    <>
      <PageIntro lang={lang} t={t} title={t.partners.title} lead={loc(partners.lead, lang)} crumbs={[[t.nav.home, href(lang)]]}>
        <TranslationNotice status={{ sq: "unreviewed", cnr: "unreviewed" }} lang={lang} t={t} />
        {brand.contactEmail && (
          <p className={styles.contact}>
            {t.partners.contact} <a href={`mailto:${brand.contactEmail}`}>{brand.contactEmail}</a>
          </p>
        )}
      </PageIntro>

      <div className={ui.wrap}>
        <dl className={styles.figures}>
          {figures.map(([n, label]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{n}</dd>
            </div>
          ))}
        </dl>

        <section className={ui.sectionTight} aria-labelledby="see">
          <h2 id="see" className={ui.h2}>
            {t.partners.see}
          </h2>
          <ul className={styles.parts}>
            {partners.parts.map((part) => (
              <li key={part.path} className={styles.part} data-reveal="up">
                <div className={styles.picture}>
                  <Photo src={`${brand.basePath}/screens/${lang}${part.path}-960.webp`} alt="" sizes="(max-width: 700px) 100vw, 420px" />
                </div>
                <h3 className={styles.partTitle}>
                  <Link href={href(lang, part.path)} prefetch={false}>
                    {loc(part.title, lang)}
                  </Link>
                </h3>
                <p className={styles.partText}>{loc(part.text, lang)}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className={styles.reading}>
          <Prose id="offer" columns sections={partners.sections} lang={lang} t={t} />
          <div className={styles.pilot}>
            <Prose id="pilot" sections={partners.pilot} lang={lang} t={t} />
            <ol aria-label={t.partners.pilot}>
              {loc(partners.pilotPlaces, lang).map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ol>
          </div>
          <Prose id="running" columns sections={partners.running} lang={lang} t={t} />
          <pre className={styles.code} aria-label="Embed">
            {`<iframe src="${embedUrl}" title="${brand.region}" width="100%" height="560" loading="lazy" style="border:0"></iframe>`}
          </pre>
          <Notice tone="preview" title={t.common.previewBadge}>
            {loc(partners.status, lang)}
          </Notice>
        </div>
      </div>
    </>
  );
}
