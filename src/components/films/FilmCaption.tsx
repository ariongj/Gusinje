"use client";

import Link from "next/link";

import { useI18n } from "@/i18n/client";
import { fill } from "@/i18n/localize";

import styles from "./FilmCaption.module.css";
import type { FilmView } from "./types";

/** Whose film it is, where it was made, and the way to its own page. */
export function FilmCaption({ film, as: Heading = "h3", withPlaces = true }: { film: FilmView; as?: "h2" | "h3"; withPlaces?: boolean }) {
  const { t } = useI18n();
  const [before, after] = t.films.by.split("{channel}");
  return (
    <div className={styles.caption}>
      <Heading className={styles.title} lang={film.titleLang}>
        {film.title}
      </Heading>
      <p className={styles.by}>
        {before}
        <a href={film.channelUrl} target="_blank" rel="noopener noreferrer">
          {film.channel}
        </a>
        {after}
        <span aria-hidden="true"> · </span>
        <a href={`https://www.youtube.com/watch?v=${film.id}`} target="_blank" rel="noopener noreferrer" aria-label={fill(t.films.watchTitle, { title: film.title })}>
          {t.films.watch}
        </a>
      </p>
      {withPlaces && film.places.length > 0 && (
        <p className={styles.places}>
          {film.places.map((place) => (
            <Link key={place.href} href={place.href} className={styles.place} prefetch={false}>
              {place.name}
            </Link>
          ))}
        </p>
      )}
    </div>
  );
}
