/**
 * Pictures of the site's own parts for the concept page:
 * public/screens/<lang>/<part>-<width>.webp, one set per language.
 *
 *   npm run build && node scripts/screens.mjs [part …]
 *
 * Needs the internet for the map (behind a proxy, set HTTPS_PROXY).
 */
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = process.env.SCREENS_OUT || join(ROOT, "public/screens");
const PORT = 4188;
const MAP = 16_000;

const trip = {
  version: 1,
  days: 2,
  items: [
    { kind: "place", slug: "ali-pashas-springs", day: 1, note: "" },
    { kind: "place", slug: "grlja", day: 1, note: "" },
    { kind: "place", slug: "oko-skakavice", day: 1, note: "" },
    { kind: "place", slug: "ropojana", day: 2, note: "" },
    { kind: "place", slug: "grbaja", day: 2, note: "" },
  ],
};

/** `at`: what stands at the top of the picture (else the top of the page). */
const PARTS = [
  { name: "explore", path: "/explore/?season=autumn", wait: MAP },
  { name: "valley", path: "/valley/", wait: 7000 },
  { name: "hunt", path: "/hunt/", at: 'main [class*="huntCards"]' },
  { name: "tours", path: "/explore/?tour=valley-highlights&season=summer", start: true, wait: MAP },
  { name: "plan", path: "/plan/", at: "#my-trip" },
  { name: "stay", path: "/stay/", at: "main article" },
  { name: "films", path: "/films/" },
  { name: "admin", path: "/admin/", at: "main table" },
];

const only = new Set(process.argv.slice(2));
const server = spawn("node", [join(ROOT, "scripts/serve-static.mjs")], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await new Promise((done) => setTimeout(done, 800));
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", ...(process.env.HTTPS_PROXY ? [`--proxy-server=${process.env.HTTPS_PROXY}`, "--proxy-bypass-list=localhost"] : [])],
});
try {
  await Promise.all(
    ["en", "sq", "cnr"].map(async (lang) => {
      mkdirSync(join(OUT, lang), { recursive: true });
      for (const part of PARTS.filter((p) => !only.size || only.has(p.name))) {
        const page = await browser.newPage({ viewport: { width: 1200, height: 750 }, reducedMotion: "reduce" });
        await page.addInitScript((trip) => {
          localStorage.setItem("valley-guide:map-tip-seen", "1");
          localStorage.setItem("valley-guide:trip", trip);
        }, JSON.stringify(trip));
        await page.goto(`http://localhost:${PORT}/${lang}${part.path}`);
        if (part.at) {
          await page.addStyleTag({ content: "header:not(main header) { position: static !important }" });
          await page.locator(part.at).first().evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 28, behavior: "instant" }));
        }
        // (The tour's introduction has the focus on its start button.)
        if (part.start) {
          await page.getByRole("dialog").waitFor();
          await page.keyboard.press("Enter");
        }
        await page.waitForTimeout(part.wait ?? 2500);
        const raw = await page.screenshot({ timeout: 120_000 });
        await page.close();
        for (const width of [330, 640, 960]) await sharp(raw).resize(width).webp({ quality: 78 }).toFile(join(OUT, lang, `${part.name}-${width}.webp`));
        console.log(`${lang}/${part.name}`);
      }
    }),
  );
} finally {
  await browser.close();
  server.kill();
}
