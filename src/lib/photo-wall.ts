import "server-only";

import type { WallPhoto } from "@/components/photos/types";
import { photoAlt } from "@/components/ui/PhotoFigure";
import { places, recordPath } from "@/content";
import type { FilmTopic } from "@/content/films";
import type { Photo, Place, PlaceCategory } from "@/content/types";
import { href, type Locale } from "@/i18n/config";
import { loc } from "@/i18n/localize";

const topicOf: Record<PlaceCategory, FilmTopic> = {
  town: "people",
  village: "people",
  culture: "people",
  waterfall: "water",
  spring: "water",
  lake: "water",
  valley: "valleys",
  viewpoint: "valleys",
  mountain: "mountains",
};

export function wallPhoto(photo: Photo, place: Place, lang: Locale): WallPhoto {
  return {
    src: photo.src,
    alt: photoAlt(photo, lang),
    width: photo.width ?? 3,
    height: photo.height ?? 2,
    position: photo.position,
    credit: photo.credit,
    topic: topicOf[place.category],
    place: {
      name: loc(place.name, lang),
      href: href(lang, recordPath("place", place.slug)),
      mapHref: place.location ? `${href(lang, "/explore")}/?place=${place.slug}` : undefined,
    },
  };
}

/** Every real photo of a place, each once. Places take turns, so no two neighbours look alike. */
export function allWallPhotos(lang: Locale): WallPhoto[] {
  const queues = places.map((place) => place.photos.filter((p) => p.rights !== "illustration").map((p) => wallPhoto(p, place, lang)));
  const wall: WallPhoto[] = [];
  for (let turn = 0; queues.some((q) => q.length > turn); turn++) for (const queue of queues) if (queue[turn]) wall.push(queue[turn]);
  return wall.filter((p, i) => wall.findIndex((other) => other.src === p.src) === i);
}
