// Takes review screenshots of the built site (npm run build && npm run serve).
// The map loads its real tiles, so this needs a connection (TILES=0 does without:
// the 3D view then uses its built-in style).
import { chromium, devices } from "@playwright/test";

import { fullQuality } from "./full-quality.mjs";

const BASE = process.env.BASE_URL || "http://localhost:4173";
const OUT = new URL("../docs/screenshots/", import.meta.url).pathname;
const TILES = process.env.TILES !== "0" ? /elevation-tiles-prod\.s3\.amazonaws\.com|tiles\.openfreemap\.org/ : /^$/;

const shots = [
  { name: "01-home-desktop", path: "/en/", full: true },
  { name: "02-explore-3d", path: "/en/explore/?place=ali-pashas-springs", wait: 15000 },
  { name: "03-explore-list", path: "/en/explore/?view=list", wait: 1500 },
  { name: "04-place-grlja", path: "/en/places/grlja/", full: true },
  { name: "05-stay-directory", path: "/en/stay/", full: true },
  { name: "06-treasure-hunt", path: "/en/hunt/waters-of-the-valley/", full: true },
  { name: "07-hike-zla-kolata", path: "/en/hikes/zla-kolata-from-vusanje/", full: true },
  { name: "08-travel-tip-sq", path: "/sq/travel-tips/safety-and-emergencies/", full: true },
  { name: "09-concept", path: "/en/partners/", full: true },
  { name: "10-admin", path: "/en/admin/" },
  { name: "11-explore-phone", path: "/en/explore/", device: "Pixel 7", wait: 30000 },
  { name: "12-home-phone-cnr", path: "/cnr/", device: "Pixel 7" },
  { name: "16-services", path: "/en/services/", full: true },
  { name: "17-history-sq", path: "/sq/about/history/", full: true },
  { name: "18-journey-3d", path: "/en/explore/?tour=weekend-in-the-prokletije", wait: 20000 },
];

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined, args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] });
// ONLY=02,18 retakes just those screenshots.
const only = process.env.ONLY?.split(",");
const wanted = (name) => !only || only.some((n) => name.startsWith(n));
for (const shot of shots.filter((s) => wanted(s.name))) {
  // Reduced motion: the photos at the top hold still, and the map cuts to its view at full quality.
  const context = await browser.newContext({ ...(shot.device ? devices[shot.device] : { viewport: { width: 1366, height: 900 } }), reducedMotion: "reduce" });
  const page = await context.newPage();
  await fullQuality(page);
  await page.route(/^https?:\/\/(?!localhost)/, (route) => (!shot.full && TILES.test(route.request().url()) ? route.continue() : route.abort()));
  await page.goto(BASE + shot.path, { waitUntil: "load" });
  // A whole page in one picture: scroll through it once so every photo has loaded. (The home page's
  // live map stays off: too large to draw at that size, so its photo stands in.)
  if (shot.full)
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
        window.scrollTo({ top: y, behavior: "instant" });
        await new Promise((done) => setTimeout(done, 150));
      }
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  await page.waitForTimeout(shot.wait ?? 1200);
  await page.screenshot({ path: `${OUT}${shot.name}.jpg`, type: "jpeg", quality: 72, fullPage: !!shot.full });
  console.log("saved", shot.name);
  await context.close();
}

// A guided tour in progress (13 and 14), and the no-WebGL fallback.
if (wanted("13") || wanted("14")) {
  // Reduced motion: the camera cuts to each stop, so only that view has to be drawn.
  const context = await browser.newContext({ viewport: { width: 1200, height: 760 }, reducedMotion: "reduce" });
  const drawn = (page) => page.waitForFunction(() => window.__valleyMap?.loaded(), null, { timeout: 180000, polling: 1000 }).catch(() => console.log("map still loading"));
  const page = await context.newPage();
  await fullQuality(page);
  await page.route(/^https?:\/\/(?!localhost)/, (r) => (TILES.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(`${BASE}/en/explore/`, { waitUntil: "load" });
  await page.locator('button[data-tour="springs-and-waterfalls"]').click();
  await page.waitForTimeout(3000);
  await drawn(page);
  await page.screenshot({ path: `${OUT}13-tour-intro.jpg`, type: "jpeg", quality: 72 });
  await page.getByRole("button", { name: "Begin" }).click();
  await page.getByRole("button", { name: "Next stop" }).click();
  await page.waitForTimeout(3000);
  await drawn(page);
  await page.screenshot({ path: `${OUT}14-tour-running.jpg`, type: "jpeg", quality: 72 });
  console.log("saved tour");
  await context.close();
}
await browser.close();
