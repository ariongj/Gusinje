// The model of the valley used by the home page's story and by "How the valley
// works": node scripts/valley-model.mjs → public/valley/ and
// src/content/valley-model.ts
//
// Land:    Mapzen terrain tiles (terrarium encoding, SRTM and others) on AWS Open
//          Data — the same heights as the 3D map.
// Colours: land cover, rivers, lakes and roads from OpenStreetMap, read from
//          OpenFreeMap's vector tiles (OpenMapTiles schema).
// Ice:     only the *lengths* come from the study cited on the page. This script
//          finds the valley line each glacier followed; the thickness is the
//          textbook profile of ice on a flat bed (see ValleyScene), not a measurement.
// Horizon: for a few places, how high the mountains stand in each direction, so
//          the page can work out when the sun clears them.
//
// Tiles are cached in DEM_CACHE. Behind a proxy run with NODE_USE_ENV_PROXY=1.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

import { VectorTile } from "@mapbox/vector-tile";
import Pbf from "pbf";
import sharp from "sharp";

const ROOT = new URL("..", import.meta.url).pathname;
const CACHE = process.env.DEM_CACHE || join(ROOT, ".dem-cache");
const OUT = join(ROOT, "public/valley");
mkdirSync(CACHE, { recursive: true });
mkdirSync(OUT, { recursive: true });

/** The square of land in the model, in degrees: about 20 × 20 km. */
const BOX = { west: 19.7, east: 19.945, south: 42.425, north: 42.605 };
const GRID = 384; // heights along each side
const FINE = 1024; // shading along each side
const PAINT = 1536; // colours along each side
const R = 6371000;
const rad = (d) => (d * Math.PI) / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const WIDTH = rad(BOX.east - BOX.west) * Math.cos(rad((BOX.north + BOX.south) / 2)) * R;
const DEPTH = rad(BOX.north - BOX.south) * R;

/** Places named on the model or used for sunlight; coordinates from places.ts, checked against it by the content tests. */
const PLACES = [
  ["gusinje", 42.56194, 19.83389],
  ["ali-pashas-springs", 42.549445, 19.824652],
  ["vusanje", 42.52944, 19.84028],
  ["grlja", 42.52283, 19.84138],
  ["oko-skakavice", 42.51187, 19.834791],
  ["ropojana", 42.50194, 19.81583],
  ["grbaja", 42.5106, 19.7926],
  ["karanfili", 42.49639, 19.78694],
  ["zla-kolata", 42.485, 19.89722],
];
const SUNLIT = ["gusinje", "vusanje", "grbaja"];

// ------------------------------------------------------------------ tiles
async function cached(name, url) {
  const file = join(CACHE, name);
  if (!existsSync(file)) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    writeFileSync(file, new Uint8Array(await res.arrayBuffer()));
  }
  return readFileSync(file);
}
const tileXY = (lat, lng, z) => {
  const n = 2 ** z;
  const r = rad(lat);
  return [((lng + 180) / 360) * n, ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n];
};
const dem = new Map();
async function demTile(z, x, y) {
  const key = `${z}-${x}-${y}`;
  if (!dem.has(key)) {
    dem.set(
      key,
      cached(`${key}.png`, `https://elevation-tiles-prod.s3.amazonaws.com/terrarium/${z}/${x}/${y}.png`).then(async (buf) => {
        const { data } = await sharp(buf).removeAlpha().raw().toBuffer({ resolveWithObject: true });
        const h = new Float32Array(256 * 256);
        for (let i = 0; i < h.length; i++) h[i] = data[i * 3] * 256 + data[i * 3 + 1] + data[i * 3 + 2] / 256 - 32768;
        return h;
      }),
    );
  }
  return dem.get(key);
}
async function pixel(z, px, py) {
  const t = await demTile(z, Math.floor(px / 256), Math.floor(py / 256));
  return t[(py % 256) * 256 + (px % 256)];
}
async function elevation(lat, lng, z = 13) {
  const [x, y] = tileXY(lat, lng, z);
  const px = x * 256 - 0.5;
  const py = y * 256 - 0.5;
  const x0 = Math.floor(px);
  const y0 = Math.floor(py);
  const [a, b, c, d] = await Promise.all([pixel(z, x0, y0), pixel(z, x0 + 1, y0), pixel(z, x0, y0 + 1), pixel(z, x0 + 1, y0 + 1)]);
  return mix(mix(a, b, px - x0), mix(c, d, px - x0), py - y0);
}

// ----------------------------------------------------------------- heights
function blur(src, w, h, sigma) {
  const r = Math.ceil(sigma * 3);
  const k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma)));
  const sum = k.reduce((a, b) => a + b, 0);
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let v = 0;
      for (let i = -r; i <= r; i++) v += src[y * w + clamp(x + i, 0, w - 1)] * k[i + r];
      tmp[y * w + x] = v / sum;
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let v = 0;
      for (let i = -r; i <= r; i++) v += tmp[clamp(y + i, 0, h - 1) * w + x] * k[i + r];
      out[y * w + x] = v / sum;
    }
  return out;
}
const sampler = (data, n) => (u, v) => {
  const x = clamp(u, 0, 1) * (n - 1);
  const y = clamp(v, 0, 1) * (n - 1);
  const x0 = Math.min(n - 2, Math.floor(x));
  const y0 = Math.min(n - 2, Math.floor(y));
  const i = y0 * n + x0;
  return mix(mix(data[i], data[i + 1], x - x0), mix(data[i + n], data[i + n + 1], x - x0), y - y0);
};
const toLat = (v) => mix(BOX.north, BOX.south, v);
const toLng = (u) => mix(BOX.west, BOX.east, u);
const toUV = (lat, lng) => [(lng - BOX.west) / (BOX.east - BOX.west), (BOX.north - lat) / (BOX.north - BOX.south)];

console.log("heights…");
let fine = new Float32Array(FINE * FINE);
for (let y = 0; y < FINE; y++) {
  const row = await Promise.all(Array.from({ length: FINE }, (_, x) => elevation(toLat(y / (FINE - 1)), toLng(x / (FINE - 1)))));
  fine.set(row, y * FINE);
}
fine = blur(fine, FINE, FINE, 0.8); // the survey's own noise
const heightAt = sampler(fine, FINE);
const soft = blur(fine, FINE, FINE, 0.9);
const softAt = sampler(soft, FINE);
const grid = new Float32Array(GRID * GRID);
for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) grid[y * GRID + x] = softAt(x / (GRID - 1), y / (GRID - 1));
const low = Math.floor(grid.reduce((a, b) => Math.min(a, b)));
const high = Math.ceil(grid.reduce((a, b) => Math.max(a, b)));

// The slope of the ground, east–west on the left half and north–south on the right:
// two grey pictures side by side keep their detail better than colour channels.
const cellX = WIDTH / (FINE - 1);
const cellY = DEPTH / (FINE - 1);
const slopes = Buffer.alloc(FINE * 2 * FINE);
const steep = new Float32Array(FINE * FINE);
for (let y = 0; y < FINE; y++)
  for (let x = 0; x < FINE; x++) {
    const at = (dx, dy) => fine[clamp(y + dy, 0, FINE - 1) * FINE + clamp(x + dx, 0, FINE - 1)];
    const gx = (at(1, 0) - at(-1, 0)) / (2 * cellX);
    const gy = (at(0, 1) - at(0, -1)) / (2 * cellY);
    const len = Math.hypot(gx, gy, 1);
    slopes[y * FINE * 2 + x] = Math.round((-gx / len) * 127 + 128);
    slopes[y * FINE * 2 + FINE + x] = Math.round((-gy / len) * 127 + 128);
    steep[y * FINE + x] = Math.hypot(gx, gy);
  }
for (const [name, size] of [["shape", FINE], ["shape-small", 640]])
  await sharp(slopes, { raw: { width: FINE * 2, height: FINE, channels: 1 } })
    .resize(size * 2, size)
    .webp({ quality: 74, effort: 6 })
    .toFile(join(OUT, `${name}.webp`));

// ------------------------------------------------------- land cover, water
console.log("land cover…");
const Z = 13;
const [x0, y0] = tileXY(BOX.north, BOX.west, Z).map(Math.floor);
const [x1, y1] = tileXY(BOX.south, BOX.east, Z).map(Math.floor);
const tilejson = JSON.parse(await cached("openfreemap.json", "https://tiles.openfreemap.org/planet"));
const layers = { wood: [], scrub: [], grass: [], farmland: [], rock: [], scree: [], water: [], town: [], road: [] };
const lines = [];
for (let tx = x0; tx <= x1; tx++)
  for (let ty = y0; ty <= y1; ty++) {
    const buf = await cached(`ofm-${Z}-${tx}-${ty}.pbf`, tilejson.tiles[0].replace("{z}", Z).replace("{x}", tx).replace("{y}", ty));
    const tile = new VectorTile(new Pbf(new Uint8Array(buf)));
    const each = (layer, fn) => {
      const l = tile.layers[layer];
      for (let i = 0; i < (l?.length ?? 0); i++) {
        const f = l.feature(i);
        const n = 2 ** Z;
        const rings = f.loadGeometry().map((ring) =>
          ring.map((p) => {
            const X = (tx + p.x / f.extent) / n;
            const Y = (ty + p.y / f.extent) / n;
            const lat = (Math.atan(Math.sinh(Math.PI * (1 - 2 * Y))) * 180) / Math.PI;
            return toUV(lat, X * 360 - 180);
          }),
        );
        fn(f.properties, rings, f.type);
      }
    };
    each("landcover", (p, rings) => {
      const kind = p.subclass === "scrub" ? "scrub" : p.subclass === "scree" ? "scree" : p.class;
      layers[kind]?.push(rings);
    });
    each("landuse", (p, rings) => p.class === "residential" && layers.town.push(rings));
    each("water", (p, rings) => layers.water.push(rings));
    each("transportation", (p, rings, type) => type === 2 && ["primary", "secondary", "tertiary", "minor"].includes(p.class) && layers.road.push(rings));
    each("waterway", (p, rings) => ["river", "stream"].includes(p.class) && lines.push({ name: p.name ?? "", dry: !!p.intermittent, river: p.class === "river", rings }));
  }
async function mask(rings, { stroke = 0, size = PAINT, sigma = 0 } = {}) {
  // One path per shape: pieces overlap where tiles meet, and must not cancel out.
  const paint = stroke ? `fill="none" stroke="#fff" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"` : `fill="#fff" fill-rule="evenodd"`;
  const paths = rings.map((poly) => `<path d="${poly.map((r) => "M" + r.map(([u, v]) => `${(u * size).toFixed(1)} ${(v * size).toFixed(1)}`).join("L") + (stroke ? "" : "Z")).join("")}"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="100%" height="100%" fill="#000"/><g ${paint}>${paths}</g></svg>`;
  let img = sharp(Buffer.from(svg), { unlimited: true }).removeAlpha().greyscale();
  if (sigma) img = img.blur(sigma);
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const out = new Float32Array(size * size);
  for (let i = 0; i < out.length; i++) out[i] = data[i * info.channels] / 255;
  return out;
}

// Lakes: a lake that dries is a mask of its own (how deep inside the shore), the rest is painted.
const centre = (poly) => poly[0].reduce(([a, b], [u, v]) => [a + u / poly[0].length, b + v / poly[0].length], [0, 0]);
const area = (poly) => Math.abs(poly[0].reduce((s, [u, v], i, r) => s + u * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * v, 0) / 2) * WIDTH * DEPTH;
const lakes = layers.water.map((poly) => ({ poly, c: centre(poly), m2: area(poly) })).filter((l) => l.m2 > 4000);
for (const l of lakes) console.log("  water", toLat(l.c[1]).toFixed(4), toLng(l.c[0]).toFixed(4), Math.round(l.m2 / 1000) / 10, "ha", Math.round(heightAt(...l.c)), "m");

// Ropojana's lake: the open water south-west of the valley's own marker.
const [ru, rv] = toUV(42.4785, 19.7975);
const seasonal = lakes.filter((l) => Math.hypot((l.c[0] - ru) * WIDTH, (l.c[1] - rv) * DEPTH) < 1500);
console.log("  seasonal:", seasonal.map((l) => `${toLat(l.c[1]).toFixed(4)},${toLng(l.c[0]).toFixed(4)} ${Math.round(l.m2 / 10000)}ha`).join("; "));
const lasting = layers.water.filter((p) => !seasonal.some((s) => s.poly === p));

console.log("colours…");
const S = PAINT / 1536;
const M = {};
for (const [k, o] of Object.entries({ grass: { sigma: 1.6 }, farmland: { sigma: 1.6 }, scrub: { sigma: 1.4 }, wood: { sigma: 1 }, rock: { sigma: 1.6 }, scree: { sigma: 2 }, town: { sigma: 2.4 } })) M[k] = await mask(layers[k], { ...o, sigma: o.sigma * S });
M.water = await mask(lasting, { sigma: 0.6 * S });
M.road = await mask(layers.road, { stroke: 1.5 * S, sigma: 0.5 });
M.stream = await mask(lines.filter((l) => !l.river && l.name && !l.dry).map((l) => l.rings), { stroke: 1.2 * S, sigma: 0.5 });
M.river = await mask(lines.filter((l) => l.river).map((l) => l.rings), { stroke: 2.4 * S, sigma: 0.5 });
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const C = { grass: hex("#97a265"), alp: hex("#a69f79"), farmland: hex("#aca86c"), scrub: hex("#76865a"), wood: hex("#44643f"), woodHi: hex("#59744a"), rock: hex("#b8b0a1"), scree: hex("#cbc3b2"), cliff: hex("#a39c90"), town: hex("#d9c3a0"), water: hex("#2f8a97"), road: hex("#efe4cc") };
// A stable speckle, so woods read as trees rather than felt.
const noise = (x, y) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const grain = blur(Float32Array.from({ length: PAINT * PAINT }, (_, i) => noise(i % PAINT, (i / PAINT) | 0)), PAINT, PAINT, 0.9 * S);
const broad = blur(fine, FINE, FINE, 14);
const wide = blur(fine, FINE, FINE, 42);
const broadAt = sampler(broad, FINE);
const wideAt = sampler(wide, FINE);
const steepAt = sampler(blur(steep, FINE, FINE, 0.8), FINE);
// Bare rock gets ledges and grain finer than the survey can see: drawn, not measured.
const lump = (seedling, sigma) => {
  const a = blur(Float32Array.from({ length: PAINT * PAINT }, (_, i) => noise((i % PAINT) + seedling, ((i / PAINT) | 0) + seedling * 3)), PAINT, PAINT, sigma * S);
  let m = 0;
  for (const v of a) m += Math.abs(v - 0.5);
  m /= a.length;
  return a.map((v) => (v - 0.5) / m);
};
const coarse = lump(911, 3.4);
const middle = lump(377, 1.7);
const colours = Buffer.alloc(PAINT * PAINT * 3);
for (let y = 0; y < PAINT; y++)
  for (let x = 0; x < PAINT; x++) {
    const i = y * PAINT + x;
    const u = x / (PAINT - 1);
    const v = y / (PAINT - 1);
    const h = heightAt(u, v);
    const s = steepAt(u, v);
    const g = (grain[i] - 0.5) * 2;
    const high_ = smooth(1450, 2050, h);
    let c = C.grass.map((a, k) => mix(a, C.alp[k], high_));
    const lay = (colour, m) => (c = c.map((a, k) => mix(a, colour[k], m)));
    lay(C.farmland, M.farmland[i]);
    lay(C.scrub, M.scrub[i] * 0.85);
    lay(C.wood.map((a, k) => mix(a, C.woodHi[k], smooth(1100, 1800, h))), M.wood[i]);
    if (M.wood[i] > 0.02) c = c.map((a) => a * (1 + g * 0.62 * M.wood[i]));
    lay(C.scree, M.scree[i]);
    lay(C.rock, M.rock[i]);
    lay(C.cliff, smooth(0.95, 1.7, s) * 0.8); // too steep for soil, whatever the map says
    const bare = clamp(M.rock[i] + M.scree[i] * 0.6 + smooth(0.8, 1.3, s), 0, 1) * smooth(0.15, 0.8, s);
    const ledge = Math.sin(h / 11 + coarse[i] * 1.4) * 0.5 + 0.5;
    const rough = clamp(0.07 * coarse[i] + 0.06 * middle[i], -0.2, 0.2);
    c = c.map((a) => a * (1 + bare * (rough - 0.17 * ledge * smooth(0.55, 1.3, s))));
    c = c.map((a) => a * (1 + g * 0.1));
    lay(C.town, M.town[i] * 0.55);
    lay(C.water, clamp(M.stream[i] * 0.9 + M.river[i] + M.water[i], 0, 1));
    lay(C.road, M.road[i] * 0.75);
    // Hollows see less sky than ridges.
    const open = 1 + clamp((h - broadAt(u, v)) / 260, -0.34, 0.16) + clamp((h - wideAt(u, v)) / 1300, -0.22, 0.12);
    for (let k = 0; k < 3; k++) colours[i * 3 + k] = clamp(Math.round(c[k] * open), 0, 255);
  }
for (const [name, size, quality] of [["colours", PAINT, 72], ["colours-small", 896, 70]])
  await sharp(colours, { raw: { width: PAINT, height: PAINT, channels: 3 } }).resize(size, size).webp({ quality, effort: 6 }).toFile(join(OUT, `${name}.webp`));

// ------------------------------------------------------------------- the ice
// The ice followed the valley floor: the easiest way down from the head wall, where
// every metre above the lowest ground nearby makes the going harder.
console.log("valley lines…");
const N = GRID;
const cw = WIDTH / (N - 1);
const ch = DEPTH / (N - 1);
const floorNear = new Float32Array(N * N);
{
  const r = 9;
  const tmp = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let m = 1e9;
    for (let i = -r; i <= r; i++) m = Math.min(m, grid[y * N + clamp(x + i, 0, N - 1)]);
    tmp[y * N + x] = m;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let m = 1e9;
    for (let i = -r; i <= r; i++) m = Math.min(m, tmp[clamp(y + i, 0, N - 1) * N + x]);
    floorNear[y * N + x] = m;
  }
}
const cell = (lat, lng) => {
  const [u, v] = toUV(lat, lng);
  return Math.round(v * (N - 1)) * N + Math.round(u * (N - 1));
};
const xy = (i) => [(i % N) * cw, ((i / N) | 0) * ch];
/** The way along the floor between two points (Dijkstra). */
function way(from, to) {
  const cost = new Float32Array(N * N).fill(Infinity);
  const back = new Int32Array(N * N).fill(-1);
  const done = new Uint8Array(N * N);
  cost[from] = 0;
  const open = new Set([from]);
  while (open.size) {
    let i = -1;
    for (const k of open) if (i < 0 || cost[k] < cost[i]) i = k;
    open.delete(i);
    done[i] = 1;
    if (i === to) break;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const x = (i % N) + dx;
        const y = ((i / N) | 0) + dy;
        if (x < 0 || y < 0 || x >= N || y >= N) continue;
        const j = y * N + x;
        if (done[j]) continue;
        const c = cost[i] + Math.hypot(dx * cw, dy * ch) * (1 + ((grid[j] - floorNear[j]) / 45) ** 2);
        if (c < cost[j]) {
          cost[j] = c;
          back[j] = i;
          open.add(j);
        }
      }
  }
  const out = [];
  for (let i = to; i >= 0; i = back[i]) out.push(i);
  return out.reverse();
}
/** From a head wall down the valley: evenly spaced points, smoothed, with the height of the floor. */
function valleyLine(head, foot) {
  let pts = way(head, foot).map((i) => [...xy(i), grid[i]]);
  for (let pass = 0; pass < 24; pass++) pts = pts.map((p, i) => (i && i < pts.length - 1 ? p.map((v, k) => (pts[i - 1][k] + 2 * v + pts[i + 1][k]) / 4) : p));
  const out = [[...pts[0], 0]];
  let s = 0;
  for (let i = 1; i < pts.length; i++) {
    s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (s - out[out.length - 1][3] >= 60) out.push([...pts[i], s]);
  }
  return out;
}
const GLACIERS = [
  // From under the north wall of Maja e Jezercës; the study gives 12.5 km, and
  // Wikipedia puts the lowest end moraine at Vusanje. The line goes a little past it.
  { id: "ropojana", head: cell(42.4465, 19.8135), foot: cell(42.5495, 19.8315), length: 12500, end: [42.52944, 19.84028] },
  // The branch with the lake, joining it.
  { id: "lake", head: cell(42.474, 19.771), foot: cell(42.5385, 19.8335), joins: "ropojana" },
  // From the back wall of Grbaja, 5 km.
  { id: "grbaja", head: cell(42.499, 19.7725), foot: cell(42.552, 19.806), length: 5000 },
];
const reach = new Float32Array(N * N).fill(0);
const bed = new Float32Array(N * N).fill(0);
const which = new Uint8Array(N * N);
const best = new Float32Array(N * N).fill(1e9);
const lined = {};
const glaciers = GLACIERS.map((g) => {
  let line = valleyLine(g.head, g.foot);
  if (g.joins) {
    // Measured from the main head: where the two meet, both say the same.
    const main = lined[g.joins];
    const gap = (p) => main.reduce((m, q) => (Math.hypot(p[0] - q[0], p[1] - q[1]) < m[0] ? [Math.hypot(p[0] - q[0], p[1] - q[1]), q[3]] : m), [1e9, 0]);
    const meet = line.findIndex((p) => gap(p)[0] < 120);
    const shift = gap(line[meet])[1] - line[meet][3];
    line = line.slice(0, meet + 1).map((p) => [p[0], p[1], p[2], p[3] + shift]);
    g.length = Infinity;
    console.log(`  ${g.id}: ${Math.round(line.at(-1)[3] - line[0][3])} m long, meets at ${Math.round(line.at(-1)[3])} m`);
  }
  lined[g.id] = line;
  let stop = line.findIndex((p) => p[3] >= g.length);
  if (stop < 0) stop = line.length - 1;
  if (g.end) {
    const [u, v] = toUV(...g.end);
    let d = 1e9;
    let k = 0;
    line.forEach((p, i) => {
      const e = Math.hypot(p[0] - u * WIDTH, p[1] - v * DEPTH);
      if (e < d) [d, k] = [e, i];
    });
    console.log(`  ${g.id}: ${Math.round(line[k][3])} m from the head to ${g.end} (passes ${Math.round(d)} m away)`);
  }
  console.log(`  ${g.id}: floor at the head ${Math.round(line[0][2])} m, at ${g.length} m: ${Math.round(line[stop][2])} m at ${toLat(line[stop][1] / DEPTH).toFixed(4)}, ${toLng(line[stop][0] / WIDTH).toFixed(4)}`);
  const kept = line.slice(0, Math.min(line.length, stop + 14));
  // The floor smoothed along the valley: ice rides over steps rather than following them.
  let floor = kept.map((p) => p[2]);
  for (let pass = 0; pass < 60; pass++) floor = floor.map((h, i) => (i && i < floor.length - 1 ? (floor[i - 1] + 2 * h + floor[i + 1]) / 4 : h));
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      let d = 1e9;
      let k = 0;
      for (let j = 0; j < kept.length; j++) {
        const e = (kept[j][0] - x * cw) ** 2 + (kept[j][1] - y * ch) ** 2;
        if (e < d) [d, k] = [e, j];
      }
      d = Math.sqrt(d);
      if (d < 1900 && d < best[i]) {
        best[i] = d;
        reach[i] = kept[k][3];
        bed[i] = floor[k] - 55 * (d / 900) ** 2; // fuller in the middle than at the sides
        which[i] = g.id === "grbaja" ? 2 : 1;
      }
    }
  return { id: g.id, length: Math.round(kept[Math.min(kept.length - 1, stop)][3]), line: kept.filter((_, i) => i % 4 === 0).map((p, i) => [+(p[0] / WIDTH).toFixed(4), +(p[1] / DEPTH).toFixed(4), Math.round(floor[i * 4]), Math.round(p[3])]) };
});
// Ease the seams between neighbouring points of the line, each glacier on its own.
const parts = [1, 2].map((id) => {
  const inside = Float32Array.from(which, (w) => (w === id ? 1 : 0));
  return { id, inside, weight: blur(inside, N, N, 3) };
});
const even = (a) => {
  const smoothed = parts.map((p) => blur(a.map((v, i) => v * p.inside[i]), N, N, 3));
  return a.map((v, i) => (which[i] ? smoothed[which[i] - 1][i] / parts[which[i] - 1].weight[i] : 0));
};
const reachS = even(reach);
const bedS = even(bed);
const lakeMask = await mask(seasonal.map((l) => l.poly), { size: N, sigma: 0 });
const lakeDeep = blur(lakeMask, N, N, 2.2);
// Everything the renderer needs as numbers, in one small file: five layers, each stored as
// the difference from its left neighbour, then gzipped (read with DecompressionStream; a
// picture would be altered by browsers that guard against fingerprinting).
const layersOut = [
  Array.from(grid, (h) => Math.round((h - low) * 2) >> 8),
  Array.from(grid, (h) => Math.round((h - low) * 2) & 255),
  Array.from(reachS, (v) => Math.round(clamp(v / 52, 0, 255))), // 52 m a step, up to 13 km
  Array.from(bedS, (v, i) => (which[i] ? Math.round(clamp((v - low) / 8, 0, 254)) + 1 : 0)), // 8 m a step; 0 = never ice here
  Array.from(lakeDeep, (v, i) => Math.round(clamp(v, 0, 1) * 126) * 2 + (which[i] === 2 ? 1 : 0)), // last bit: Grbaja's ice
];
const bytes = Buffer.alloc(N * N * layersOut.length);
layersOut.forEach((layer, l) => layer.forEach((v, i) => (bytes[l * N * N + i] = (v - (i % N ? layer[i - 1] : 0)) & 255)));
writeFileSync(join(OUT, "land.bin"), gzipSync(bytes, { level: 9 }));
const lakeLevel = seasonal.length ? Math.round(heightAt(...seasonal.sort((a, b) => b.m2 - a.m2)[0].c)) : 0;
const lakeAt = seasonal.length ? seasonal[0].c : [ru, rv];

// ------------------------------------------------------------------- rivers
const NAMED = ["Vruja", "Grlja", "Grnčar", "Dolja", "Ljuča", "Lim", "Skavkač", "Скавкач / Skavkač"];
const rivers = [];
for (const l of lines.filter((x) => NAMED.includes(x.name)))
  for (const ring of l.rings) {
    const pts = ring.filter(([u, v]) => u >= 0.002 && v >= 0.002 && u <= 0.998 && v <= 0.998);
    if (pts.length > 1) rivers.push({ name: l.name.replace("Скавкач / ", ""), pts });
  }
// Pieces cut at tile edges join up again.
const near = (a, b) => Math.hypot((a[0] - b[0]) * WIDTH, (a[1] - b[1]) * DEPTH) < 45;
for (let changed = true; changed; ) {
  changed = false;
  for (let i = 0; i < rivers.length && !changed; i++)
    for (let j = 0; j < rivers.length && !changed; j++) {
      if (i === j || rivers[i].name !== rivers[j].name) continue;
      if (near(rivers[i].pts.at(-1), rivers[j].pts[0])) {
        rivers[i].pts.push(...rivers[j].pts.slice(1));
        rivers.splice(j, 1);
        changed = true;
      }
    }
}
const thin = (pts) => pts.reduce((out, p, i) => (i && i < pts.length - 1 && Math.hypot((p[0] - out.at(-1)[0]) * WIDTH, (p[1] - out.at(-1)[1]) * DEPTH) < 70 ? out : [...out, p]), []);
const riverLines = rivers.map((r) => ({ name: r.name, pts: thin(r.pts).map(([u, v]) => [+u.toFixed(4), +v.toFixed(4)]) })).filter((r) => r.pts.length > 3);
console.log("  rivers", riverLines.map((r) => `${r.name}:${r.pts.length}`).join(" "));

// ----------------------------------------------------------------- horizons
console.log("horizons…");
// The published point for Grbaja stands for the valley and lies on its slope: sunlight is
// worked out on the floor, where it reaches the height given for the mountain hut (1,160 m).
const grbaja = glaciers.find((g) => g.id === "grbaja").line.reduce((a, b) => (Math.abs(b[2] - 1160) < Math.abs(a[2] - 1160) ? b : a));
const horizons = {};
for (const slug of SUNLIT) {
  const p = PLACES.find((x) => x[0] === slug);
  const [lat, lng] = slug === "grbaja" ? [toLat(grbaja[1]), toLng(grbaja[0])] : [p[1], p[2]];
  const eye = (await elevation(lat, lng)) + 2;
  const ring = [];
  for (let az = 0; az < 360; az += 2) {
    let top = 0;
    for (let d = 120; d < 45000; d += d < 6000 ? 40 : 160) {
      const a = d / R;
      const p1 = rad(lat);
      const p2 = Math.asin(Math.sin(p1) * Math.cos(a) + Math.cos(p1) * Math.sin(a) * Math.cos(rad(az)));
      const l2 = rad(lng) + Math.atan2(Math.sin(rad(az)) * Math.sin(a) * Math.cos(p1), Math.cos(a) - Math.sin(p1) * Math.sin(p2));
      const h = await elevation((p2 * 180) / Math.PI, (l2 * 180) / Math.PI, d < 6000 ? 13 : 11);
      top = Math.max(top, (Math.atan2(h - eye - (d * d) / (2 * R) * 0.87, d) * 180) / Math.PI);
    }
    ring.push(+top.toFixed(1));
  }
  horizons[slug] = ring;
  console.log(`  ${slug}: E ${ring[45]}° S ${ring[90]}° W ${ring[135]}°`);
}

const places = Object.fromEntries(PLACES.map(([slug, lat, lng]) => {
  const [u, v] = toUV(lat, lng);
  return [slug, { lat, lng, u: +u.toFixed(4), v: +v.toFixed(4), h: Math.round(heightAt(u, v)) }];
}));
writeFileSync(
  join(ROOT, "src/content/valley-model.ts"),
  `// Generated by scripts/valley-model.mjs from elevation data (Mapzen terrain tiles,
// SRTM and others, AWS Open Data) and OpenStreetMap. Do not edit by hand.

/** The model of the valley: pictures in public/valley, and what goes with them. u runs east, v south, 0–1. */
export const valleyModel = {
  box: ${JSON.stringify(BOX)},
  /** Size of the land in the model, metres. */
  width: ${Math.round(WIDTH)},
  depth: ${Math.round(DEPTH)},
  grid: ${GRID},
  /** Lowest and highest ground, metres. */
  low: ${low},
  high: ${high},
  /** Steps used in land.bin: metres along the valley, metres of floor height. */
  reachStep: 52,
  bedStep: 8,
  /** Ground height at each place, from the elevation data. */
  places: ${JSON.stringify(places)} as Record<string, { lat: number; lng: number; u: number; v: number; h: number }>,
  /** Where the ice flowed: [u, v, height of the valley floor, metres from the head]. */
  glaciers: ${JSON.stringify(glaciers)} as { id: string; length: number; line: [number, number, number, number][] }[],
  lake: ${JSON.stringify({ u: +lakeAt[0].toFixed(4), v: +lakeAt[1].toFixed(4), h: lakeLevel, hectares: Math.round(seasonal.reduce((s, l) => s + l.m2, 0) / 10000) })},
  rivers: ${JSON.stringify(riverLines)} as { name: string; pts: [number, number][] }[],
  /** Share of the land (percent) higher than \`low\` + 50 m, 100 m, 150 m… */
  above: ${JSON.stringify(Array.from({ length: Math.ceil((high - low) / 50) }, (_, k) => +((100 * grid.reduce((n, h) => n + (h > low + (k + 1) * 50 ? 1 : 0), 0)) / grid.length).toFixed(1)))},
  /** How high the land stands above level, in degrees, every 2° of the compass from north. */
  horizons: ${JSON.stringify(horizons)} as Record<string, number[]>,
};
`,
);
console.log("land", Math.round(WIDTH), "×", Math.round(DEPTH), "m;", low, "–", high, "m", JSON.stringify(places));
