import type { IControl, LngLat, Map as MLMap, PointLike } from "maplibre-gl";

/*
 * With 3D terrain on, MapLibre answers "where on the ground is this pixel?" by
 * drawing the whole landscape again and reading the answer back from the
 * graphics chip; everything waits meanwhile. It asks that for every mouse move
 * and finger move, and its scale bar asks it twice per frame of every flight.
 * Nobody needs that precision while things move, so here they get it cheaply.
 */

/**
 * Pointer events get their position from the level plane through the middle of
 * the view. Returns the exact answer, on the ground itself, for the moments
 * that need it (a tap).
 */
export function cheapPositions(map: MLMap, lib: typeof import("maplibre-gl")): (point: PointLike) => LngLat {
  const exact = map.unproject.bind(map);
  map.unproject = (point) => map.transform.screenPointToLocation(lib.Point.convert(point));
  return exact;
}

/** Metres on the ground per screen pixel, in the middle of the view. */
export const metresPerPixel = (lat: number, zoom: number) => (40075016.686 * Math.cos((lat * Math.PI) / 180)) / (512 * 2 ** zoom);

/** The longest round distance (1, 2, 3, 5, 10 …) that fits, and its width in pixels. */
export function scaleFor(perPixel: number, maxWidth: number): { label: string; width: number } {
  const most = perPixel * maxWidth;
  const power = 10 ** Math.floor(Math.log10(most));
  const lead = most / power;
  const metres = power * (lead >= 5 ? 5 : lead >= 3 ? 3 : lead >= 2 ? 2 : 1);
  return { label: metres >= 1000 ? `${metres / 1000}\u00a0km` : `${metres}\u00a0m`, width: Math.round(metres / perPixel) };
}

/** The distance scale, worked out from the zoom alone. */
export class ScaleBar implements IControl {
  private map: MLMap | undefined;
  private box = document.createElement("div");
  private shown = "";

  constructor(private maxWidth: number) {
    this.box.className = "maplibregl-ctrl maplibregl-ctrl-scale";
  }

  onAdd(map: MLMap) {
    this.map = map;
    map.on("move", this.draw);
    this.draw();
    return this.box;
  }

  onRemove() {
    this.map?.off("move", this.draw);
    this.map = undefined;
    this.box.remove();
  }

  private draw = () => {
    if (!this.map) return;
    const { label, width } = scaleFor(metresPerPixel(this.map.getCenter().lat, this.map.getZoom()), this.maxWidth);
    const now = `${label}|${width}`;
    if (now === this.shown) return;
    this.shown = now;
    this.box.style.width = `${width}px`;
    if (this.box.textContent !== label) this.box.textContent = label;
  };
}

/**
 * Weak graphics chips: when flights and drags stay under some 30 pictures a
 * second, draw the map a step less sharp from then on. Changed only once
 * everything stands still, so the change itself never shows as a jerk.
 */
export function keepSmooth(map: MLMap, moving: () => boolean) {
  const steps = [1.5, 1.25, 1].filter((ratio) => ratio < map.getPixelRatio() - 0.1);
  let last = 0;
  let wasMoving = false;
  let gaps: number[] = [];
  let timer = 0;
  const watch = () => {
    const now = performance.now();
    // Only the time between two pictures of the same movement counts, not the rest before it.
    if (wasMoving) gaps.push(now - last);
    last = now;
    wasMoving = moving();
    if (gaps.length < 20 || timer) return;
    // The middle one: a single hitch, such as a new tile, says nothing about the chip.
    const slow = gaps.sort((a, b) => a - b)[10] > 34;
    gaps = [];
    if (slow) timer = window.setTimeout(settle, 300);
  };
  const settle = () => {
    if (moving()) {
      timer = window.setTimeout(settle, 300);
      return;
    }
    timer = 0;
    gaps = [];
    map.setPixelRatio(steps.shift()!);
    if (!steps.length) map.off("render", watch);
  };
  if (!steps.length) return;
  map.on("render", watch);
  map.once("remove", () => window.clearTimeout(timer));
}
