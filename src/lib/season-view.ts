import "server-only";

import type { MapSeason } from "@/components/map/SeasonSwitch";
import type { SeasonLabel, SeasonView } from "@/components/photos/Seasons";
import { region } from "@/config/region";
import { places, recordPath } from "@/content";
import { seasonFrame as frame, seasonPicture, seasonPlaces, seasons } from "@/content/seasons";
import { formatDate, href, type Locale } from "@/i18n/config";
import { loc } from "@/i18n/localize";

import { spotSeasons } from "./spots";
import { utm } from "./utm";

export const seasonViews = (lang: Locale): SeasonView[] =>
  seasons.map((s) => ({ id: s.id, src: seasonPicture(s.id), name: loc(s.name, lang), date: formatDate(s.date, lang), text: loc(s.text, lang) }));

/** A mapped place on the same four days, or nothing. */
export const spotViews = (slug: string, lang: Locale): SeasonView[] =>
  spotSeasons(slug).map(({ id, src }) => {
    const s = seasons.find((x) => x.id === id)!;
    return { id, src, name: loc(s.name, lang), date: formatDate(s.date, lang) };
  });

/** The same four days, for the 3D map's season switch (none where the region has no such tiles). */
export const mapSeasons = (lang: Locale): MapSeason[] =>
  (region.seasons ? seasons : []).map((s) => ({ id: s.id, name: loc(s.name, lang), date: formatDate(s.date, lang), year: s.date.slice(0, 4) }));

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
