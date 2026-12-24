# Launch readiness

Status on 24 December 2026: **a working concept, not ready for public launch.** The platform works
end to end, but its content has only been checked against published sources, the translations are
unreviewed, nobody runs it, and no backend or partnership exists. A `noindex` preview with labelled
demo listings is published on GitHub Pages; it has not been announced or submitted anywhere. This
list is for whoever takes the concept on; see also [HANDOVER.md](HANDOVER.md).

## What works now

- Language-prefixed static site (English, Albanian, Montenegrin) — about 380 pages.
- Explore: real-terrain 3D map (elevation data + OpenStreetMap) that also lies flat as a map, plus a list, on the same records, filters, legend, deep links, four themed virtual tours and four journeys (the trip plans flown stop by stop), map/photo fallback without WebGL.
- 18 place pages (10 on the map; 7 marked as hidden gems further afield), 57 listings (50 of them from open map data, marked "not checked"), 6 walk/hike pages, 9 travel guides, 4 itinerary templates, 4 tours and over 100 cited sources — each page with sources, check dates, share link and QR code.
- The valley's story on the home page and "How the valley works" (`/valley`): a model of the land that shows heights, the ice-age glacier, the seasonal lake and the sun on any day; pictures instead where WebGL is missing or data saver is on.
- Films & photos: 28 films by visitors and locals, played from YouTube only when pressed, a wall of the guide's photos with their authors, and the valley's year from the Sentinel-2 satellites. The 3D map wears the same four seasons, and every mapped place shows its own year.
- Treasure hunt: 4 hunts with 18 clues, a hot-or-cold compass, stamps on site or by hand, an explorer's passport with badges, and "Spin the compass" to pick a place.
- The concept page (`/partners`): what is in it, its working parts, what is left, a pilot.
- Useful services (13 entries: emergency numbers, mountain rescue, police, tourist office, national park, health, pharmacy, hospital, cash, buses, guides) and a history & culture page (timeline of 7 periods, 6 culture notes).
- My Trip planner (local only), search across languages, editorial dashboard.
- Reviews, submissions, claims, corrections and moderation **in preview mode** (nothing is sent or stored); backend schema ready and tested.
- Design: open, photo-led pages; full-screen Explore with a place strip, a card per place and previous / next through every place.
- Phones: responsive photo sizes, trimmed fonts, limited prefetching, map-first Explore on data saver / 2G, 44 px touch targets, add-to-home-screen, offline copies of visited pages.
- Tests: content integrity, desktop and phone end-to-end, no-WebGL, offline, touch targets, axe accessibility scan, schema permissions.

## Blocking before a public launch

### Content verification (editorial team / local partners)

- [ ] **Open every source** in `src/content/sources.ts` and confirm the cited fact. Desk research was done through web search from a restricted environment — figures and wording were read in search results quoting the pages. Update `accessed`.
- [ ] **Field-check the pilot places** (positions, access, accessibility, warnings, seasonal notes) and set `status: "field-verified"` with the date and partner.
- [ ] Record coordinates on site for **Volušnica** — no reliable published coordinates were found, so it is not on the map. Confirm **Grlja** (canyon entrance, from OpenCanyon/Evendo) and **Karanfili** (Veliki vrh, from German Wikipedia/PeakVisor) on site.
- [ ] Confirm **Vusanje's** centre point (Wikipedia and Wikidata differ by ~570 m) and **Ropojana** (single source).
- [ ] Confirm **emergency numbers** (112/122/123/124) and the **Mountain Rescue (GSS)** contact against official Montenegrin sources.
- [ ] Confirm **Peaks of the Balkans border-permit** procedure and lead time with the border police; confirm whether the **Grnčar–Vermosh** crossing is open, to whom and when.
- [ ] Confirm the **national park day-ticket price**, children's entry and visitor-centre locations/hours (only the 2026 annual pass, €13.50, is confirmed).
- [ ] Confirm park rules on **drones** (only a news headline was read) and **waste**.
- [ ] Resolve disputed facts: **Vizier's Mosque** founding date (1626 / 17th c. / 1765), **Grlja** fall height (12–30 m in sources), elevations of Gusinje/Vusanje.
- [ ] Have a licensed guide or the park review every **route page**; only then mark a route `published`.
- [ ] Review all sections marked "General advice — awaiting local review".
- [ ] **Useful services** (`src/content/services.ts`): call or visit each service and confirm address, hours, phone and email. Facts were read from search excerpts of the official pages; the tourist office's phone is left out because its pages give two different numbers. Bus operators are named from booking sites only — confirm timetables are not shown and operators are current.
- [ ] **History & culture** (`src/content/history.ts`): a local historian reviews every entry. Dates come from encyclopaedia and research-institute summaries; the 1912–1913 entry is marked contested and must stay balanced; the Second World War is deliberately not covered until a historian writes it.
- [ ] **How the valley works** (`src/content/valley-story.ts`): a geographer or glaciologist reviews it against the full papers (Milivojević et al. 2008; Hughes 2009; the karst chapter), which could not be opened from here: figures were read in abstracts and search excerpts. Compare the sun times with what people in Vusanje and Gusinje see on a clear December morning.
- [ ] **Hidden gems** (Lake Plav, Hridsko Lake, Lake Visitor, Kusija waterfall, Rosni vrh, Talijanka/Popadija, Grnčar valley): confirm access and add sourced coordinates — they are listed but not on the map.
- [ ] Two Commons photos have only been checked at second hand (upper Grbaja from Talijanka and Hridsko Lake — Bruno Rijsman, CC BY 2.0), read from search excerpts of their file pages; check each file page. Two more were left out because Wikimedia refused the automated download (File:Prokletije3.jpg — Ivan25, CC BY-SA 3.0; File:Liqeni i Plavës nga perendimi.jpg — Ismet Azizi, CC0). Strong Vusanje candidates whose licence could not be read from here — "Peaks of the Balkans" 218–230 in Category:Vusanje (three of them portrait, good for phones), Prokletije2/4/5/6/7/9, Vuthajt.jpg — should be checked on Commons and added if their licence is free.
- [ ] The same goes for four others (Zla Kolata ×2, Lake Plav, Karanfili): check each file page's licence once more before launch. A further 25 candidate photos were found but not used because their licence or subject could not be confirmed.

### Translations

- [ ] A fluent Albanian editor reviews `src/i18n/messages/sq.ts` and all `sq` content fields; then set `meta.status` and each record's `translations.sq` to `"reviewed"`.
- [ ] Same for Montenegrin (`cnr.ts`, `cnr` fields).
- [ ] Decide the guide's own name in each language (`src/config/brand.ts`); today's are working titles.

### Listings and media

- [ ] No listing carries a phone number, email or photos yet: they come from the businesses, when they claim theirs. The fields for them (calls, email enquiries, booking links, opening hours, features) are built.
- [ ] Other listings come from the Gusinje Tourism Organisation's public pages (name and type only). Invite each business to claim and complete its listing — or remove listings a business does not want.
- [ ] Decide whether to list restaurants shown only on the tourism organisation's index page (Restaurant-Guest House "Grlja", MountainView Resort, Restaurant „Napolis") — they were not added because no individual listing page was found.
- [ ] Add licensed mountain guides only after checking their licences.

### Approvals and services (yours to decide)

- [x] **Preview deployment** on GitHub Pages with `noindex` (manual workflow only).
- [ ] **An operator**: set the name, operator, contact, colours and domain (see HANDOVER.md).
- [ ] **Public launch**: domain, and when to drop `noindex` (remove `NEXT_PUBLIC_NOINDEX` from `pages.yml`).
- [ ] **Map services**: the 3D map uses free, keyless public services — OpenFreeMap (base map, OpenStreetMap data) and Mapzen terrain tiles on AWS Open Data. Both are fine for a pilot; for heavy public traffic, review their terms or pick a provider (`NEXT_PUBLIC_MAP_STYLE`, `NEXT_PUBLIC_MAP_TERRAIN`). The no-WebGL fallback still uses OpenStreetMap's tile servers (`NEXT_PUBLIC_MAP_TILES`).
- [ ] **Backend** for reviews, submissions and enquiries (see `backend/README.md`): approve a provider, create the account, appoint moderators.
- [ ] **Treasure hunt**: have a native speaker review the clues in Albanian and Montenegrin (`src/content/hunts.ts`); decide whether the hidden-gem lakes get verified positions so they can be stamped on site.
- [ ] **Privacy notice and moderation policy**: publish final versions with a named data controller.
- [ ] **Analytics**: none today. If wanted, a cookie-free, aggregate tool — only with a published notice.
- [ ] **Partnership**: any approach to a tourism organisation or the national park, any use of their logos or photos, sponsorship or data sharing needs their written agreement. None has been approached.
- [ ] **Demo content off at launch**: the preview builds with `NEXT_PUBLIC_DEMO=true` (`.github/workflows/pages.yml`) — 18 invented listings, example events, the "taste" and "what's on" sections and illustration placeholders, all labelled "Demo". Remove that line before any public launch; a build without it contains none of the demo content (checked by the content tests). Replace demo listings with real businesses as they join.
- [ ] **Food and culture texts** (home "A taste of the valley", demo only for now): have a local editor check the descriptions of flija, burek and pite, trout, cheese, kajmak and honey before they appear outside the demo.
- [ ] **Businesses from open map data** (50 listings, `src/content/openData.ts`): imported from Overture Maps on 10 October 2026 — name, type, position and own website/Facebook only, all marked "not checked". Before launch: check each one (open? right place? right type?), remove what's closed or wrong, and invite the rest to claim their listing. Positions shared by several records were dropped (31 listings have no pin).
- [ ] **Films** (`src/content/films.ts`): each was chosen by its title, maker and a few frames, not watched to the end. Watch each one, and ask its maker before using a film anywhere else. Run `node scripts/films.mjs` now and then: films disappear.
- [ ] **Pictures of listings**: listings without their own photo show a view from the air (of the spot, or of the town when the spot isn't known). The few whose area isn't known show a drawn tile. All are labelled as such; replace them with photos from the businesses.
- [ ] **Photo quality**: Commons photos are now served up to 1920/3840 px where the original allows (`src/lib/image-loader.ts`, `photos.ts`). Several originals are small (Vuthaj 1440 px, Karanfili 1600 px, Krojet 1440 px) — replace them when better free or permitted photos are found. A professional shoot of Vusanje, Grlja and Oko Skakavice (with written permission) would lift the site most.

## Performance and accessibility notes

- Home and content pages are static HTML; the map engine (MapLibre) loads only on the Explore page and in the Map view of the places and listings pages. The valley model on the home page is its own small renderer; it loads when scrolled near, and data saver gets pictures. Leaflet loads only where WebGL is unavailable.
- Photos are the site's own WebP copies at the width each screen needs (330 to 1920 px), lazy-loaded below the fold.
- Page weight on a phone profile (`scripts/measure.mjs`; uncompressed, pictures and map tiles not counted): home 1627 KB, How the valley works 1330 KB with its model, Explore 2387 KB with the map engine, a place page 1263 KB. Fonts 162 KB.
- Smoothness, measured in Chromium here (December 2026): no read-back from the graphics chip while the map moves or the mouse passes over it (before: 18 in one flight, 996 while moving a mouse across it), about 0.35 s of script during a flight (before: 4.3 s), nothing running on the home page at rest, every tap answered in under 0.14 s with the processor slowed four times. This machine draws 3D without a graphics chip, so frame rates on real phones still have to be tried.
- The service worker stores only this site's public pages, files and photos on the visitor's device (mentioned in the privacy section of "About this guide"). Bump `VERSION` in `public/sw.js` if a release must drop old copies.
- The automated tests refuse outside requests, so they cover the built-in relief style. The full map (OpenFreeMap over the real elevation data) was checked by eye in Chromium, on desktop and phone sizes; check it once on a real phone too.
- Automated axe checks pass on the key pages (including Services and History); a manual screen-reader pass (NVDA/VoiceOver) and testing on real phones (iPhone Safari, a budget Android) are still to do — they were not performed. Phone behaviour was tested in emulation (Pixel 7 profile, 320–412 px widths).
