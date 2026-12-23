import "server-only";

import type { SeasonLabel, SeasonView } from "@/components/photos/Seasons";
import { places, recordPath } from "@/content";
import { seasonFrame as frame, seasonPicture, seasonPlaces, seasons } from "@/content/seasons";
import { formatDate, href, type Locale } from "@/i18n/config";
import { loc } from "@/i18n/localize";

import { utm } from "./utm";

export const seasonViews = (lang: Locale): SeasonView[] =>
  seasons.map((s) => ({ id: s.id, src: seasonPicture(s.id), name: loc(s.name, lang), date: formatDate(s.date, lang), text: loc(s.text, lang) }));

/** Where each named place is on the picture, in percent from its left and top edges. */
export const seasonLabels = (lang: Locale): SeasonLabel[] =>
  seasonPlaces.flatMap(({ slug, at }) => {
    const place = places.find((p) => p.slug === slug);
    if (!place) return [];
    const label = { name: loc(place.name, lang), href: href(lang, recordPath("place", slug)) };
    if (at) return [{ ...label, x: at[0], y: at[1] }];
    if (!place.location) return [];
    const { x, y } = utm(place.location.lat, place.location.lng, 34);
    return [{ ...label, x: ((x - frame.west) / (frame.east - frame.west)) * 100, y: ((frame.north - y) / (frame.north - frame.south)) * 100 }];
  });
