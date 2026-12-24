# Hand-over

For whoever takes this concept on: how to make it yours, what is in the box, whose rights apply, and
what is still open.

## Make it yours

| What | Where |
| --- | --- |
| Name, wordmark, region line | `src/config/brand.ts` (`name`, `wordmark`, `region`) |
| Who runs it (footer, structured data) | `src/config/brand.ts` (`host`); `null` today: nobody |
| Contact shown on the concept page | `NEXT_PUBLIC_CONTACT_EMAIL` at build time; empty = none shown |
| Web address | `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_BASE_PATH` at build time |
| Colours | The tokens at the top of `src/app/globals.css`; map pin colours in `src/components/explore/types.ts` (`groupColor`); browser colour in `brand.ts` |
| Typefaces | `src/app/[lang]/layout.tsx` |
| Icons | `scripts/icons.mjs` draws `public/icons/` and `src/app/apple-icon.png`; `src/app/icon.svg` |
| Interface texts | `src/i18n/messages/en.ts`, `sq.ts`, `cnr.ts` |
| Languages | `src/i18n/config.ts`, plus a messages file and the language's fields in the content |

The standing texts that call this a concept are `meta.independent` in the messages files, and
`aboutPlatform` and `partners` in `src/content/pages.ts`. Change them once there is an operator.
If the operator also owns a listed business, set `disclosure: "platform-host"` on that listing: its
page, card and map entry then say so.

## Another region

1. **Map settings**: `src/config/region.ts` (base town, how far the map can wander, camera views).
2. **Records**: `src/content/` (places, routes, businesses, tours, itineraries, hunts, guides,
   services, history, pages) and their sources in `sources.ts`. Photos: `photos.ts`, then
   `node scripts/photos.mjs` makes the site's own copies. Area names are in `types.ts`
   (`AreaId`) and in the messages files. Texts that name the base town, such as "from Gusinje", are
   in the messages files too.
3. **Skyline**: set the centre and peaks in `scripts/skyline.mjs`, then `node scripts/skyline.mjs`.
   Page headers, drawn tiles and the home page use it.
4. **Model of the valley**: `scripts/valley-model.mjs` (area, places, rivers, glacier lines), the texts in
   `src/content/valley-story.ts` and the views in `src/components/valley/state.ts`, then
   `node scripts/valley-stills.mjs`. Without a story to tell, remove `ValleyStory` from the home page.
5. **Seasons from above**: pick four clear days and the frame in `scripts/seasons.py`, the squares in
   `scripts/season-tiles.py`, and run both; put the squares in `seasons` in `src/config/region.ts` and
   the days, frame, labels and texts in `src/content/seasons.ts`. After a build, set the towns in
   `scripts/spot-stills.mjs` and run it, then `scripts/screens.mjs`. To do without: `seasons: null` in
   `region.ts` keeps the map drawn; take `Seasons` off the About, Films and packing pages.
6. **Films**: `src/content/films.ts`, then `node scripts/films.mjs` to check them.
7. **Businesses from open data**: set the box and areas in `scripts/import-overture.py` and run it.
8. `npm test` checks references, sources, coordinates, translations and every main flow. Some
   end-to-end tests name places of this region and need the new ones.

## What is included, and whose rights apply

| Part | Licence or owner | What that means |
| --- | --- | --- |
| Code, texts, drawn illustrations, page design | Made for this project; the repository carries no licence file | Settle the transfer or licence in the sale agreement |
| 30 landscape photos | Wikimedia Commons authors: CC BY, CC BY-SA, CC0, public domain (each listed on `/credits`); resized copies are in `public/photos` | Not anyone's to sell. They can stay in use with their credits; edited CC BY-SA photos keep that licence |
| Map data | OpenStreetMap contributors (ODbL), via OpenFreeMap | Attribution stays on the map |
| Satellite pictures (seasons on the map, "The year from above", views of places and listings) | Made for this project from Copernicus Sentinel-2 data (free, also for commercial use) | Keep the line "Contains modified Copernicus Sentinel data [year]"; the views also show OpenStreetMap data |
| 28 films | Their makers, on YouTube | Only links and an embedded player, no copies. Not part of the package; ask a maker before any other use |
| Elevation | Mapzen terrain tiles (SRTM and others) on AWS Open Data | Attribution stays on the map |
| 50 business entries | Overture Maps Foundation (CDLA Permissive 2.0) | Attribution stays; every entry is marked "not checked" |
| 5 accommodation entries | Names and types read from the Gusinje Tourism Organisation's public pages | Facts only; no text, photo or logo was copied |
| Software | Next.js, React and qrcode (MIT); MapLibre GL and maplibre-contour (BSD-3-Clause); Leaflet (BSD-2-Clause) | Keep the licence notices |
| Typefaces | Fraunces and Manrope (SIL Open Font License) | Free to use and self-host, not to sell on their own |

No logo, trademark, photo or text of any business or tourism organisation is part of the package.
This table records where things come from; it is not legal advice.

**Hand over a clean copy, not this repository's history.** Earlier commits contain material that is
not part of the concept, including a business's name, contact details and photo links. This makes a
copy of the current files without the history:

```bash
git archive --format=zip --output=valley-guide.zip HEAD
```

## What is not included

- An operator, a domain, a hosting account or any service account. The site is static files.
- A running backend. Reviews, submissions and claims work as a preview only; `backend/` holds the
  database design with its permission rules and tests.
- Agreements with anyone in the region. None has been asked, and none has approved this.
- Content checked on the ground, and reviewed Albanian and Montenegrin texts. The site says so where
  it matters, and [LAUNCH.md](LAUNCH.md) lists what to check.

## Showing it to someone

Build with `NEXT_PUBLIC_DEMO=true` and `NEXT_PUBLIC_NOINDEX=true`: the guide is then full of labelled
sample listings and stays out of search engines. Start at `/en/partners/` (the concept), then
`/en/explore/`, `/en/hunt/` and `/en/plan/`. The demo listings are invented and say so on every view;
a build without the flag contains none of them.
