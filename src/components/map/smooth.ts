import type { IControl, LngLat, Map as MLMap, PointLike, TerrainSpecification } from "maplibre-gl";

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

/** Maps whose ground is drawn in half-size pictures. */
const plain = new WeakSet<MLMap>();

/**
 * The 3D ground, on or off. Never set anew when it is there already: MapLibre
 * (5.24) would draw everything twice and keep the first set of pictures, some
 * 100 MB, in the graphics memory.
 */
export function setGround(map: MLMap, ground: TerrainSpecification | null) {
  if (!!map.getTerrain() === !!ground) return;
  map.setTerrain(ground);
  if (plain.has(map)) halveGround(map);
}

/**
 * MapLibre paints land, roads and photos on flat pictures of 1024 pixels and
 * lays those over the mountains. That is most of the work: at half the size a
 * flight costs a weak machine half the time, and a quarter of the memory.
 */
function halveGround(map: MLMap) {
  const { terrain, painter } = map;
  const old = painter.renderToTexture;
  if (!terrain || !old || terrain.qualityFactor <= 1) return;
  terrain.qualityFactor = 1;
  // The size is fixed when the painter of these pictures is made: make another.
  painter.renderToTexture = new (old.constructor as new (...args: unknown[]) => typeof old)(painter, terrain);
  old.destruct();
  terrain.tileManager.freeRtt();
  map.triggerRepaint();
}

/** Half-size pictures of the ground from now on. */
export function drawPlainly(map: MLMap) {
  plain.add(map);
  halveGround(map);
}

/** Whether the processor has to draw the map, for want of a graphics chip. */
export function withoutChip(map: MLMap): boolean {
  const gl = map.getCanvas().getContext("webgl2");
  const info = gl?.getExtension("WEBGL_debug_renderer_info");
  return !!gl && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
}

/**
 * Weak graphics chips: when flights and drags stay under some 30 pictures a
 * second, draw the ground in half-size pictures from then on, and if that is
 * not enough, the whole map a step less sharp. Changed only once everything
 * stands still, so the change itself never shows as a jerk.
 */
export function keepSmooth(map: MLMap, moving: () => boolean) {
  const steps = [
    ...(plain.has(map) ? [] : [() => drawPlainly(map)]),
    ...[1.5, 1.25, 1].filter((ratio) => ratio < map.getPixelRatio() - 0.1).map((ratio) => () => map.setPixelRatio(ratio)),
  ];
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
    // (A very slow machine draws only a few pictures per flight.)
    if (timer || gaps.length < 6 || (gaps.length < 20 && gaps.reduce((a, b) => a + b) < 2000)) return;
    // The middle one: a single hitch, such as a new tile, says nothing about the chip.
    const slow = gaps.sort((a, b) => a - b)[gaps.length >> 1] > 34;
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
    steps.shift()!();
    if (!steps.length) map.off("render", watch);
  };
  if (!steps.length) return;
  // The first flight says nothing about the chip: the whole map is still being fetched and built.
  map.once("idle", () => map.on("render", watch));
  map.once("remove", () => window.clearTimeout(timer));
}
