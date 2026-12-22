/**
 * Photographs the model of the valley, one picture per chapter of the story,
 * for browsers that can't draw it (and while it loads): public/valley/stills.
 *
 *   npm run build && node scripts/valley-stills.mjs
 *
 * Run it again after changing scene.ts, state.ts or the model's files.
 */
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public/valley/stills");
const STEPS = ["start", "heights", "ice", "melt", "springs", "lake", "sun"];
const PORT = 4188;

mkdirSync(OUT, { recursive: true });
const server = spawn("node", [join(ROOT, "scripts/serve-static.mjs")], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await new Promise((done) => setTimeout(done, 800));
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function shoot(suffix, options, width) {
  // Without movement the story shows the moment that explains each chapter best.
  const page = await browser.newPage({ reducedMotion: "reduce", ...options });
  await page.goto(`http://localhost:${PORT}/en/`);
  await page.evaluate(() => document.querySelector("#story").scrollIntoView());
  await page.waitForSelector('[data-status="live"]', { timeout: 40_000 });
  await page.addStyleTag({ content: "body * { visibility: hidden !important } canvas { visibility: visible !important }" });
  for (const [i, name] of STEPS.entries()) {
    await page.evaluate((n) => {
      const step = document.querySelector("#story-ice").parentElement.children[n];
      const box = step.getBoundingClientRect();
      window.scrollBy(0, box.top + box.height / 2 - window.innerHeight / 2);
    }, i);
    await page.waitForTimeout(900);
    const box = await page.locator('[data-status="live"]').boundingBox();
    const shot = await page.screenshot({ clip: { x: 0, y: Math.max(0, box.y), width: box.width, height: Math.floor(Math.min(box.height, page.viewportSize().height - box.y)) } });
    const file = join(OUT, `${name}${suffix}.webp`);
    const { size } = await sharp(shot).resize({ width }).webp({ quality: 68, effort: 6 }).toFile(file);
    console.log(`${name}${suffix}: ${Math.round(size / 1024)} KB`);
  }
  await page.close();
}

try {
  await Promise.all([shoot("", { viewport: { width: 1440, height: 865 } }, 1440), shoot("-tall", { viewport: { width: 430, height: 930 }, deviceScaleFactor: 2 }, 760)]);
} finally {
  await browser.close();
  server.kill();
}
