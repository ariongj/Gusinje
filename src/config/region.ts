/**
 * The region the guide covers: the few settings that are geography rather than
 * content. Another region means its own records in src/content/ (places, walks,
 * listings, tours, hunts), these values, and a skyline drawn with
 * scripts/skyline.mjs.
 */

export type RegionCamera = { center: [number, number]; zoom: number; bearing: number; pitch: number };

/** Satellite pictures for the map's ground: the zooms they were made in, and the map squares they cover: [zoom, west, north, east, south]. */
export type SeasonSquares = { minzoom: number; maxzoom: number; squares: [number, number, number, number, number] };

/** The base town: distances ("3.6 km from …"), the compass and the camera's facing are measured from it. */
const base = { lat: 42.5619, lng: 19.8339 };

/** The whole valley, from above Gusinje looking south to the peaks on the border. */
const overview: RegionCamera = { center: [19.825, 42.527], zoom: 11.55, bearing: 198, pitch: 60 };

export const region = {
  base,
  /** How far the map can wander, [west, south] to [east, north]. */
  bounds: [
    [19.45, 42.3],
    [20.2, 42.75],
  ] as [[number, number], [number, number]],
  /** What the flat map shows first, whatever the screen: every place in the guide's two valleys, [south, west] to [north, east]. */
  start: [
    [42.475, 19.745],
    [42.585, 19.92],
  ] as [[number, number], [number, number]],
  /**
   * The seasons from above there are in public/tiles (scripts/season-tiles.py): coarse ones to the
   * horizon, sharp ones for the valleys. `null`: the 3D map is always drawn.
   */
  seasons: {
    wide: { minzoom: 9, maxzoom: 11, squares: [9, 283, 188, 285, 190] },
    near: { minzoom: 12, maxzoom: 13, squares: [13, 4544, 3021, 4552, 3028] },
  } as Record<string, SeasonSquares> | null,
  cameras: {
    overview,
    /** Low over Gusinje, up the valley towards Vusanje and the peaks. */
    valley: { center: [19.836, 42.538], zoom: 12.7, bearing: 190, pitch: 72 } as RegionCamera,
    /** High above the Prokletije: where the first visit begins before descending into the valley. */
    above: { center: [19.83, 42.53], zoom: 10.2, bearing: overview.bearing, pitch: 28 } as RegionCamera,
  },
};
