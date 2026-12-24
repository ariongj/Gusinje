/**
 * "The year from above": the valley on four clear days, photographed by the
 * Sentinel-2 satellites. The pictures are made by scripts/seasons.py, which
 * holds the same days and the same frame; what each text says can be seen in
 * its picture. The same days cover the mountains of the 3D map
 * (scripts/season-tiles.py).
 */

import { brand } from "@/config/brand";

import type { Localized } from "./types";

/** The picture's edges in UTM zone 34 north, metres: 25.2 km across, north at the top. */
export const seasonFrame = { west: 392_900, east: 418_100, south: 4_702_000, north: 4_718_800 };

/** Places named on the picture; the lake has no pin of its own in the guide, so it is placed by eye. */
export const seasonPlaces: { slug: string; at?: [number, number] }[] = [
  { slug: "gusinje" },
  { slug: "vusanje" },
  { slug: "grbaja" },
  { slug: "ropojana" },
  { slug: "zla-kolata" },
  { slug: "lake-plav", at: [75.3, 14.4] },
];

export type SeasonId = "winter" | "spring" | "summer" | "autumn";

export type Season = { id: SeasonId; date: string; name: Localized; text: Localized };

export const seasons: Season[] = [
  {
    id: "winter",
    date: "2024-01-31",
    name: { en: "Winter", sq: "Dimër", cnr: "Zima" },
    text: {
      en: "Snow lies right across the valley floor, with the rivers and Lake Plav dark against it.",
      sq: "Bora mbulon gjithë fundin e luginës, ku lumenjtë dhe Liqeni i Plavës duken të errët.",
      cnr: "Snijeg pokriva cijelo dno doline, a rijeke i Plavsko jezero izgledaju tamno naspram njega.",
    },
  },
  {
    id: "spring",
    date: "2026-04-27",
    name: { en: "Spring", sq: "Pranverë", cnr: "Proljeće" },
    text: {
      en: "Fresh green climbs the slopes from the bottom up, while the peaks are still white with snow.",
      sq: "E gjelbra e re ngjitet shpateve nga poshtë lart, ndërsa majat janë ende të bardha nga bora.",
      cnr: "Mlado zelenilo se penje uz padine odozdo naviše, dok su vrhovi još bijeli od snijega.",
    },
  },
  {
    id: "summer",
    date: "2026-07-29",
    name: { en: "Summer", sq: "Verë", cnr: "Ljeto" },
    text: {
      en: "Everything is green but the tops: what looks white up there now is bare limestone, not snow.",
      sq: "Gjithçka është e gjelbër përveç majave: ajo që duket e bardhë atje lart tani është gur gëlqeror i zhveshur, jo borë.",
      cnr: "Sve je zeleno osim vrhova: ono što se gore sada bijeli je goli krečnjak, a ne snijeg.",
    },
  },
  {
    id: "autumn",
    date: "2024-10-22",
    name: { en: "Autumn", sq: "Vjeshtë", cnr: "Jesen" },
    text: {
      en: "The leafy forests have turned yellow and copper, the conifers stay dark, and the low sun leaves long shadows under the walls.",
      sq: "Pyjet gjethore janë bërë të verdha dhe ngjyrë bakri, halorët mbeten të errët, dhe dielli i ulët lë hije të gjata nën muret shkëmbore.",
      cnr: "Listopadne šume su požutjele i dobile boju bakra, četinari ostaju tamni, a nisko sunce ostavlja duge sjenke pod stijenama.",
    },
  },
];

export const seasonPicture = (id: Season["id"]) => `${brand.basePath}/photos/season-${id}-1920.webp`;
