import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { tipArt } from "@/components/content/cards";
import { PageIntro } from "@/components/content/PageIntro";
import { ShareBox } from "@/components/content/ShareBox";
import { TranslationNotice } from "@/components/content/TranslationNotice";
import { MAP_ICONS } from "@/components/map/icons";
import { AddTemplateButton } from "@/components/plan/AddTemplateButton";
import { Notice } from "@/components/ui/Notice";
import { Photo } from "@/components/ui/Photo";
import { getBusiness, getPlace, getRoute, itineraries, recordPath } from "@/content";
import { itineraryPhoto, routePhoto } from "@/content/record-photos";
import type { ItineraryStop, Photo as PhotoType } from "@/content/types";
import { getMessages, resolveLocale } from "@/i18n";
import { href, locales } from "@/i18n/config";
import { loc } from "@/i18n/localize";
import { catalogue } from "@/lib/catalogue";
import { pageMetadata } from "@/lib/seo";
import type { Trip } from "@/lib/trip";
import detail from "@/styles/detail.module.css";
import ui from "@/styles/ui.module.css";

import styles from "./itinerary.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.flatMap((lang) => itineraries.map((i) => ({ lang, slug: i.slug })));
}

function findItinerary(slug: string) {
  const it = itineraries.find((i) => i.slug === slug);
  if (!it) notFound();
  return it;
}

export async function generateMetadata({ params }: PageProps<"/[lang]/plan/itineraries/[slug]">): Promise<Metadata> {
  const { lang: raw, slug } = await params;
  const lang = resolveLocale(raw);
  const it = findItinerary(slug);
  return pageMetadata({ lang, path: `/plan/itineraries/${slug}`, title: loc(it.title, lang), description: loc(it.summary, lang), image: itineraryPhoto(it) });
}

/** The stop's own photo, or for a travel tip the drawing from its card. */
function StopPicture({ stop }: { stop: ItineraryStop }) {
  const { kind, slug } = stop.ref;
  const photo: PhotoType | undefined =
    kind === "place" ? getPlace(slug).photos[0] : kind === "route" ? routePhoto(getRoute(slug)) : kind === "business" ? getBusiness(slug).photos[0] : undefined;
  const art = kind === "guide" ? tipArt[slug] : undefined;
  if (!photo && !art) return null;
  return (
    <div className={styles.picture} aria-hidden="true">
      {photo ? <Photo src={photo.src} alt="" sizes="160px" position={photo.position} /> : art && (
        <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d={MAP_ICONS[art.icon]} />
        </svg>
      )}
    </div>
  );
}

export default async function ItineraryPage({ params }: PageProps<"/[lang]/plan/itineraries/[slug]">) {
  const { lang: raw, slug } = await params;
  const lang = resolveLocale(raw);
  const t = getMessages(lang);
  const it = findItinerary(slug);
  const names = catalogue(lang);
  const title = loc(it.title, lang);
  const asTrip: Trip = {
    version: 1,
    days: it.days.length,
    items: it.days.flatMap((d, i) => d.stops.map((s) => ({ kind: s.ref.kind, slug: s.ref.slug, day: i + 1, note: s.note ? loc(s.note, lang) : "" }))),
  };
  return (
    <>
      <PageIntro
        lang={lang}
        t={t}
        crumbs={[
          [t.nav.home, href(lang)],
          [t.nav.plan, href(lang, "/plan")],
        ]}
        kicker={`${t.plan.length[it.length]} · ${t.plan.level[it.level]}`}
        title={title}
        lead={loc(it.summary, lang)}
        photo={itineraryPhoto(it)}
      >
        <p className={detail.alt}>
          <strong>{t.plan.interests}:</strong> {loc(it.interests, lang)}
        </p>
        <TranslationNotice status={it.translations} lang={lang} t={t} />
        <div className={ui.actions}>
          <AddTemplateButton trip={asTrip} />
          <Link href={`${href(lang, "/explore")}/?tour=${it.slug}`} className={ui.buttonGhost}>
            {t.explore.flyJourney}
          </Link>
        </div>
      </PageIntro>
      <div className={ui.wrap}>
        <div className={detail.layout}>
          <div className={detail.main}>
            <Notice tone="info">{t.plan.noRouting}</Notice>
            {it.days.map((day, i) => (
              <section key={i} className={styles.day} aria-labelledby={`d${i}`}>
                <h2 id={`d${i}`} className={ui.h2}>
                  {loc(day.title, lang)}
                </h2>
                <ol className={styles.stops}>
                  {day.stops.map((stop) => {
                    const entry = names[`${stop.ref.kind}:${stop.ref.slug}`];
                    return (
                      <li key={`${stop.ref.kind}:${stop.ref.slug}`} className={styles.stop}>
                        <div className={styles.stopText}>
                          <p className={styles.kind}>{entry.kindLabel}</p>
                          <Link href={href(lang, recordPath(stop.ref.kind, stop.ref.slug))} className={styles.title}>
                            {entry.title}
                          </Link>
                          {stop.note && <p className={styles.note}>{loc(stop.note, lang)}</p>}
                        </div>
                        <StopPicture stop={stop} />
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>
          <aside className={detail.side}>
            <ShareBox lang={lang} t={t} path={`/plan/itineraries/${slug}`} title={title} />
          </aside>
        </div>
      </div>
    </>
  );
}
