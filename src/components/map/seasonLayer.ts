import type { LayerSpecification, Map as MLMap } from "maplibre-gl";

import { brand } from "@/config/brand";
import type { SeasonId } from "@/content/seasons";

import { CONTOUR_FROM, CONTOUR_SOURCE, HILLSHADE_LAYER, RELIEF_LAYER } from "./mapStyle";

/**
 * The satellite's picture of one season, laid over the mountains (files made
 * by scripts/season-tiles.py). Two sources: a coarse one to the horizon, and a
 * sharp one for the guide's valleys. The limits match the files there are, so
 * the map never asks for one that doesn't exist.
 */
const lng = (x: number, z: number) => (x / 2 ** z) * 360 - 180;
const lat = (y: number, z: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 2 ** z))) * 180) / Math.PI;
/** A hair inside the outer edge, so rounding never adds a row that isn't there. */
const HAIR = 1e-6;
const box = (z: number, west: number, north: number, east: number, south: number): [number, number, number, number] => [
  lng(west, z) + HAIR,
  lat(south, z) + HAIR,
  lng(east, z) - HAIR,
  lat(north, z) - HAIR,
];
export const SEASON_TILES = {
  wide: { minzoom: 9, maxzoom: 11, bounds: box(9, 283, 188, 285, 190) },
  near: { minzoom: 12, maxzoom: 13, bounds: box(13, 4544, 3021, 4552, 3028) },
};
const PARTS = Object.keys(SEASON_TILES) as (keyof typeof SEASON_TILES)[];

const FADE_MS = 700;
const layerId = (id: string, part: string) => `season-${id}-${part}`;
/** From here in, the photo (10 m to a dot) blurs, and the drawn slopes, fields and houses come through. */
const CLOSE = 14.2;

/** Fine white height lines keep the slopes crisp there. */
const LINES = "valley-contour-lines";
/** The base map's layer of hamlets and field names (drawn from zoom 8). */
const HAMLETS = "label_other";
const LINES_ON_PHOTO = { "line-color": "#ffffff", "line-opacity": ["interpolate", ["linear"], ["zoom"], CLOSE, 0, 15, 0.4] };

/** Shading, height tint and contours are only drawn where the photo lets them through (less work for the phone, too). */
function drawUnderPhoto(map: MLMap, photo: boolean) {
  for (const l of map.getStyle().layers)
    if (l.id === HILLSHADE_LAYER || l.id === RELIEF_LAYER || ("source" in l && l.source === CONTOUR_SOURCE)) {
      const usual = CONTOUR_FROM[l.id] ?? 0;
      map.setLayerZoomRange(l.id, photo ? Math.max(CLOSE, usual) : usual, 24);
    }
}

/** Names from the base map and the height lines: dark on the drawn map, white on the photo (names with a dark edge). */
const usualPaint = new WeakMap<MLMap, Map<string, LayerSpecification["paint"]>>();
function colours(map: MLMap, photo: boolean) {
  const kept = usualPaint.get(map) ?? new Map<string, LayerSpecification["paint"]>();
  usualPaint.set(map, kept);
  for (const l of map.getStyle().layers) {
    if (l.id !== LINES && (l.type !== "symbol" || l.id.startsWith("guide-") || /shield/.test(l.id))) continue;
    if (!kept.has(l.id)) kept.set(l.id, l.paint ?? {});
    // Hamlets are named from close by: over the whole valley their names would hide the mountains.
    if (l.id === HAMLETS) map.setLayerZoomRange(l.id, photo ? 12.6 : 8, 24);
    const usual = kept.get(l.id) as Record<string, unknown>;
    const on: Record<string, unknown> = l.id === LINES ? LINES_ON_PHOTO : { "text-color": "#ffffff", "text-halo-color": "rgba(7, 26, 29, 0.82)", "text-halo-width": 1.4, "text-halo-blur": 0.4 };
    for (const [name, value] of Object.entries(on)) map.setPaintProperty(l.id, name, photo ? value : usual[name]);
  }
}

/** Under roads, footpaths, names and the guide's own pins; over everything else. */
function place(map: MLMap): string | undefined {
  return map.getStyle().layers.find((l) => !l.id.startsWith("season-") && (l.type === "symbol" || l.type === "circle" || /^(tunnel|road|bridge|highway|aeroway|valley-tr)/.test(l.id)))?.id;
}

/**
 * Shows one season (or, with null, the drawn map again). The new picture is
 * fetched out of sight and fades in over the old one once it is there.
 * Returns a function that drops the change if it is still waiting.
 */
export function showSeason(map: MLMap, season: { id: SeasonId; year: string } | null, fade: boolean): () => void {
  const ms = fade ? FADE_MS : 0;
  const old = map
    .getStyle()
    .layers.filter((l) => l.id.startsWith("season-") && !(season && l.id.startsWith(`season-${season.id}-`)))
    .map((l) => l.id);
  let timer = 0;
  let waiting = true;
  const drop = () => {
    for (const id of old) if (map.getLayer(id)) map.removeLayer(id);
    if (season) drawUnderPhoto(map, true);
  };
  const opacity = (id: string, value: number) => {
    map.setPaintProperty(id, "raster-opacity-transition", { duration: ms, delay: 0 });
    map.setPaintProperty(id, "raster-opacity", value ? ["interpolate", ["linear"], ["zoom"], CLOSE, 1, 15.4, 0.5] : 0);
  };

  if (!season) {
    drawUnderPhoto(map, false);
    colours(map, false);
    for (const id of old) opacity(id, 0);
    timer = window.setTimeout(drop, ms + 50);
    return () => {
      window.clearTimeout(timer);
    };
  }

  const before = place(map);
  for (const part of PARTS) {
    const id = layerId(season.id, part);
    if (!map.getSource(id))
      map.addSource(id, {
        type: "raster",
        tiles: [`${window.location.origin}${brand.basePath}/tiles/${season.id}/{z}/{x}/{y}.webp`],
        tileSize: 512,
        ...SEASON_TILES[part],
        attribution: `Contains modified <a href="https://dataspace.copernicus.eu" target="_blank" rel="noopener noreferrer">Copernicus Sentinel</a> data ${season.year}`,
      });
    if (map.getLayer(id)) map.moveLayer(id, before);
    else map.addLayer({ id, type: "raster", source: id, paint: { "raster-opacity": 0, "raster-fade-duration": 200 } }, before);
  }
  if (map.getLayer(LINES)) map.moveLayer(LINES, before);
  const reveal = () => {
    if (!waiting) return;
    waiting = false;
    map.off("sourcedata", check);
    window.clearTimeout(timer);
    colours(map, true);
    for (const part of PARTS) if (map.getLayer(layerId(season.id, part))) opacity(layerId(season.id, part), 1);
    timer = window.setTimeout(drop, ms + 50);
  };
  const check = () => {
    if (PARTS.every((part) => map.isSourceLoaded(layerId(season.id, part)))) reveal();
  };
  map.on("sourcedata", check);
  // (Shown a moment ago: all there already.)
  check();
  // A slow line: show what has come by then, and let the rest follow.
  timer = window.setTimeout(reveal, 2500);
  return () => {
    waiting = false;
    map.off("sourcedata", check);
    window.clearTimeout(timer);
  };
}
