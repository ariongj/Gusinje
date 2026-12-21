/**
 * The region the guide covers: the few settings that are geography rather than
 * content. Another region means its own records in src/content/ (places, walks,
 * listings, tours, hunts), these values, and a skyline drawn with
 * scripts/skyline.mjs.
 */

export type RegionCamera = { center: [number, number]; zoom: number; bearing: number; pitch: number };

/** The base town: distances ("3.6 km from …"), the compass and the camera's facing are measured from it. */
const base = { lat: 42.5619, lng: 19.8339 };

/** The whole valley, from above Gusinje looking south to the peaks on the border. */
const overview: RegionCamera = { center: [19.826, 42.512], zoom: 11.75, bearing: 198, pitch: 58 };

export const region = {
  base,
  /** How far the map can wander, [west, south] to [east, north]. */
  bounds: [
    [19.45, 42.3],
    [20.2, 42.75],
  ] as [[number, number], [number, number]],
  /** What the simple map (no WebGL) shows first, [south, west] to [north, east]. */
  start: [
    [42.47, 19.74],
    [42.6, 19.93],
  ] as [[number, number], [number, number]],
  cameras: {
    overview,
    overviewFlat: { center: [19.83, 42.52], zoom: 11.7, bearing: 0, pitch: 0 } as RegionCamera,
    /** Low over Gusinje, up the valley towards Vusanje and the peaks. */
    valley: { center: [19.836, 42.538], zoom: 12.7, bearing: 190, pitch: 72 } as RegionCamera,
    /** High above the Prokletije: where the first visit begins before descending into the valley. */
    above: { center: [19.83, 42.53], zoom: 10.2, bearing: overview.bearing, pitch: 28 } as RegionCamera,
  },
};
