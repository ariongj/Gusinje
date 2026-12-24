# Valley Guide — a concept for a destination platform

A complete, multilingual visitor guide for a small destination, shown here with one real region as
its example: **Gusinje, Vusanje and the Prokletije** (Montenegro). A real-terrain 3D map that also
lies flat or reads as a list, place pages with sources, a treasure hunt with a hot-or-cold compass
and an explorer's passport, narrated tours and trip plans flown over the map, a trip planner, a
local directory, walks, travel tips, useful services, history and culture. English, Albanian and
Montenegrin.

It carries no operator's brand. The name is a working title; the name, operator, contact, colours
and region are set in `src/config/` and `src/app/globals.css` — see
**[docs/HANDOVER.md](docs/HANDOVER.md)** for how to make it yours, what is included and whose rights
apply. It is not an official tourism website and no tourism organisation or public body has
commissioned or endorsed it.

> **Status:** a working concept. The content was checked against published sources but not on the
> ground, the Albanian and Montenegrin texts are unreviewed drafts, the preview shows labelled demo
> listings, and reviews and submissions run in preview mode (nothing is sent or stored).
> [docs/LAUNCH.md](docs/LAUNCH.md) lists what a public launch still needs.

## Quick start

Requires Node.js 20.9+ (22 recommended).

```bash
npm install
npm run dev          # http://localhost:3000/en/
npm run build        # static export → out/
npm run serve        # serve out/ on http://localhost:4173
```

To try the GitHub Pages layout locally: build with `NEXT_PUBLIC_BASE_PATH=/Gusinje`, then
`BASE_PATH=/Gusinje npm run serve` and open <http://localhost:4173/Gusinje/en/>.

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Static export to `out/` (type-checks too) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm run check:content` | Content integrity: sources exist, references resolve, coordinates in the region, directory rules, translations complete |
| `npm run test:schema` | Backend schema permission checks in PGlite |
| `npm run test:e2e` | Playwright against the built site (desktop, phone, no-WebGL, offline, axe) — run `npm run build` first |
| `npm test` | All of the above |

## How it is built

**Next.js 16** (App Router, static export), **React 19**, **TypeScript**, **CSS Modules**,
**MapLibre GL** (the 3D and flat map), **Leaflet** (a simple map for browsers without WebGL),
**qrcode** (build-time QR codes). No server, no database, no cookies, no analytics.

```
src/
  app/[lang]/          every page, per language (en, sq, cnr); app/(root) picks a language
  content/             the content model — one record per place, listing, route, tour, guide,
                       itinerary, service; history.ts (timeline, culture); sources.ts;
                       photos.ts (credits and rights); pages.ts (long text)
  config/              brand.ts (name, operator, contact, address), region.ts (map settings), nav.ts
  i18n/                languages, UI strings (messages/en|sq|cnr.ts), helpers
  components/
    explore/           Explorer (3D + map + list), legend, info panel, place strip; Leaflet fallback map
    map/               the real-terrain map (MapLibre): styles, terrain, markers, camera flights
    tour/              guided-tour hook and narrator card
    content/           cards, verification panel, sources, share/QR, filters, reviews preview
    plan/              My Trip planner, shared trips
    contribute/ admin/ search/ layout/ ui/
  lib/                 trip store (localStorage), SEO/JSON-LD, search index, explorer data
backend/               Phase 3 schema (Supabase/Postgres + RLS) and its tests — not deployed
docs/HANDOVER.md       make it your own; what is included and whose rights apply
docs/PLAN.md           sitemap, data model, phases, backend options
docs/LAUNCH.md         what must happen before a public launch
tests/                 content integrity + end-to-end tests
```

### The content model

Everything the site shows is a typed record in `src/content/` (see `types.ts`). The 3D view, the
map, the lists, the detail pages, search, the sitemap and the planner all read the same records.

- Every record has a **verification** (`field-verified`, `desk-verified`, `self-reported`,
  `unverified`), a **last-checked date**, an **owner** (who keeps it current) and **sources**.
- **Coordinates** carry their own status, precision (point or area) and sources. Places without
  reliable published coordinates (today: Volušnica) are listed but never placed on the map.
- **Practical facts** (fees, hours, durations, distances, prices) are optional: when unknown,
  they are named together in one "Not yet verified" row — nothing is guessed.
- **Routes** show every figure with the source that reported it, have no GPS tracks, and stay
  "awaiting verification" until checked with a guide or the park.
- **Listings** label each feature self-reported or verified; a listing that belongs to whoever runs
  the guide says so (`disclosure`); all listings are A–Z; `sponsored` is always `false`.
- **Text** is stored per language; Albanian and Montenegrin are marked unreviewed.

To edit content: change the record, run `npm run check:content`, open a pull request.

### Adding a place

1. Add a record to `src/content/places.ts` with sources from `sources.ts` (add new sources there).
2. Photos: only free-licence (Wikimedia Commons) or with written permission — add to `photos.ts`
   with author, licence, licence URL and file page, then run `node scripts/photos.mjs` (it fetches
   the photo once and makes the site's own copies; it says what it needs).
3. Give it coordinates with sources to put it on the 3D map; without them it appears in the list only.
4. Write all three languages; mark translations `unreviewed`.

### Design

The home page opens on a full-screen photo hero that moves through the valley one place at a
time (each photo names its place and author; pause, swipe, dots; still with reduced motion). It
ends in the real outline of the peaks around Vusanje: `scripts/skyline.mjs` reads the same
elevation tiles as the 3D map and writes `src/content/skyline.ts` — for each compass direction,
the highest ground (crest behind, nearer ridges in front), with Zla Kolata, Ropojana and
Karanfili named and linked. Below it, "How long do you have?" puts the four trip plans on one
line, each one tap from flying it in 3D.

Below the intro comes **the valley's story** (`src/components/valley/`): a model of the land stands
still while ordinary cards scroll past, and it changes with the reader's position — a contour
line climbs from Gusinje to Zla Kolata, the Ropojana glacier grows to its 12.5 km and draws back,
the springs run, the seasonal lake dries, and the sun crosses the shortest day. **How the valley
works** (`/{lang}/valley/`) is the same model to turn by hand, with controls for height, ice, water
and sun, and the long explanations with their sources. See "The model of the valley" below.

Open, photo-led pages: a full-screen hero, an intro statement, the story, "things to do" photo
tiles and practical information. Cards are borderless photos with text below; page headers have a large title and
photo.

**Explore** fills the screen below the header. The legend and filters float top-left (a
"Legend & filters" button on phones), the selected place opens as a card on the right (a sheet
on phones), and a strip along the bottom lists every place the view can show, in order up the
valley. Picking one flies the camera to that place's own view (`fly()` in
`components/map/TerrainMap.tsx` — it follows the ground's real height, so summits are seen from
further back); previous / next (in the strip and on the card) step through them one at a time.
The camera keeps the place centred in the part of the screen the panels leave open. Labels never
overlap: towns and villages win, then the selected place, and a crowded label shows on hover or
focus. Virtual tours and **journeys** (each trip plan, stop by stop) fly the same camera with a
narrator card; `?tour=<slug>` opens either.

**Demo mode** (`NEXT_PUBLIC_DEMO=true`, on in the preview deploy only): `src/content/demo.ts` adds 18
invented businesses (places to stay, restaurants and cafés, a farm shop, guides and activities) with
map positions, example menus, rooms and prices, plus four example events, "Where to stay / eat",
"A taste of the valley" and "What's on" on the home page, and illustrations for places that have no
photo yet. Every view says "Demo" (a line above the header on every page, badges, a notice on each
listing); there are no phone numbers, emails or ratings, prices and hours start with "Example", and
the booking box takes dates and party size only and sends nothing. A public launch builds without
the flag, and none of it appears.

**Illustrations**: `node scripts/illustrations.mjs` draws the pictures in `public/illustrations/`
(SVG): layered scenes in front of the real peaks around Vusanje (from `skyline.ts`), at different
times of day — a wooden guest house, a stone kula, a katun with sheep and haystacks, tents, a dinner
terrace, coffee with a view, a hiker at a red-and-white trail mark, a waterfall, a lake, food from
above. They're credited as "Illustration made for this guide", never as photos.

**Phones**: a tab bar at the bottom (Home, Map, Hunt, Stay, My trip); on Explore the title folds away,
quick filters sit above the map (Everything, Town & villages, Springs & waterfalls …), the place card
is a sheet and the strip stays above the tab bar.

**Businesses from open data**: `scripts/import-overture.py` reads the valley from Overture Maps'
open "places" data (CDLA Permissive 2.0 — records from Meta, Microsoft and others) and writes
`src/content/openData.ts`: name, type, position and a link to the business's own website or
Facebook page. Each becomes a listing marked "Open data · not checked" (small hollow marker on the
map, a notice on its page, a claim link), with no phone or email until the business claims it. A
position is used only when it is the business's own (records sharing one spot — a town centre the
source fell back to — are listed without a pin); guides and activity providers are not imported
(they're listed once their licences are checked). Re-run it to refresh:
`pip install pyarrow fsspec aiohttp requests && python3 scripts/import-overture.py`.

**Map tools**: a photo card when hovering a marker, a compass (tap to face north), an orbit
button that circles the view (not on phones, where a finger turns the view), full screen (where
the browser allows it) and, in 3D, a tap on the ground shows its height from the elevation data
(approximate; the ×1.35 drawing exaggeration is taken out). Markers carry an icon for what they
are (village, waterfall, peak, bed, fork and knife, café, pharmacy, cash machine, fuel…); picking
one flies the camera down into it, and its card has a photo gallery, the distance from Gusinje and
what's within 2 km. On phones the place card is a sheet — swipe down to close, up for more — and the
title bar shrinks so the map gets the room.

**Smooth on phones**: the map draws its markers, labels and numbered business bubbles itself
(WebGL symbol layers, `src/components/map/placeLayers.ts`) instead of one HTML element each, so
hundreds of places don't slow it down; labels make room for each other, town and village names
first. Each marker also has a button in a hidden list for keyboards and screen readers. Camera
flights follow one smooth curve and glide over the ground's height instead of riding every
ridge. Panels over the map are solid rather than blurred (a blur is redrawn every frame). The
tip on how to move the map shows once (not while a card is open on a phone), the legend starts
closed (the chips filter), and "Show the whole valley" appears once there is something to reset.

**What keeps the map from stuttering** (`src/components/map/smooth.ts`): with 3D ground on,
asking MapLibre what lies under a point (`unproject`, `queryRenderedFeatures`) draws the whole
scene again and waits for the graphics chip to hand the pixels back. Its own scale bar did that
twice per frame and every mouse or touch event once. So the scale is worked out from the zoom
alone, positions while moving use the flat calculation, a marker is looked up only once the
mouse rests, and the exact answer is kept for taps. A test counts these read-backs: keep them at
zero while anything moves. If frames still take too long, the map gives up some sharpness, one
step at a time, after a movement has ended.

**The camera stays above ground** (`src/components/map/ground.ts`): MapLibre's own guard looks
the ground up at a zoom that has no tiles and lets the camera sink into slopes. Ours flattens
the view just enough to keep the camera, and its line of sight to the place, above the ground.

**A mountain map**: the base map (OpenFreeMap's "liberty" style) is turned into a hiking map on
the way in (`decorateBaseStyle` in `src/components/map/mapStyle.ts`, pure and unit-tested): a
height tint from the elevation tiles under the water and roads, contour lines (worked out in the
browser by `maplibre-contour`, in a web worker, from the same tiles — every 100 m, 50 m close
up, with heights on the stronger lines), footpaths and farm tracks from OpenStreetMap drawn
red-brown and brown from zoom 11.5 as hiking maps do (the legend says they are map data, not
checked on the ground), summits with their height, and the base map's own shops and cafés
hidden (bus and train stops stay). The fallback relief style gets the contours too. Close up
(zoom 13.5+), a place's pin shows its photo in a round frame; photos load only once the visitor
comes near. A distance scale sits bottom left. The first visit in a tab begins high above the
Prokletije and descends into the valley (not with reduced motion).

**Show where I am**: a button on the map asks the browser for the visitor's position and draws
it as a blue dot with its accuracy ring (a map layer, like the places). In the valley the map
flies there; elsewhere it says so and stays put. The position never leaves the device — no
request carries it (tested). The base map's own points of interest (shops, cafés, bus stops) are
hidden so only the guide's places show; roads, trails, rivers, village names and peaks stay. The
map draws at most at twice the screen's resolution, which is what keeps 3D smooth on very sharp
phone screens.

**Treasure hunt** (`/hunt`): the whole guide framed as explore → plan → hunt. Four hunts
(`src/content/hunts.ts`) give clues to real places, each written only from facts on that
place's page — a content test checks every clue points to a real place, exists in all three
languages and never names the answer. A clue stays hidden until the visitor reveals it (then
the place, its photo, "Show on map" and "Open page" appear) or finds the place. Finding means
pressing "I'm here" on site — the browser's position is compared with the place on the device
(within 300 m, plus the position's own accuracy) — or marking it by hand; each gives a stamp in
the **explorer's passport** (`/hunt/passport`: progress ring, badges for the first find, each
hunt and the whole valley, a stamp slot for every place). Stamps, badges and revealed clues
live in localStorage only (`src/lib/passport.ts`); nothing is sent (tested). Stamped places
carry a gold tick on the 3D map, the explore card and every place page offer the stamp, hunts
link from the main navigation, the phone tab bar, the home page and My Trip. Hunt texts in
Albanian and Montenegrin are marked unreviewed. On a hunt page, **"Guide me — hot or cold"**
turns on the device's position (and compass, where the phone has one) and every sealed clue
shows a compass arrow towards its place and how far it is — cold, warm, hot, or "you're here",
which offers the stamp straight away — without naming the place. Opening a clue, stamping and
finishing a hunt are animated (none of it with reduced motion).

**One look across the site**: every inner page's header (`PageIntro`) has a pale sky with
contour lines and ends in a slice of the real skyline around Vusanje (`src/lib/ridge.ts`, from
`src/content/skyline.ts` — each page its own slice). A record without a photo never shows an
empty box: places and listings show their spot (or their town) from the air, labelled as such;
anything else, and the few listings whose area isn't known, carry a drawn tile (`ArtTile`) — the
record's icon in a medallion over the skyline, in the colour of its kind. Cards rise into view as you scroll (`data-reveal`, off with reduced motion, without
JavaScript and in print), and a gold line along the header's foot shows how far down the page
you are (CSS scroll timeline, where the browser has one). The header fits laptops in all three
languages: between 1280 and 1700 px the nine sections draw closer together; Albanian and Montenegrin
names are longer, so below 1420 px their last two sections wait in the menu (a test checks
eight widths × three languages for sideways scrolling, with room to spare for browsers that
draw text a little wider).

**The hunt follows you**: a place stamped in the passport carries a gold "Found" mark on its
card everywhere, and the stamp count shows beside "Treasure Hunt" in the menu and on the
phone's Hunt tab. **"Spin the compass"** (home page and hunt page) picks a place for the
visitor — one not yet found, while there are any — and stops the needle in its real direction
from Gusinje, with the distance; only places with a verified position take part. The needle is
a layer of its own and sways only while it is in view, so it costs the processor nothing. The 404 page
is a compass that has lost north, with the way back in all three languages.

**Guided tours** go one stop at a time: a big "Next stop" button names the next place, with
"Play the tour", restart and voice as small extras; the voice reads every stop, also one step at a time. On phones a swipe on the card moves on or back. On wide screens the tour takes the whole
screen; on phones the card docks under the model and both fit above the tab bar.

**Useful services** (`/services`) and **History & culture** (`/about/history`) are sourced pages
like the rest: every entry shows its sources and check date, contested history is marked as such,
and nothing (phone numbers, hours, prices) is shown unless an official page publishes it.

### Films, photos and the valley from above

**Films** (`/films`, and on their places and walks): `src/content/films.ts` lists films by visitors
and locals on YouTube. They stay there: the page shows one of the guide's own photos of the place as a cover (a plain sheet
with contour lines where it has none), and the player (youtube-nocookie.com) loads only when somebody presses play. `node scripts/films.mjs`
asks YouTube whether each film is still there under the same title and maker.

**The real ground on the 3D map**: Explore wears the satellite's picture of a season (winter, spring,
summer, autumn, or the drawn map; `?season=` in the address). It opens in today's season in 3D and
drawn when laid flat, on data saver or on a weak phone. All pictures come from four clear days of
the Sentinel-2 satellites (10 m to a dot, free to use with the line "Contains modified Copernicus
Sentinel data [year]"); only brightness and colour are adjusted. Four scripts, in this order:

1. `scripts/seasons.py`: the four pictures of "The year from above" (`public/photos/season-*`).
2. `scripts/season-tiles.py`: the same days as map tiles (`public/tiles/`, 22 MB; the opening view
   loads 0.6 MB on a phone and 1.1 MB on a laptop, a place 0.4 MB). `seasons` in `src/config/region.ts` holds the same limits (tested); `null` there
   leaves the map drawn.
3. `node scripts/spot-stills.mjs` (after a build): photographs the 3D map into `public/spots/`: each
   mapped listing with a pin on its spot, each mapped place in all four seasons, and the towns whole
   for listings whose exact spot isn't known (no pin then). A listing's own photo always goes first.
   The script makes what is missing or was made from another position or day (noted in
   `src/content/spots.json`); after any other change, name the views to make again, or `--all`.
4. `node scripts/screens.mjs` (after a build): the pictures of the working parts on `/partners`.

### The model of the valley

`node scripts/valley-model.mjs` reads the same elevation tiles as the 3D map and writes the model:
`public/valley/` (heights, colours, the shape of the ground) and `src/content/valley-model.ts`
(places, rivers, glacier lines, share of the land above each height). `scene.ts` draws it with
WebGL2 and no library, only while something changes, at a lower resolution when a device is slow.
It starts in slices of a few milliseconds, so the page keeps scrolling while it gets ready.
After changing a view or the model, build the site and run `node scripts/valley-stills.mjs`: it
photographs each chapter into `public/valley/stills/`. Those pictures stand in where WebGL is
missing, on data saver and while the model loads.

What is measured and what is drawn (also said on the page, topic by topic):

- **Measured**: the shape of the land (drawn 1.35 times steeper) and where the sun stands
  (`src/lib/sun.ts`). When a place gets sun follows from both, to about a quarter of an hour.
- **From studies**: the length, area and stages of the Ropojana glacier. The papers were read in
  abstracts and search excerpts only, so a geographer should check the page before launch.
- **Drawn**: the ice's thickness (a textbook curve between the known ends), the glacier in Grbaja,
  how fast the lake shrinks, the colours of the land.

### Phones, slow connections and no signal

- **Photos** come from the site itself, as WebP in the width the screen needs
  (`src/lib/image-loader.ts`; 330 to 1920 px, made by `scripts/photos.mjs`), and are kept for
  offline reading once seen.
- **Fonts**: only the styles in use (upright Fraunces, Manrope) — 163 KB instead of 532 KB.
- **Prefetching**: only the main navigation and calls to action load ahead; cards, footer,
  breadcrumbs, search and My Trip load when tapped.
- **Explore** opens on the map instead of 3D when the phone has data saver on, a 2G connection
  or very little memory (3D is one tap away).
- **Touch targets** are at least 44 px on touch screens (tested).
- **Add to home screen**: `src/app/manifest.ts`, icons in `public/icons/` and
  `src/app/apple-icon.png` (regenerate with `node scripts/icons.mjs`).
- **Offline**: `public/sw.js` keeps the pages a visitor has opened (and the files they need)
  so they work without signal; anything else shows `public/offline.html`, which lists the saved
  pages. Only this site's public pages, files and photos are stored — never another service's map
  tiles or anything typed. Bump `VERSION` in `sw.js` to drop old copies, for example after replacing a photo under the
  same name.
- `node scripts/measure.mjs [paths]` reports page weight on a phone profile (`SAVE_DATA=1` for
  data saver).

| Page (phone, uncompressed, pictures and map tiles not counted) | KB |
| --- | --- |
| Home `/en/` (the model's 161 KB of heights load on the first scroll) | 1627 |
| How the valley works `/en/valley/` (model included) | 1330 |
| Explore `/en/explore/` (map engine included) | 2387 |
| Place `/en/places/grlja/` | 1263 |

### Environment variables

See `.env.example`: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_CONTACT_EMAIL` (shown on the concept page when set), `NEXT_PUBLIC_BASE_PATH` (GitHub Pages: `/<repo>`),
`NEXT_PUBLIC_NOINDEX`, `NEXT_PUBLIC_MAP_STYLE` (base map style URL, default OpenFreeMap "liberty"),
`NEXT_PUBLIC_MAP_TERRAIN` (terrain tiles, default Mapzen terrarium on AWS), and for the no-WebGL
fallback `NEXT_PUBLIC_MAP_TILES`, `NEXT_PUBLIC_MAP_ATTRIBUTION`.

## Deploying (only when approved)

`.github/workflows/pages.yml` builds and publishes to GitHub Pages **only when started by hand**
(Actions → "Deploy preview to GitHub Pages" → Run workflow), with `noindex` on every page.
The repository's Pages source must be set to "GitHub Actions" (Settings → Pages). `ci.yml` lints,
type-checks, builds and tests every push without publishing anything.

## Credits

Landscape photos: Wikimedia Commons contributors under CC licences (listed on `/credits`).
Map data: © OpenStreetMap contributors (via OpenFreeMap). Terrain: Mapzen terrain tiles (SRTM and
others) via AWS Open Data.
