import type { CameraUpdateTransformFunction, LngLat, Map as MLMap } from "maplibre-gl";

import { metresPerPixel } from "./smooth";

/** Metres between the camera and the ground below it, in the drawing's steeper heights. */
const CLEARANCE = 70;
const RAD = Math.PI / 180;

export type CameraAt = { lat: number; lng: number; pitch: number; bearing: number; elevation: number };

/** Where along the line from the point looked at (0) to the camera (1) the ground is checked. */
const ALONG = [1, 0.8, 0.6, 0.4, 0.2];
/** Looking for the best side, also right in front of the place: a low ridge there hides its pin. */
const ALONG_TO_PIN = [...ALONG, 0.1, 0.05];

/**
 * How steeply the camera must look down so that it stays above the ground and
 * sees what it looks at: the wanted pitch where there is room, less where a slope is in the way.
 * `distance` is camera to the point looked at, in metres.
 */
export function clearPitch(at: CameraAt, distance: number, ground: (lng: number, lat: number) => number, along = ALONG): number {
  const free = (pitch: number) =>
    along.every((part) => {
      const back = part * distance * Math.sin(pitch * RAD);
      const lng = at.lng - (back * Math.sin(at.bearing * RAD)) / (111320 * Math.cos(at.lat * RAD));
      const lat = at.lat - (back * Math.cos(at.bearing * RAD)) / 110570;
      return at.elevation + part * distance * Math.cos(pitch * RAD) - ground(lng, lat) >= part * CLEARANCE;
    });
  if (free(at.pitch)) return at.pitch;
  let blocked = at.pitch;
  let open = at.pitch;
  do {
    blocked = open;
    open = Math.max(0, open - 4);
  } while (open > 0 && !free(open));
  for (let i = 0; i < 5; i++) {
    const middle = (blocked + open) / 2;
    if (free(middle)) open = middle;
    else blocked = middle;
  }
  return open;
}

/** The turns tried, nearest first, when a slope hides the place from the wanted side. */
const TURNS = [0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180];

/** The side to look from: the wanted one, or the nearest from which the place can be seen at (almost) the wanted pitch. */
export function clearBearing(at: CameraAt, distance: number, ground: (lng: number, lat: number) => number): number {
  let best = { bearing: at.bearing, pitch: -1 };
  for (const turn of TURNS) {
    const bearing = (at.bearing + turn + 360) % 360;
    const pitch = clearPitch({ ...at, bearing }, distance, ground, ALONG_TO_PIN);
    if (pitch >= at.pitch - 6) return bearing;
    if (pitch > best.pitch) best = { bearing, pitch };
  }
  return best.bearing;
}

/** How far the camera stands from the point it looks at, in metres: one and a half times the map's height (its opening angle is fixed). */
export const cameraDistance = (map: MLMap, lat: number, zoom: number) => 1.5 * map.getContainer().clientHeight * metresPerPixel(lat, zoom);

/**
 * Follows the pitch that is needed without jerks: down quickly, back up slowly.
 * Every new movement starts from the view as it stands, flattened or not, so a
 * wanted pitch that suddenly equals the shown one means there is nothing left to take off.
 */
export function easedPitch() {
  let less = 0;
  let wanted = 0;
  let shown = 0;
  return (pitch: number, clear: number, since: number) => {
    if (Math.abs(pitch - shown) < Math.abs(pitch - wanted)) less = Math.max(0, pitch - shown);
    const need = pitch - clear;
    less += (need - less) * (1 - Math.exp(-since / (need > less ? 70 : 350)));
    if (less < 0.05) less = 0;
    wanted = pitch;
    shown = pitch - less;
    return shown;
  };
}

/**
 * Keeps the camera out of the mountains while it turns, flies or is dragged.
 * MapLibre means to do this itself, but looks the ground up at the fractional
 * zoom, for which there are no tiles, and takes the missing answer for sea level.
 */
export function keepAboveGround(map: MLMap, lib: typeof import("maplibre-gl")) {
  const eased = easedPitch();
  let last = 0;
  const guard: CameraUpdateTransformFunction = (next) => {
    const now = performance.now();
    const since = now - last;
    last = now;
    const terrain = map.terrain;
    if (!terrain) return {};
    const { lng, lat } = next.center as LngLat;
    const ground = (x: number, y: number) => terrain.getElevationForLngLatZoom(new lib.LngLat(x, y), 14);
    const distance = cameraDistance(map, lat, next.zoom);
    const pitch = eased(next.pitch, clearPitch({ lng, lat, pitch: next.pitch, bearing: next.bearing, elevation: next.elevation }, distance, ground), since);
    return pitch < next.pitch ? { pitch } : {};
  };
  map.transformCameraUpdate = guard;
}

/**
 * After a turn or a press on a zoom button, MapLibre (5.24) goes on holding the
 * height of the view, and no longer follows ground that arrives later: laid flat
 * and raised again, the map would stay at sea level, under its own mountains.
 */
export function keepOnGround(map: MLMap) {
  map.on("moveend", () => {
    if (!map.isMoving()) (map as unknown as { _elevationFreeze: boolean })._elevationFreeze = false;
  });
}

/**
 * Pins behind a mountain are hidden, by a picture of distances that MapLibre
 * (5.24) only draws again when the camera moves. Ground that arrives while
 * the camera rests would leave pins hidden behind slopes that are no longer
 * there; so have that picture drawn again once new ground has come.
 */
export function keepPinsInSight(map: MLMap, terrainSource: string) {
  let timer = 0;
  let since = 0;
  const check = () => {
    // A moving camera has it drawn for every picture anyway.
    if (map.isMoving()) {
      timer = window.setTimeout(check, 300);
      return;
    }
    timer = since = 0;
    // (The library's own sign that the ground has changed.)
    if (map.getTerrain()) map.fire("terrain", { terrain: map.getTerrain() });
  };
  map.on("sourcedata", (e) => {
    if (e.sourceId !== terrainSource || !(e as { tile?: unknown }).tile) return;
    // Once for all the ground that comes together, but not much later than its first piece.
    const now = performance.now();
    since ||= now;
    window.clearTimeout(timer);
    timer = window.setTimeout(check, Math.max(0, Math.min(400, since + 1500 - now)));
  });
  map.once("remove", () => window.clearTimeout(timer));
}
