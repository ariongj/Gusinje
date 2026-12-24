import type { LayerSpecification, Map as MLMap } from "maplibre-gl";

import { brand } from "@/config/brand";
import { region, type SeasonSquares } from "@/config/region";
import type { SeasonId } from "@/content/seasons";

import { CONTOUR_FROM, CONTOUR_SOURCE, HILLSHADE_LAYER, RELIEF_LAYER } from "./mapStyle";

/**
 * The satellite's picture of one season, laid over the mountains (files made
 * by scripts/season-tiles.py). Two sources: a coarse one to the horizon, and a
 * sharp one for the guide's valleys. The limits (src/config/region.ts) match
 * the files there are, so the map never asks for one that doesn't exist.
 */
const lng = (x: number, z: number) => (x / 2 ** z) * 360 - 180;
const lat = (y: number, z: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 2 ** z))) * 180) / Math.PI;
/** A hair inside the outer edge, so rounding never adds a row that isn't there. */
const HAIR = 1e-6;
const source = ({ minzoom, maxzoom, squares: [z, west, north, east, south] }: SeasonSquares) => ({
  minzoom,
  maxzoom,
  bounds: [lng(west, z) + HAIR, lat(south, z) + HAIR, lng(east, z) - HAIR, lat(north, z) - HAIR] as [number, number, number, number],
});
export const SEASON_TILES = Object.fromEntries(Object.entries(region.seasons ?? {}).map(([part, squares]) => [part, source(squares)]));
const PARTS = Object.keys(SEASON_TILES);

/** The fade goes by the clock, in few steps: each is a new picture of the 3D ground. A slow phone draws fewer of them. */
const FADE_MS = 600;
const STEP_MS = 60;
/** How long a change waits for all its pictures before it shows what there is. */
const PATIENCE = 2500;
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

/** Shading and height tint: what the drawn mountains need before the photo may go. */
const shadingSources = (map: MLMap) => [HILLSHADE_LAYER, RELIEF_LAYER].flatMap((id) => (map.getLayer(id) as { source?: string } | undefined)?.source ?? []);

/** How much of the photo shows (0 to 1), from afar and from close by. */
const setShare = (map: MLMap, id: string, share: number) => {
  if (map.getLayer(id)) map.setPaintProperty(id, "raster-opacity", share ? ["interpolate", ["linear"], ["zoom"], CLOSE, share, 15.4, share / 2] : 0);
};

const shareOf = (map: MLMap, id: string) => {
  const value = map.getPaintProperty(id, "raster-opacity");
  return Array.isArray(value) ? Number(value[4]) : 0;
};

/**
 * Shows one season (or, with null, the drawn map again). What is to come is
 * fetched out of sight and then fades in; what was there only goes once the
 * new ground is whole, so it is never bare: not on a weak line, nor when
 * seasons are changed quickly. If nothing of a season could be fetched, the
 * old ground stays and `missing` is called.
 * Returns a function that drops whatever part of the change is still to come;
 * the next change takes over from there.
 */
export function showSeason(map: MLMap, season: { id: SeasonId; year: string } | null, fade: boolean, missing: () => void): () => void {
  const ids = season ? PARTS.map((part) => layerId(season.id, part)) : [];
  const old = map
    .getStyle()
    .layers.map((l) => l.id)
    .filter((id) => id.startsWith("season-") && !ids.includes(id));

  if (season) {
    const before = place(map);
    PARTS.forEach((part, i) => {
      const id = ids[i];
      if (!map.getSource(id))
        map.addSource(id, {
          type: "raster",
          tiles: [`${window.location.origin}${brand.basePath}/tiles/${season.id}/{z}/{x}/{y}.webp`],
          tileSize: 512,
          ...SEASON_TILES[part],
          attribution: `Contains modified <a href="https://dataspace.copernicus.eu" target="_blank" rel="noopener noreferrer">Copernicus Sentinel</a> data ${season.year}`,
        });
      // (Chosen again while it was still on its way out: it goes on from there.)
      if (map.getLayer(id)) map.moveLayer(id, before);
      else map.addLayer({ id, type: "raster", source: id, paint: { "raster-opacity": 0, "raster-opacity-transition": { duration: 0, delay: 0 }, "raster-fade-duration": 200 } }, before);
    });
    if (map.getLayer(LINES)) map.moveLayer(LINES, before);
  } else if (old.length) drawUnderPhoto(map, false);
  else return () => {};

  const needed = season ? ids : shadingSources(map);
  let arrived = 0;
  let failed = 0;
  /** The map has drawn once since the change: only then does it know which pictures it needs. */
  let asked = false;
  let late = false;
  let whole = false;
  let revealed = false;
  let faded = false;

  /** The change is complete: what was there before can go. */
  const finish = () => {
    if (!whole || !faded) return;
    for (const id of old) if (map.getLayer(id)) map.removeLayer(id);
    if (season) drawUnderPhoto(map, true);
  };
  let step = 0;
  let steps = 0;
  const reveal = () => {
    if (revealed) return;
    revealed = true;
    colours(map, !!season);
    const from = season ? Math.min(...ids.map((id) => shareOf(map, id))) : 0;
    const still = !fade || from === 1;
    const began = performance.now();
    const next = () => {
      const share = still ? 1 : Math.min(1, (performance.now() - began + STEP_MS) / FADE_MS);
      if (season) for (const id of ids) setShare(map, id, from + (1 - from) * share);
      else for (const id of old) setShare(map, id, 1 - share);
      if (share < 1) return;
      window.clearInterval(steps);
      faded = true;
      // (The last step is drawn before anything is taken away.)
      step = window.setTimeout(finish, 50);
    };
    if (!still) steps = window.setInterval(next, STEP_MS);
    next();
  };

  const stopListening = () => {
    window.clearTimeout(patience);
    map.off("render", first);
    map.off("sourcedata", check);
    map.off("error", count);
  };
  const check = (e?: { sourceId?: string; tile?: unknown }) => {
    if (e?.tile && needed.includes(e.sourceId ?? "")) arrived += 1;
    if (!asked) return;
    if (late && (arrived || !season)) reveal();
    if (!needed.every((id) => map.isSourceLoaded(id))) return;
    // Everything asked for has come or failed.
    if (season && failed) {
      // With gaps in the new picture, the old one goes on showing through them.
      if (arrived) return reveal();
      stopListening();
      return missing();
    }
    stopListening();
    whole = true;
    reveal();
    finish();
  };
  const count = (e: { sourceId?: string }) => {
    if (!needed.includes(e.sourceId ?? "")) return;
    failed += 1;
    // (The last one failing brings no news of its own.)
    window.setTimeout(check, 0);
  };
  const first = () => {
    asked = true;
    check();
  };
  const patience = window.setTimeout(() => {
    late = true;
    check();
  }, PATIENCE);
  map.on("sourcedata", check);
  map.on("error", count);
  map.once("render", first);
  map.triggerRepaint();

  return () => {
    stopListening();
    window.clearInterval(steps);
    window.clearTimeout(step);
  };
}
