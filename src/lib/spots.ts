import { brand } from "@/config/brand";
import { businesses } from "@/content";
import { seasons, type SeasonId } from "@/content/seasons";
import list from "@/content/spots.json";
import type { AreaId, Business, Photo } from "@/content/types";
import { cnr } from "@/i18n/messages/cnr";
import { en } from "@/i18n/messages/en";
import { sq } from "@/i18n/messages/sq";

/**
 * Views of the real spot from the air, for records without a photo of their
 * own, and of each mapped place in all four seasons. Pictures of the 3D map,
 * made by scripts/spot-stills.mjs, which also writes the list.
 */
const spots = new Set(Object.keys(list));
const src = (name: string) => `${brand.basePath}/spots/${name}-960.webp`;

const aerial = (file: string, alt: Pick<Photo, "alt" | "altLocalized">, area?: AreaId): Photo => ({
  src: src(file),
  ...alt,
  credit: { kind: "aerial", author: "OpenStreetMap", license: "ODbL", href: "https://www.openstreetmap.org/copyright", via: "Copernicus Sentinel", area },
  rights: "free-licence",
});

/** The record's own spot, with a pin on it. */
export function spotPhoto(slug: string, name: string): Photo | undefined {
  if (!spots.has(slug)) return undefined;
  return aerial(slug, {
    alt: `${name} seen from the air: a pin on the spot`,
    altLocalized: { sq: `${name} nga ajri: një shenjë në vend`, cnr: `${name} iz vazduha: oznaka na mjestu` },
  });
}

/** The four pictures of a place through the year, or none. */
export function spotSeasons(slug: string): { id: SeasonId; src: string }[] {
  const views = seasons.map((s) => ({ id: s.id, name: `${slug}-${s.id}` }));
  return views.every((v) => spots.has(v.name)) ? views.map((v) => ({ id: v.id, src: src(v.name) })) : [];
}

/** How many views there are of each town or valley. */
const sides = (area: AreaId) => [...spots].filter((name) => name.startsWith(`area-${area}-`)).length;
const unplaced = businesses.filter((b) => !b.photos.length && !b.location);

/**
 * What a listing shows: its own photo; else its spot from the air; else, when
 * the exact spot isn't known, the town it is in, without a pin. Listings of
 * one town take turns through the views, so neighbours differ.
 */
export function businessPhoto(b: Business): Photo | undefined {
  const own = b.photos[0] ?? (b.location ? spotPhoto(b.slug, b.name) : undefined);
  if (own || !b.area) return own;
  const area = b.area;
  const views = sides(area);
  if (!views) return undefined;
  const turn = unplaced.filter((x) => x.area === area).findIndex((x) => x.slug === b.slug);
  const alt = {
    alt: `${en.area[area]} seen from the air`,
    altLocalized: { sq: `${sq.area[area]} nga ajri`, cnr: `${cnr.area[area]} iz vazduha` },
  };
  return aerial(`area-${area}-${(Math.max(0, turn) % views) + 1}`, alt, area);
}
