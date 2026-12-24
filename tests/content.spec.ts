/**
 * Content integrity: every reference resolves, every fact has a source, and
 * the rules in src/content/types.ts hold (no invented ratings, WhatsApp only
 * when approved, coordinates inside the region, honest statuses).
 */
import { expect, test } from "@playwright/test";

import { existsSync, readdirSync } from "node:fs";

import { validateStyleMin } from "@maplibre/maplibre-gl-style-spec";
import type { StyleSpecification } from "maplibre-gl";

import { brand } from "../src/config/brand";
import { decorateBaseStyle, reliefStyle } from "../src/components/map/mapStyle";
import { businesses, guides, hunts, itineraries, places, routes, tours } from "../src/content";
import { demoBusinesses, demoEvents } from "../src/content/demo";
import { aboutPlatform, aboutRegion, partners } from "../src/content/pages";
import { culture, timeline } from "../src/content/history";
import { services } from "../src/content/services";
import { allSources, sources } from "../src/content/sources";
import { commonsPhotos } from "../src/content/photos";
import { films, filmsChecked } from "../src/content/films";
import { seasonFrame, seasonPicture, seasonPlaces, seasons } from "../src/content/seasons";
import spotList from "../src/content/spots.json";
import { valleyModel } from "../src/content/valley-model";
import { chapters, iceStages, topics, valleyVerification } from "../src/content/valley-story";
import type { Photo } from "../src/content/types";
import imageLoader from "../src/lib/image-loader";
import { fileName, WIDTHS } from "../src/lib/photo-files";
import { businessPhoto, spotSeasons } from "../src/lib/spots";
import { localTime, sunPosition } from "../src/lib/sun";
import { utm } from "../src/lib/utm";
import { clearBearing, clearPitch, easedPitch } from "../src/components/map/ground";
import { SEASON_TILES } from "../src/components/map/seasonLayer";
import { metresPerPixel, scaleFor } from "../src/components/map/smooth";
import { points, storySteps, sunDay } from "../src/components/valley/state";
import { locales } from "../src/i18n/config";
import { cnr } from "../src/i18n/messages/cnr";
import { en } from "../src/i18n/messages/en";
import { sq } from "../src/i18n/messages/sq";

const placeSlugs = new Set(places.map((p) => p.slug));
const businessSlugs = new Set(businesses.map((b) => b.slug));
const routeSlugs = new Set(routes.map((r) => r.slug));
const guideSlugs = new Set(guides.map((g) => g.slug));

function expectSource(id: string, where: string) {
  expect(sources[id], `${where}: unknown source "${id}"`).toBeTruthy();
}

test("slugs are unique and URL-safe", () => {
  for (const list of [places, businesses, routes, guides, tours, itineraries]) {
    const slugs = list.map((r) => r.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  }
});

test("source ids are unique and every cited source exists", () => {
  const ids = allSources.map((s) => s.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const s of allSources) {
    expect(s.accessed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    if (s.url) expect(s.url).toMatch(/^https?:\/\//);
  }
  for (const r of [...places, ...businesses, ...routes, ...guides, ...tours, ...itineraries]) {
    for (const id of r.verification.sources) expectSource(id, `${r.kind}:${r.slug}`);
  }
  for (const p of places) {
    for (const id of p.location?.sources ?? []) expectSource(id, `place:${p.slug} location`);
    for (const id of p.officialLinks ?? []) expectSource(id, `place:${p.slug} official`);
  }
  for (const b of businesses) {
    for (const id of b.listings ?? []) expectSource(id, `business:${b.slug} listing`);
    for (const id of b.location?.sources ?? []) expectSource(id, `business:${b.slug} location`);
  }
  for (const r of routes) {
    for (const f of [r.distanceKm, r.ascentM, r.duration, r.difficulty, r.seasonality]) if (f) expectSource(f.source, `route:${r.slug}`);
    for (const id of [...r.officialLinks, ...(r.permits?.sources ?? [])]) expectSource(id, `route:${r.slug}`);
  }
  for (const g of guides) for (const s of g.sections) for (const id of s.sources) expectSource(id, `guide:${g.slug}`);
  for (const section of [...aboutRegion.sections, ...aboutPlatform.sections, ...partners.sections]) for (const id of section.sources ?? []) expectSource(id, "pages");
});

test("cross-references point at real records", () => {
  for (const p of places) for (const r of p.routes ?? []) expect(routeSlugs.has(r), `place ${p.slug} → route ${r}`).toBe(true);
  for (const b of businesses) {
    for (const n of b.nearby) expect(placeSlugs.has(n), `business ${b.slug} → place ${n}`).toBe(true);
    if (b.partOf) expect(businessSlugs.has(b.partOf)).toBe(true);
  }
  for (const r of routes) {
    for (const p of r.places) expect(placeSlugs.has(p), `route ${r.slug} → place ${p}`).toBe(true);
    if (r.start?.place) expect(placeSlugs.has(r.start.place)).toBe(true);
  }
  for (const t of tours)
    for (const s of t.stops) if (s.ref) expect((s.ref.kind === "place" ? placeSlugs : businessSlugs).has(s.ref.slug), `tour ${t.slug} → ${s.ref.slug}`).toBe(true);
  const sets = { place: placeSlugs, business: businessSlugs, route: routeSlugs, guide: guideSlugs };
  for (const i of itineraries) for (const d of i.days) for (const s of d.stops) expect(sets[s.ref.kind].has(s.ref.slug), `itinerary ${i.slug} → ${s.ref.slug}`).toBe(true);
});

test("coordinates are inside the region and carry sources", () => {
  for (const r of [...places, ...businesses]) {
    if (!r.location) continue;
    expect(r.location.lat, r.slug).toBeGreaterThan(42.3);
    expect(r.location.lat, r.slug).toBeLessThan(42.75);
    expect(r.location.lng, r.slug).toBeGreaterThan(19.6);
    expect(r.location.lng, r.slug).toBeLessThan(20.1);
    expect(r.location.sources.length, r.slug).toBeGreaterThan(0);
  }
});

test("tour cameras point only at mapped places", () => {
  for (const tour of tours) {
    for (const stop of tour.stops) {
      if (typeof stop.view === "string") continue;
      expect(places.find((p) => p.slug === (stop.view as { place: string }).place)?.location, `${tour.slug} → ${stop.view.place}`).toBeTruthy();
    }
  }
});

test("listings follow the directory rules", () => {
  for (const b of businesses) {
    expect(b.sponsored).toBe(false);
    for (const phone of b.contact.phones ?? []) {
      if (phone.whatsapp) {
        expect(phone.whatsapp.approved).toBe(true);
        expectSource(phone.whatsapp.source, `${b.slug} whatsapp`);
      }
    }
    if (b.hours) expect(b.hours.asOf).toMatch(/^\d{4}-\d{2}/);
    if (b.prices) expect(b.prices.asOf).toMatch(/^\d{4}-\d{2}/);
    // Self-reported listings must be owned by the business; unclaimed ones carry no contact copied from elsewhere.
    if (!b.claimed && b.categories[0] !== "visitor-info") {
      expect(b.contact.phones, `${b.slug} unclaimed listing has a phone number`).toBeUndefined();
      expect(b.contact.email, `${b.slug} unclaimed listing has an email`).toBeUndefined();
    }
  }
  // A concept without an operator can't have a listing that belongs to one.
  if (!brand.host) for (const b of businesses) expect(b.disclosure, b.slug).toBeUndefined();
});

test("businesses from open map data say so and carry nothing copied beyond name, type, position and own pages", () => {
  const open = businesses.filter((b) => b.origin?.kind === "open-data");
  expect(open.length).toBeGreaterThan(0);
  for (const b of open) {
    expect(b.verification.status, b.slug).toBe("unverified");
    expect(b.verification.sources).toContain("overture-places");
    expect(b.claimed).toBe(false);
    expect(b.contact.phones, `${b.slug} phone`).toBeUndefined();
    expect(b.contact.email, `${b.slug} email`).toBeUndefined();
    expect(b.photos).toHaveLength(0);
    expect(b.hours).toBeUndefined();
    expect(b.prices).toBeUndefined();
    if (b.location) {
      expect(b.location.status).toBe("unverified");
      // Inside the valley and Plav, on the Montenegrin side.
      expect(b.location.lat).toBeGreaterThan(42.44);
      expect(b.location.lat).toBeLessThan(42.62);
      expect(b.location.lng).toBeGreaterThan(19.7);
      expect(b.location.lng).toBeLessThan(19.97);
    }
  }
  // No business is listed twice (curated and open data).
  const names = businesses.map((b) => b.name.toLowerCase().replace(/[^a-z]/g, ""));
  expect(new Set(names).size).toBe(names.length);
});

test("demo content (preview builds) is labelled, invents no contacts or ratings, and stays apart from real listings", () => {
  const real = new Set(businesses.filter((b) => b.origin?.kind !== "demo").map((b) => b.name.toLowerCase().replace(/[^a-z]/g, "")));
  const slugs = new Set(businesses.filter((b) => b.origin?.kind !== "demo").map((b) => b.slug));
  for (const b of demoBusinesses) {
    expect(b.origin?.kind, b.slug).toBe("demo");
    expect(b.slug.startsWith("demo-"), b.slug).toBe(true);
    expect(slugs.has(b.slug)).toBe(false);
    expect(real.has(b.name.toLowerCase().replace(/[^a-z]/g, "")), `${b.name} looks like a real listing`).toBe(false);
    expect(b.contact.phones).toBeUndefined();
    expect(b.contact.email).toBeUndefined();
    expect(b.contact.website).toBeUndefined();
    expect(b.verification.status).toBe("unverified");
    for (const photo of b.photos) {
      expect(photo.rights).toBe("illustration");
      expect(existsSync(`public${photo.src.replace(/^\/[^/]+(?=\/illustrations)/, "")}`), photo.src).toBe(true);
    }
    expect(b.location, b.slug).not.toBeNull();
    expect(b.location!.lat).toBeGreaterThan(42.44);
    expect(b.location!.lat).toBeLessThan(42.62);
    for (const field of [b.summary, ...(b.prices ? [b.prices.text] : []), ...(b.hours ? [b.hours.text] : [])]) {
      expect(field.sq, b.slug).toBeTruthy();
      expect(field.cnr, b.slug).toBeTruthy();
    }
    // Prices and hours are examples, and say so.
    if (b.prices) expect(b.prices.text.en).toMatch(/^Example/);
    if (b.hours) expect(b.hours.text.en).toMatch(/^Example/);
    for (const n of b.nearby) expect(placeSlugs.has(n), `${b.slug} → ${n}`).toBe(true);
  }
  for (const e of demoEvents) expect(e.when.en).toMatch(/^Example/);
});

test("routes never imply navigable tracks or unverified status", () => {
  for (const r of routes) {
    expect(r.track).toBe("none");
    if (r.status === "published") {
      for (const f of [r.distanceKm, r.ascentM, r.duration, r.difficulty, r.seasonality]) expect(f, `${r.slug} published without all key facts`).toBeTruthy();
      expect(r.verification.status).toBe("field-verified");
    }
    if (r.type === "cross-border") expect(r.permits, `${r.slug} needs permit guidance`).toBeTruthy();
    if (r.type === "canyon") expect(r.guide).toBe("required");
  }
});

test("the site has its own copy of every photo, in every width it asks for", () => {
  for (const [key, photo] of Object.entries(commonsPhotos)) {
    const largest = Number(photo.src.match(/-(\d+)\.webp$/)?.[1]);
    for (const width of WIDTHS.filter((w) => w <= largest)) {
      const file = `public${imageLoader({ src: photo.src, width })}`;
      expect(file).toBe(`public/photos/${fileName(key)}-${width}.webp`);
      expect(existsSync(file), `${file}: run scripts/photos.mjs`).toBe(true);
    }
    expect(existsSync(`public${photo.share}`), `${photo.share}: run scripts/photos.mjs`).toBe(true);
  }
});

test("photos carry credits and rights", () => {
  const photos: Photo[] = [...places.flatMap((p) => p.photos), ...businesses.flatMap((b) => b.photos)];
  for (const p of photos) {
    expect(p.credit.author.length).toBeGreaterThan(1);
    expect(p.credit.href).toMatch(/^https:\/\//);
    expect(p.alt.length).toBeGreaterThan(10);
    if (p.rights === "free-licence" && p.credit.license !== "Public domain") expect(p.credit.licenseUrl, p.src).toMatch(/^https:\/\/creativecommons\.org\//);
  }
  // Nothing is shown before its rights are settled; a business's own photos stay on its listing.
  for (const p of photos) expect(p.rights, p.src).not.toBe("owner-pending");
  for (const p of places) for (const photo of p.photos) expect(photo.rights).toBe("free-licence");
});

test("text exists in all three languages", () => {
  for (const p of places) {
    for (const field of [p.name, p.summary]) {
      expect(field.sq, `${p.slug} sq`).toBeTruthy();
      expect(field.cnr, `${p.slug} cnr`).toBeTruthy();
    }
    expect(p.description.sq?.length).toBe(p.description.en.length);
    expect(p.description.cnr?.length).toBe(p.description.en.length);
  }
  for (const r of [...businesses, ...routes, ...guides, ...tours, ...itineraries]) {
    expect(r.translations.sq, `${r.slug}`).toBeTruthy();
    expect(r.translations.cnr, `${r.slug}`).toBeTruthy();
  }
});

test("UI translations are complete and not just English copies", () => {
  const flat = (o: unknown, prefix = ""): [string, string][] =>
    typeof o === "string"
      ? [[prefix, o]]
      : Array.isArray(o)
        ? o.flatMap((v, i) => flat(v, `${prefix}[${i}]`))
        : Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => flat(v, prefix ? `${prefix}.${k}` : k));
  const english = new Map(flat(en));
  for (const [name, dict] of [
    ["sq", sq],
    ["cnr", cnr],
  ] as const) {
    const entries = flat(dict);
    const keys = new Set(entries.map(([k]) => k.replace(/\[\d+\]$/, "")));
    for (const k of english.keys()) expect(keys.has(k.replace(/\[\d+\]$/, "")), `${name} missing ${k}`).toBe(true);
    // Allow identical short strings (codes, names like "Wi-Fi"); flag long untranslated ones.
    // home.welcome greets in all three languages at once.
    const same = entries.filter(([k, v]) => english.get(k) === v && v.length > 18 && !k.startsWith("verification.owners") && k !== "home.welcome");
    expect(same.map(([k]) => k), `${name}: strings still in English`).toEqual([]);
    expect(dict.meta.status, `${name} must stay marked for review until a fluent editor checks it`).toBe("unreviewed");
  }
});

test("useful services: sources exist, all languages, official numbers only", () => {
  const langs = ["en", "sq", "cnr"] as const;
  for (const service of services) {
    for (const id of service.verification.sources) expect(sources[id], `${service.slug} → ${id}`).toBeTruthy();
    for (const lang of langs) {
      expect(service.name[lang], `${service.slug} name ${lang}`).toBeTruthy();
      expect(service.summary[lang], `${service.slug} summary ${lang}`).toBeTruthy();
      if (service.facts) expect(service.facts[lang]?.length, `${service.slug} facts ${lang}`).toBe(service.facts.en.length);
      if (service.hours) expect(service.hours[lang], `${service.slug} hours ${lang}`).toBeTruthy();
    }
    // Phone numbers only where an official source publishes them (emergency numbers); no listing phones.
    for (const phone of service.phones ?? []) expect(["112", "122", "123", "124"]).toContain(phone.number);
    if (service.slug !== "local-guides") expect(service.verification.sources.length, service.slug).toBeGreaterThan(0);
  }
});

test("history and culture: every entry is sourced and in all three languages", () => {
  for (const entry of [...timeline, ...culture]) {
    expect(entry.sources.length, entry.title.en).toBeGreaterThan(0);
    for (const id of entry.sources) expect(sources[id], `${entry.title.en} → ${id}`).toBeTruthy();
    for (const lang of ["en", "sq", "cnr"] as const) {
      expect(entry.title[lang], `${entry.title.en} ${lang}`).toBeTruthy();
      expect(entry.body[lang]?.length, `${entry.title.en} ${lang}`).toBe(entry.body.en.length);
    }
  }
});

test("journeys and tours share the ?tour= link: slugs never collide", () => {
  const slugs = [...tours.map((t) => t.slug), ...itineraries.map((i) => i.slug)];
  expect(new Set(slugs).size).toBe(slugs.length);
});

test("the map's own layers (height tint, contours, paths, peaks) make a valid style over the base map and on their own", () => {
  const layer = (id: string, type: "background" | "fill" | "line" | "symbol", sourceLayer?: string) =>
    ({ id, type, ...(sourceLayer ? { source: "openmaptiles", "source-layer": sourceLayer } : {}) }) as StyleSpecification["layers"][number];
  const base: StyleSpecification = {
    version: 8,
    glyphs: "https://example.test/fonts/{fontstack}/{range}.pbf",
    sources: { openmaptiles: { type: "vector", url: "https://example.test/tiles.json" } },
    layers: [
      layer("background", "background"),
      layer("landcover_wood", "fill", "landcover"),
      layer("water", "fill", "water"),
      layer("road_minor", "line", "transportation"),
      layer("road_one_way_arrow", "symbol", "transportation"),
      layer("poi_r1", "symbol", "poi"),
      layer("poi_transit", "symbol", "poi"),
      layer("label_village", "symbol", "place"),
    ],
  };
  const contours = "contour://valley/{z}/{x}/{y}";
  const decorated = decorateBaseStyle(base, contours);
  for (const style of [decorated, decorateBaseStyle(base, null), reliefStyle(contours), reliefStyle(null)]) {
    expect(validateStyleMin(style).map((e) => e.message)).toEqual([]);
  }
  const ids = decorated.layers.map((l) => l.id);
  // Tint and contours under the water; paths over the roads and under the names; peaks on top.
  expect(ids.indexOf("valley-relief")).toBeLessThan(ids.indexOf("water"));
  expect(ids.indexOf("valley-contour-lines")).toBeLessThan(ids.indexOf("water"));
  expect(ids.indexOf("valley-trails")).toBeGreaterThan(ids.indexOf("road_minor"));
  expect(ids.indexOf("valley-trails")).toBeLessThan(ids.indexOf("road_one_way_arrow"));
  expect(ids.at(-1)).toBe("valley-peaks");
  // Shops and cafés from the base map stay hidden; bus and train stops stay.
  const find = (id: string) => decorated.layers.find((l) => l.id === id)!;
  expect(find("poi_r1").layout).toMatchObject({ visibility: "none" });
  expect(find("poi_transit").layout?.visibility).toBeUndefined();
  // The style passed in is left alone.
  expect(base.layers.find((l) => l.id === "poi_r1")).not.toHaveProperty("layout");
});

test("treasure hunts: every clue points to a real place, in all three languages, and no place is a clue twice in one hunt", () => {
  expect(hunts.length).toBeGreaterThanOrEqual(3);
  const slugs = new Set(hunts.map((h) => h.slug));
  expect(slugs.size).toBe(hunts.length);
  expect(slugs.has("passport")).toBe(false);
  for (const hunt of hunts) {
    expect(hunt.clues.length, hunt.slug).toBeGreaterThanOrEqual(3);
    const seen = new Set<string>();
    for (const clue of hunt.clues) {
      expect(places.some((p) => p.slug === clue.place), `${hunt.slug}: ${clue.place}`).toBe(true);
      expect(seen.has(clue.place), `${hunt.slug}: ${clue.place} twice`).toBe(false);
      seen.add(clue.place);
      for (const lang of ["en", "sq", "cnr"] as const) {
        expect(clue.clue[lang]?.length ?? 0, `${hunt.slug}: ${clue.place} ${lang}`).toBeGreaterThan(40);
        // A clue never gives the answer away by name.
        const place = places.find((p) => p.slug === clue.place)!;
        expect(clue.clue[lang]!.toLowerCase(), `${hunt.slug}: ${clue.place} ${lang} names the place`).not.toContain(place.name[lang]!.toLowerCase());
      }
    }
    for (const lang of ["en", "sq", "cnr"] as const) {
      expect(hunt.title[lang]).toBeTruthy();
      expect(hunt.intro[lang]).toBeTruthy();
    }
  }
});

test("the model of the valley: places where the guide has them, sources known, pictures there", () => {
  for (const [slug, p] of Object.entries(valleyModel.places)) {
    const place = places.find((x) => x.slug === slug);
    expect(place, `model: unknown place ${slug}`).toBeTruthy();
    expect([p.lat, p.lng], `model: ${slug} stands where the guide says`).toEqual([place!.location!.lat, place!.location!.lng]);
    expect(p.u > 0 && p.u < 1 && p.v > 0 && p.v < 1, `model: ${slug} is on it`).toBe(true);
  }
  for (const topic of topics) {
    for (const id of topic.sources) expectSource(id, `valley topic ${topic.id}`);
    for (const slug of topic.places) expect(placeSlugs.has(slug), `valley topic ${topic.id}: ${slug}`).toBe(true);
    for (const text of [topic.title, topic.body, topic.drawn]) expect(text.sq && text.cnr, `valley topic ${topic.id} in every language`).toBeTruthy();
  }
  for (const id of valleyVerification.sources) expectSource(id, "valley page");
  expect(chapters.map((c) => c.id)).toEqual(storySteps.slice(1, -1));
  for (const c of chapters) if (c.place) expect(placeSlugs.has(c.place), `story: ${c.place}`).toBe(true);
  for (const step of storySteps.slice(0, -1)) for (const tall of ["", "-tall"]) expect(existsSync(`public/valley/stills/${step}${tall}.webp`), `still ${step}${tall}`).toBe(true);
  for (const file of ["land.bin", "colours.webp", "colours-small.webp", "shape.webp", "shape-small.webp"]) expect(existsSync(`public/valley/${file}`), file).toBe(true);

  // The ice is as long as the study says, reaches past Vusanje, and draws back from stage to stage.
  expect(iceStages[0].reach).toEqual([12500, 5000]);
  const line = valleyModel.glaciers[0].line;
  expect(line[line.length - 1][3]).toBeGreaterThan(12500);
  for (let i = 1; i < iceStages.length; i++) expect(iceStages[i].reach[0]).toBeLessThan(iceStages[i - 1].reach[0]);
  expect(points.grbaja.h).toBeLessThan(1200);
});

test("the sun stands where it should, and the mountains shorten the day", () => {
  // Noon heights at 42.56° north: 90 − latitude ± the tilt of the Earth.
  const highest = (month: number, day: number) => Math.max(...Array.from({ length: 60 }, (_, i) => sunPosition(localTime(2026, month, day, 11 * 60 + i * 3), 42.56, 19.83).altitude));
  expect(highest(5, 21)).toBeCloseTo(70.9, 0);
  expect(highest(11, 21)).toBeCloseTo(24.0, 0);
  expect(highest(2, 20)).toBeCloseTo(47.4, 0);
  // Summer time: the same moment, an hour later on the clock.
  expect(localTime(2026, 6, 1, 720).toISOString()).toBe("2026-07-01T10:00:00.000Z");
  expect(localTime(2026, 0, 1, 720).toISOString()).toBe("2026-01-01T11:00:00.000Z");
  for (const slug of ["gusinje", "vusanje", "grbaja"] as const) {
    const winter = sunDay(slug, 11, 21);
    const summer = sunDay(slug, 5, 21);
    expect(winter.total).toBeGreaterThan(0);
    expect(summer.total).toBeGreaterThan(winter.total);
    expect(winter.first!).toBeLessThan(winter.last!);
  }
  // The deeper the valley, the shorter its winter day.
  expect(sunDay("grbaja", 11, 21).total).toBeLessThan(sunDay("vusanje", 11, 21).total);
  expect(sunDay("vusanje", 11, 21).total).toBeLessThan(sunDay("gusinje", 11, 21).total);
});

test("the map's distance scale", () => {
  // Zoom 0 shows the whole equator on 512 px; every step in halves it.
  expect(metresPerPixel(0, 0) * 512).toBeCloseTo(40075016.686, 0);
  expect(metresPerPixel(42.56, 11)).toBeCloseTo(metresPerPixel(42.56, 10) / 2, 6);
  for (const zoom of [9.5, 11, 12.3, 14, 17]) {
    const perPixel = metresPerPixel(42.56, zoom);
    const { label, width } = scaleFor(perPixel, 120);
    const [value, unit] = label.split("\u00a0");
    expect(Number(value) * (unit === "km" ? 1000 : 1) / perPixel, label).toBeCloseTo(width, 0);
    expect(width, label).toBeGreaterThan(55);
    expect(width, label).toBeLessThanOrEqual(120);
  }
});

test("the map's camera stays above the mountains, without jerks", () => {
  const at = { lat: 42.52, lng: 19.84, pitch: 66, bearing: 0, elevation: 1300 };
  const distance = 1100;
  // Room behind: nothing changes. A slope rising to the south, where the camera stands: it looks down more steeply.
  expect(clearPitch(at, distance, () => 1300)).toBe(66);
  const slope = (_lng: number, lat: number) => 1300 + Math.max(0, at.lat - lat) * 110570 * 0.7;
  const pitch = clearPitch(at, distance, slope);
  expect(pitch).toBeLessThan(60);
  expect(pitch).toBeGreaterThan(20);
  const back = (distance * Math.sin((pitch * Math.PI) / 180)) / 110570;
  expect(1300 + distance * Math.cos((pitch * Math.PI) / 180) - slope(at.lng, at.lat - back)).toBeGreaterThanOrEqual(69);

  // A ridge between the camera and the place counts too, even with free air where the camera stands.
  const ridge = (_lng: number, lat: number) => (Math.abs((at.lat - lat) * 110570 - 400) < 120 ? 1600 : 1300);
  expect(clearPitch(at, distance, ridge)).toBeLessThan(60);

  // With that ridge to the south, the place is seen from the nearest side that is free; without it, from the wanted one.
  const wall = (lng: number, lat: number) => (at.lat - lat > 0.0015 && Math.abs(lng - at.lng) < 0.004 ? 2600 : 1300);
  const turned = clearBearing(at, distance, wall);
  expect(clearPitch({ ...at, bearing: turned }, distance, wall)).toBeGreaterThan(at.pitch - 7);
  expect(clearBearing(at, distance, () => 1300)).toBe(at.bearing);

  // One movement past the slope, its end, and at once the next one from the flattened view.
  const eased = easedPitch();
  const shown = [66];
  for (let i = 0; i < 60; i++) shown.push(eased(66, pitch, 16));
  expect(shown.at(-1)).toBeCloseTo(pitch, 1);
  const flat = shown.at(-1)!;
  for (let i = 0; i < 20; i++) shown.push(eased(flat, Math.min(flat, pitch), 16));
  expect(shown.at(-1)).toBeCloseTo(flat, 1);
  // Past the slope it comes back to the wanted view.
  for (let i = 0; i < 20; i++) shown.push(eased(flat + i * 0.3, flat + i * 0.3, 16));
  for (let i = 1; i < shown.length; i++) expect(Math.abs(shown[i] - shown[i - 1]), `frame ${i}`).toBeLessThan(6);
});

test("films: each once, on real places and walks, with its maker's own page", () => {
  expect(new Set(films.map((f) => f.id)).size).toBe(films.length);
  expect(filmsChecked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  for (const film of films) {
    expect(film.id).toMatch(/^[\w-]{11}$/);
    expect(film.title.trim().length, film.id).toBeGreaterThan(3);
    expect(film.channel.trim().length, film.id).toBeGreaterThan(1);
    expect(film.channelUrl, film.id).toMatch(/^https:\/\/www\.youtube\.com\/@/);
    for (const slug of film.places) expect(placeSlugs.has(slug), `${film.id} → place ${slug}`).toBe(true);
    for (const slug of film.routes ?? []) expect(routeSlugs.has(slug), `${film.id} → walk ${slug}`).toBe(true);
    if (film.cover) expect(commonsPhotos[film.cover], film.id).toBeTruthy();
  }
  expect(films.filter((f) => f.home).length).toBe(5);
});

test("the year from above: pictures in every width, places inside the frame", () => {
  // Gusinje, worked out with PROJ (EPSG:32634).
  const gusinje = utm(42.5617, 19.8339, 34);
  expect(Math.abs(gusinje.x - 404_280)).toBeLessThan(1);
  expect(Math.abs(gusinje.y - 4_712_803)).toBeLessThan(1);
  expect((seasonFrame.east - seasonFrame.west) / (seasonFrame.north - seasonFrame.south)).toBeCloseTo(1.5, 5);
  for (const s of seasons) {
    expect(s.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const width of WIDTHS.filter((w) => w <= 1920)) {
      const file = imageLoader({ src: seasonPicture(s.id), width });
      expect(existsSync(`public${file.slice(brand.basePath.length)}`), file).toBe(true);
    }
  }
  for (const { slug, at } of seasonPlaces) {
    const place = places.find((p) => p.slug === slug);
    expect(place, slug).toBeTruthy();
    if (at) continue;
    const { x, y } = utm(place!.location!.lat, place!.location!.lng, 34);
    expect(x > seasonFrame.west && x < seasonFrame.east && y > seasonFrame.south && y < seasonFrame.north, slug).toBe(true);
  }
});

test("the season on the 3D map: a file for every square it may ask for", () => {
  const column = (lng: number, z: number) => Math.floor(((lng + 180) / 360) * 2 ** z);
  const row = (lat: number, z: number) => Math.floor(((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * 2 ** z);
  for (const { minzoom, maxzoom, bounds } of Object.values(SEASON_TILES))
    for (let z = minzoom; z <= maxzoom; z++)
      for (let x = column(bounds[0], z); x <= column(bounds[2], z); x++)
        for (let y = row(bounds[3], z); y <= row(bounds[1], z); y++)
          for (const s of seasons) expect(existsSync(`public/tiles/${s.id}/${z}/${x}/${y}.webp`), `${s.id} ${z}/${x}/${y}`).toBe(true);
});

test("views from the air: every listing has a picture, each in three widths, and says what it is", () => {
  const files = new Set(readdirSync("public/spots"));
  const list = new Map(Object.entries(spotList));
  for (const name of list.keys()) for (const width of [330, 640, 960]) expect(files.has(`${name}-${width}.webp`), `${name} ${width}`).toBe(true);
  expect(files.size).toBe(list.size * 3);
  // Made from where the record is now, on the day the page names (else: node scripts/spot-stills.mjs).
  const made = (name: string, at: { lng: number; lat: number }, season: string) =>
    expect(list.get(name), name).toEqual({ at: [at.lng, at.lat], day: seasons.find((s) => s.id === season)!.date });
  for (const b of businesses) if (b.location && list.has(b.slug)) made(b.slug, b.location, "summer");
  for (const p of places) if (p.location) for (const s of seasons) made(`${p.slug}-${s.id}`, p.location, s.id);
  for (const b of businesses) {
    const photo = businessPhoto(b);
    // Without an area nobody knows where to look.
    if (!b.area && !b.location) continue;
    expect(photo, b.slug).toBeTruthy();
    if (b.photos.length) expect(photo).toBe(b.photos[0]);
    else expect(photo!.credit.kind, b.slug).toBe("aerial");
    // A pin only where the spot itself is known.
    if (photo!.src.includes("/area-")) expect(b.location, b.slug).toBeNull();
  }
  for (const p of places.filter((p) => p.location)) expect(spotSeasons(p.slug).map((s) => s.id), p.slug).toEqual(seasons.map((s) => s.id));
});

test("the concept page's pictures exist in every language and width", () => {
  for (const lang of locales) for (const part of partners.parts) for (const width of [330, 640, 960]) expect(existsSync(`public/screens/${lang}${part.path}-${width}.webp`), `${lang}${part.path}`).toBe(true);
});
