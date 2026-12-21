// Fetches the photos in src/content/photos.ts once and writes the copies the
// site serves: public/photos/<name>-<width>.webp for screens, and
// public/photos/<name>-share.jpg (1200 x 630) for link previews, with
// public/photos/credits.txt.
//
//   export PHOTOS_CONTACT=https://github.com/you/your-guide
//   node scripts/photos.mjs            photos that have no copies yet
//   node scripts/photos.mjs --all      every photo again
//   node scripts/photos.mjs krojet     just this one (its key in photos.ts)
//
// Wikimedia asks automated downloads to say whom to contact: PHOTOS_CONTACT (a
// web or email address) is sent with each request. Downloads go one at a time
// with a pause, and wait longer each time the server says it is too many. When
// it says the request breaks its robot policy (https://w.wiki/4wJS), the script
// stops: read the policy, or ask Wikimedia, before running it again.
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";

import sharp from "sharp"; // comes with Next.js

const OUT = new URL("../public/photos/", import.meta.url);
const source = await readFile(new URL("../src/content/photos.ts", import.meta.url), "utf8");

/** The widths and the file names have to match src/lib/photo-files.ts. */
const { WIDTHS, largestWidth, fileName } = await import("../src/lib/photo-files.ts");

// Key, address and size of each record, read from the catalogue's text.
const records = [...source.matchAll(/^ {2}(\w+): \{\n([\s\S]*?)\n {2}\},$/gm)]
  .map(([, key, body]) => ({
    key,
    original: body.match(/original: "([^"]+)"/)?.[1],
    width: Number(body.match(/\bwidth: (\d+)/)?.[1]),
    height: Number(body.match(/\bheight: (\d+)/)?.[1]),
    credit: body
      .match(/commons\(([\s\S]*?)\)\s*,?\s*$/)?.[1]
      .match(/"[^"]*"/g)
      ?.map((part) => part.slice(1, -1)),
  }))
  .filter((r) => r.original);

const args = process.argv.slice(2);
await mkdir(OUT, { recursive: true });
const present = new Set(await readdir(OUT));
const todo = records.filter((r) => (args.length === 0 ? !present.has(`${fileName(r.key)}-share.jpg`) : args[0] === "--all" || args.includes(r.key)));

const contact = process.env.PHOTOS_CONTACT;
if (todo.length > 0 && !contact) {
  console.error("Set PHOTOS_CONTACT to the web or email address Wikimedia can reach you at.");
  process.exit(1);
}

const pause = (ms) => new Promise((done) => setTimeout(done, ms));

let refused = false;

async function download(url) {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, { headers: { "User-Agent": `valley-guide-photos/1.0 (${contact})` } });
    if (response.ok) return Buffer.from(await response.arrayBuffer());
    if (/robot policy/i.test(await response.text())) {
      refused = true;
      throw new Error(`refused under Wikimedia's robot policy, https://w.wiki/4wJS (${url})`);
    }
    if (attempt === 5 || (response.status !== 429 && response.status < 500)) throw new Error(`${response.status} ${url}`);
    // Longer each time, and never sooner than the server asks.
    await pause(1000 * Math.max(Number(response.headers.get("retry-after")) || 0, 10 * 2 ** (attempt - 1)));
  }
}

let total = 0;
let done = 0;
const missing = [];
for (const r of todo) {
  const max = largestWidth(r.width, r.height);
  // Commons keeps thumbnails at a few standard widths; a file no bigger than that is linked as it is.
  const image = await download(r.original.replace(/\/\d+px-([^/]+)$/, `/${max}px-$1`)).catch((error) => {
    console.log(r.key, "not fetched:", error.message);
    missing.push(r.key);
  });
  if (refused) break;
  if (!image) continue;
  const save = async (name, buffer) => {
    await writeFile(new URL(name, OUT), buffer);
    total += buffer.length;
  };
  for (const width of WIDTHS.filter((w) => w <= max)) {
    await save(`${fileName(r.key)}-${width}.webp`, await sharp(image).rotate().resize({ width }).webp({ quality: width > 960 ? 68 : 74, effort: 6 }).toBuffer());
  }
  await save(`${fileName(r.key)}-share.jpg`, await sharp(image).rotate().resize(1200, 630, { fit: "cover" }).jpeg({ quality: 76, mozjpeg: true }).toBuffer());
  console.log(r.key, max);
  done += 1;
  await pause(20_000);
}
// The credits travel with the files.
const credits = records.map(({ key, credit: [author, license, page, licenseUrl] = [] }) => {
  if (!author || !license || !page) throw new Error(`No credit found for ${key}`);
  return `${fileName(key)}\n  ${author}, ${license}${licenseUrl ? ` (${licenseUrl})` : ""}\n  ${page}\n`;
});
await writeFile(new URL("credits.txt", OUT), `Photos from Wikimedia Commons, resized and converted for this site.\nEach keeps its author's licence; keep these credits with the files.\n\n${credits.join("\n")}`);

console.log(`${done} of ${records.length} photos, ${(total / 1e6).toFixed(1)} MB written`);
if (missing.length > 0) {
  console.log(refused ? "Stopped: read the policy, or ask Wikimedia, before running this again." : "Run it again later for the rest.");
  process.exitCode = 1;
}
