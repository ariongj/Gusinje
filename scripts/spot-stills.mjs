/**
 * Photographs the 3D map from the air, for records without a photo of their
 * own and for the year of each place: public/spots/<name>-<width>.webp, listed
 * in src/content/spots.json.
 *
 *   <slug>            a mapped business, or place without a photo: a pin on the spot
 *   area-<area>-<n>   the town or valley, without a pin, for listings whose exact spot isn't known
 *   <slug>-<season>   a mapped place in each of the four seasons, always from the same side
 *
 *   npm run build && node scripts/spot-stills.mjs [name … | --all]
 *
 * The list notes the position and the satellite's day each view was made from.
 * Without names the script makes what is missing or was made from others, and
 * deletes views nobody needs any more. Needs the internet for the base map
 * (OpenFreeMap) and the elevation tiles; behind a proxy, set HTTPS_PROXY.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";
import sharp from "sharp";

import { fullQuality } from "./full-quality.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = process.env.SPOTS_OUT || join(ROOT, "public/spots");
const LIST = join(ROOT, "src/content/spots.json");
const WIDTHS = [330, 640, 960];
const PORT = 4189;
const VIEW = { width: 960, height: 660 };
const PAGES = 3;
/** Towns and valleys seen whole: where, and from how many sides. */
const AREAS = { plav: [19.9435, 42.5975, 8], gusinje: [19.8339, 42.5617, 4], vusanje: [19.8403, 42.5294, 3], grbaja: [19.7864, 42.5212, 2] };
const SEASONS = ["winter", "spring", "summer", "autumn"];
const DAYS = Object.fromEntries([...readFileSync(join(ROOT, "src/content/seasons.ts"), "utf8").matchAll(/id: "(\w+)",\s*date: "([\d-]+)"/g)].map(([, id, date]) => [id, date]));
const all = process.argv.includes("--all");
const only = new Set(process.argv.slice(2).filter((name) => name !== "--all"));

/** A pin with its tip on the spot. */
const PIN = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="56" height="72" viewBox="0 0 56 72"><ellipse cx="28" cy="68" rx="9" ry="3.2" fill="#061a1d" opacity=".45"/><path d="M28 67C28 67 50 43 50 26A22 22 0 0 0 6 26C6 43 28 67 28 67Z" fill="#0f3b3f" stroke="#fff" stroke-width="4"/><circle cx="28" cy="26" r="8.5" fill="#f0d9ae"/></svg>`,
);

mkdirSync(OUT, { recursive: true });
const server = spawn("node", [join(ROOT, "scripts/serve-static.mjs")], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await new Promise((done) => setTimeout(done, 800));
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    ...(process.env.HTTPS_PROXY ? [`--proxy-server=${process.env.HTTPS_PROXY}`, "--proxy-bypass-list=localhost"] : []),
  ],
});

async function open(season) {
  const page = await browser.newPage({ viewport: VIEW, reducedMotion: "reduce" });
  await fullQuality(page);
  await page.addInitScript(() => localStorage.setItem("valley-guide:map-tip-seen", "1"));
  await page.goto(`http://localhost:${PORT}/en/explore/?season=${season}`);
  await page.waitForFunction((season) => window.__valleyMap?.getLayer("guide-place-pins") && window.__valleyMap.getLayer(`season-${season}-near`), season, { timeout: 40_000 });
  // (The photo fades in and settles.)
  await page.waitForTimeout(6000);
  // The bare map over the whole window: no page, no pins, no names.
  await page.addStyleTag({ content: "body * { visibility: hidden !important } [data-map-stage], [data-map-stage] div:has(canvas), canvas { visibility: visible !important; position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; z-index: 9999 }" });
  await page.evaluate(() => {
    const map = window.__valleyMap;
    // Only the photo, the roads and the houses: quicker to draw, calmer to look at.
    for (const { id, type } of map.getStyle().layers) {
      if (id.startsWith("season-")) map.setPaintProperty(id, "raster-opacity", 1);
      else if (!/^(tunnel|road|bridge|building)/.test(id) || /oneway|shield|label|name|casing|rail/.test(id)) map.removeLayer(id);
      else if (type === "line") map.setPaintProperty(id, "line-opacity", 0.55);
    }
    // (The visitor's guard against flying into a slope also slows every jump: not needed here.)
    map.transformCameraUpdate = null;
    map.resize();
  });
  return page;
}

/** The share of the picture that is sky: bright, blue or pale green, and perfectly smooth, which ground never is. */
async function sky(raw) {
  const { data, info } = await sharp(raw).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (x, y) => (y * info.width + x) * 3;
  let count = 0;
  let all = 0;
  for (let y = 0; y + 12 < info.height; y += 12)
    for (let x = 0; x + 12 < info.width; x += 12, all++) {
      const [r, g, b] = data.subarray(at(x, y), at(x, y) + 3);
      const flat = [[12, 0], [6, 6], [0, 12], [12, 12]].every(([dx, dy]) => [r, g, b].every((v, c) => Math.abs(data[at(x + dx, y + dy) + c] - v) < 5));
      if (flat && Math.min(r, g, b) > 140 && Math.max(r, g, b) < 250) count++;
    }
  return count / all;
}

async function shoot(page, { name, lng, lat, bearing, zoom, pin }) {
  const at = await page.evaluate(
    async ({ lng, lat, bearing, zoom }) => {
      const map = window.__valleyMap;
      const wait = (ms) => new Promise((done) => setTimeout(done, ms));
      const settled = async () => {
        const end = performance.now() + 45_000;
        for (let calm = 0; calm < 4; ) {
          if (performance.now() > end) return false;
          await wait(200);
          calm = map.loaded() && map.areTilesLoaded() ? calm + 1 : 0;
        }
        return true;
      };
      // From straight above first, so the map knows the ground; then down to look across it.
      const shot = { center: [lng, lat], zoom, bearing, padding: { top: 90, bottom: 0, left: 0, right: 0 } };
      map.jumpTo({ ...shot, pitch: 0 });
      let whole = await settled();
      // Turn until no slope stands between the camera and the spot.
      const ground = (metres, towards) => map.queryTerrainElevation([lng + (metres * Math.sin(towards)) / 82_000, lat + (metres * Math.cos(towards)) / 110_570]) ?? 0;
      const metres = (1.5 * window.innerHeight * 40_075_017 * Math.cos((lat * Math.PI) / 180)) / (512 * 2 ** shot.zoom);
      const tilt = Math.PI / 3;
      const free = (view) => [0.05, 0.1, 0.2, 0.4, 0.6, 0.8, 1].every((part) => ground(0, 0) + part * metres * Math.cos(tilt) - ground(part * metres * Math.sin(tilt), (view * Math.PI) / 180 + Math.PI) > part * 150);
      const turns = [0, 45, -45, 90, -90, 135, -135, 180].map((turn) => bearing + turn);
      const view = turns.find(free);
      map.jumpTo({ ...shot, bearing: view ?? bearing, pitch: view === undefined ? 25 : 60 });
      whole = (await settled()) && whole;
      const { x, y } = map.project([lng, lat]);
      return { x, y, whole, pitch: map.getPitch() };
    },
    { lng, lat, bearing, zoom },
  );
  let raw = await page.screenshot({ timeout: 60_000 });
  // Ground that came late leaves a hole with sky in it: look again until there is none.
  let holes = await sky(raw);
  for (let i = 0; holes > 0.05 && i < 6; i++) {
    await page.evaluate(() => window.__valleyMap.triggerRepaint());
    await page.waitForTimeout(4000);
    raw = await page.screenshot({ timeout: 60_000 });
    holes = await sky(raw);
  }
  const picture = sharp(raw).composite(!pin ? [] : [{ input: PIN, left: Math.round(at.x) - 28, top: Math.max(0, Math.round(at.y) - 67) }]);
  const master = await picture.png().toBuffer();
  let size = 0;
  for (const width of WIDTHS) size += (await sharp(master).resize({ width }).webp({ quality: 66, effort: 6 }).toFile(join(OUT, `${name}-${width}.webp`))).size;
  console.log(`${name}: ${Math.round(size / 1024)} KB${at.whole ? "" : " (some tiles were still on their way)"}${holes > 0.05 ? " (has a hole)" : ""}${at.pitch < 40 ? " (from above)" : ""}`);
}

try {
  const first = await open("summer");
  const spots = await first.evaluate(() =>
    ["guide-places", "guide-businesses"].flatMap((id) =>
      window.__valleyMap
        .getSource(id)
        .serialize()
        .data.features.map((f) => ({ key: f.properties.key, lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] })),
    ),
  );
  await first.close();
  const jobs = [];
  // Neighbours first to last, the view turns on by the golden angle: near spots get views far apart.
  spots.sort((a, b) => a.lat - b.lat || a.lng - b.lng);
  spots.forEach(({ key, lng, lat }, i) => {
    const [kind, slug] = key.split(":");
    if (kind === "business" || slug === "viziers-mosque") jobs.push({ name: slug, season: "summer", lng, lat, zoom: 14.3, bearing: (200 + i * 137.5) % 360, pin: true });
    // Away from Gusinje, the way a visitor comes.
    const away = (Math.atan2((lng - 19.8339) * 0.737, lat - 42.5617) * 180) / Math.PI;
    if (kind === "place") for (const season of SEASONS) jobs.push({ name: `${slug}-${season}`, season, lng, lat, zoom: 13.7, bearing: Math.abs(lat - 42.5617) < 0.005 ? 190 : away, pin: true });
  });
  for (const [area, [lng, lat, sides]] of Object.entries(AREAS))
    for (let i = 0; i < sides; i++) jobs.push({ name: `area-${area}-${i + 1}`, season: "summer", lng, lat, zoom: 13.7 + (i % 3) * 0.25, bearing: (210 + i * 137.5) % 360 });
  const list = JSON.parse(readFileSync(LIST, "utf8"));
  const madeFrom = ({ season, lng, lat }) => ({ at: [lng, lat], day: DAYS[season] });
  const isFresh = (job) => existsSync(join(OUT, `${job.name}-960.webp`)) && JSON.stringify(list[job.name]) === JSON.stringify(madeFrom(job));
  const wanted = jobs.filter((job) => all || (only.size ? only.has(job.name) : !isFresh(job)));
  console.log(`${wanted.length} of ${jobs.length} views to make`);
  await Promise.all(
    Array.from({ length: PAGES }, async (_, n) => {
      let page;
      let showing;
      for (const job of wanted.filter((_, i) => i % PAGES === n).sort((a, b) => a.season.localeCompare(b.season))) {
        if (showing !== job.season) {
          await page?.close();
          page = await open((showing = job.season));
        }
        await shoot(page, job);
      }
    }),
  );
  if (!process.env.SPOTS_OUT) {
    const names = new Map(jobs.map((job) => [job.name, job]));
    for (const file of readdirSync(OUT)) if (!names.has(file.replace(/-\d+\.webp$/, ""))) rmSync(join(OUT, file));
    const made = new Set(wanted.map((job) => job.name));
    const entries = [...names].filter(([name]) => made.has(name) || list[name]).map(([name, job]) => [name, made.has(name) ? madeFrom(job) : list[name]]);
    entries.sort(([a], [b]) => (a < b ? -1 : 1));
    writeFileSync(LIST, `{\n${entries.map(([name, from]) => `  ${JSON.stringify(name)}: ${JSON.stringify(from)}`).join(",\n")}\n}\n`);
    console.log(`${entries.length} spots listed in src/content/spots.json`);
  }
} finally {
  await browser.close();
  server.kill();
}
