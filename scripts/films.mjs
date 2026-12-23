/**
 * Asks YouTube about every film in src/content/films.ts: is it still there,
 * may other sites show it, and does it still have the title and channel noted
 * here? Uses YouTube's public oEmbed address, which exists for this, one film
 * at a time.
 *
 *   node scripts/films.mjs            every film in the list
 *   node scripts/films.mjs ID [ID…]   these films (to look at new ones)
 *
 * Behind a proxy, set NODE_USE_ENV_PROXY=1.
 */

import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../src/content/films.ts", import.meta.url), "utf8");
const text = (block, key) => {
  const match = block.match(new RegExp(`\\b${key}: ("(?:[^"\\\\]|\\\\.)*")`));
  return match ? JSON.parse(match[1]) : undefined;
};
const listed = [...source.matchAll(/^ {2}\{\n([\s\S]*?)\n {2}\},$/gm)].map(([, block]) => ({
  id: text(block, "id"),
  title: text(block, "title"),
  channel: text(block, "channel"),
  channelUrl: text(block, "channelUrl"),
}));

const asked = process.argv.slice(2);
const films = asked.length > 0 ? asked.map((id) => listed.find((f) => f.id === id) ?? { id }) : listed;

let wrong = 0;
for (const film of films) {
  const page = `https://www.youtube.com/watch?v=${film.id}`;
  const response = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(page)}`);
  if (!response.ok) {
    const why = { 400: "no such film", 401: "may not be shown on other sites", 403: "may not be shown on other sites, or private", 404: "gone" };
    console.log(`${film.id}  ${response.status} ${why[response.status] ?? response.statusText}${film.title ? `  (${film.title})` : ""}`);
    wrong++;
  } else {
    const now = await response.json();
    now.title = now.title.replace(/\s+/g, " ").trim();
    const changes = film.title
      ? [
          now.title !== film.title && `title is now ${JSON.stringify(now.title)}`,
          now.author_name !== film.channel && `channel is now ${JSON.stringify(now.author_name)}`,
          now.author_url !== film.channelUrl && `channel's address is now ${now.author_url}`,
        ].filter(Boolean)
      : [];
    if (changes.length > 0) wrong++;
    console.log(film.title ? `${film.id}  ${changes.join("; ") || "ok"}` : [film.id, now.title, now.author_name, now.author_url, `${now.width}x${now.height}`].join(" | "));
  }
  await new Promise((done) => setTimeout(done, 400));
}
console.log(wrong > 0 ? `${wrong} of ${films.length} need a look.` : `All ${films.length} are fine.`);
process.exitCode = wrong > 0 ? 1 : 0;
