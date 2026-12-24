import "server-only";

import type { FilmView } from "@/components/films/types";
import { photoAlt } from "@/components/ui/PhotoFigure";
import { places, recordPath } from "@/content";
import type { Film } from "@/content/films";
import { commonsPhotos } from "@/content/photos";
import { href, type Locale } from "@/i18n/config";
import { loc } from "@/i18n/localize";

/** A film as the player needs it, in the page's language. */
export function filmView(film: Film, lang: Locale): FilmView {
  const cover = film.cover && commonsPhotos[film.cover];
  return {
    id: film.id,
    title: film.title,
    titleLang: film.titleLang,
    channel: film.channel,
    channelUrl: film.channelUrl,
    topic: film.topic,
    cover: cover && { src: cover.src, alt: photoAlt(cover, lang), position: cover.position },
    places: film.places.flatMap((slug) => {
      const place = places.find((p) => p.slug === slug);
      return place ? [{ name: loc(place.name, lang), href: href(lang, recordPath("place", slug)) }] : [];
    }),
  };
}
