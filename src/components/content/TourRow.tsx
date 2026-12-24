import Link from "next/link";

import { PhotoFigure } from "@/components/ui/PhotoFigure";
import { getBusiness, getPlace, recordPath } from "@/content";
import { tourPhoto } from "@/content/record-photos";
import type { VirtualTour } from "@/content/types";
import { href, type Locale } from "@/i18n/config";
import { loc, plural } from "@/i18n/localize";
import type { Messages } from "@/i18n/messages/en";
import ui from "@/styles/ui.module.css";

import styles from "./TourRow.module.css";

/** A tour told at a glance: its photo, every stop in order, and the way in. */
export function TourRow({ tour, lang, t }: { tour: VirtualTour; lang: Locale; t: Messages }) {
  const stops = tour.stops.map((stop) => {
    if (!stop.ref) return { name: loc(stop.title, lang) };
    const record = stop.ref.kind === "place" ? getPlace(stop.ref.slug) : getBusiness(stop.ref.slug);
    return { name: typeof record.name === "string" ? record.name : loc(record.name, lang), href: href(lang, recordPath(stop.ref.kind, stop.ref.slug)) };
  });
  return (
    <article className={styles.row} aria-labelledby={`tour-${tour.slug}`} data-reveal="up">
      <PhotoFigure photo={tourPhoto(tour)} lang={lang} t={t} sizes="(max-width: 900px) 100vw, 620px" ratio="16 / 11" className={styles.photo} />
      <div className={styles.body}>
        <p className={ui.kicker}>
          {t.explore.guidedTour} · {plural(lang, tour.stops.length, t.explore.stops)}
        </p>
        <h2 id={`tour-${tour.slug}`} className={styles.title}>
          {loc(tour.title, lang)}
        </h2>
        <p className={styles.text}>{loc(tour.intro, lang)}</p>
        <ol className={styles.stops}>
          {stops.map((stop, i) => (
            <li key={i}>
              {stop.href ? (
                <Link href={stop.href} prefetch={false}>
                  {stop.name}
                </Link>
              ) : (
                <span>{stop.name}</span>
              )}
            </li>
          ))}
        </ol>
        <div className={ui.actions}>
          <Link href={`${href(lang, "/explore")}?tour=${tour.slug}`} className={ui.button}>
            {t.explore.startTour}
          </Link>
          <Link href={href(lang, recordPath("tour", tour.slug))} className={ui.textLink}>
            {t.explore.textVersion}
          </Link>
        </div>
      </div>
    </article>
  );
}
