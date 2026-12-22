# Destination platform — structure

How the platform is put together: sitemap, data model, phases and backend options. Nothing in this
document is approved by, endorsed by or agreed with any tourism organisation.

## 1. Implementation plan

1. Restructure into a locale-prefixed, statically exported site (`/en`, `/sq`, `/cnr`).
2. One typed content model in `src/content/` with sources, verification status and dates on every record.
3. Explorer: 3D, map and list views of the same records; filters, legend, selection panel, deep links, themed tours, WebGL fallback.
4. Detail pages for places, businesses, routes, guides, tours — with share link, QR code, sources and last-checked date.
5. Directory (stay, eat & drink, guides & experiences, services) with verified/self-reported labels and Submit / Claim / Correct flows.
6. Travel Tips, itinerary templates, search, translations (marked unreviewed), My Trip planner.
7. Reviews and contributions: real data model, permissions and moderation design; front end in clearly labelled preview mode; backend schema ready for an approved service.
8. Partner pilot proposal page, launch-readiness checklist, tests.

## 2. Sitemap

```
/                                  language chooser (redirects to the browser's language)
/{lang}/                           Home
/{lang}/explore/                   Explore in 3D — 3D | Map | List   (?view= ?place= ?cat= ?tour=)
/{lang}/tours/  /{lang}/tours/{slug}/            Virtual tours (text version of every stop)
/{lang}/places/ /{lang}/places/{slug}/           Places: villages, waterfalls, springs, valleys, peaks, culture
/{lang}/stay/                      Directory — accommodation
/{lang}/eat-drink/                 Directory — restaurants & cafés
/{lang}/guides-experiences/        Guides, activity providers, hikes, virtual tours
/{lang}/hikes/{slug}/              Route pages
/{lang}/directory/ /{lang}/directory/{slug}/     All listings incl. shops, transport, rental, visitor services
/{lang}/travel-tips/ /{lang}/travel-tips/{slug}/ Travel Tips
/{lang}/plan/                      Plan Your Trip — My Trip + itinerary templates
/{lang}/plan/itineraries/{slug}/   Itinerary templates
/{lang}/plan/shared/               Read-only shared trip (data travels in the link)
/{lang}/about/                     About the Region
/{lang}/about/platform/            About this guide: what it is, listings, ratings, moderation
/{lang}/search/                    Search
/{lang}/contribute/                Submit a business · Claim a listing · Suggest a correction · Share a tip
/{lang}/partners/                  The concept: its parts, what is left, a pilot
/{lang}/hunt/ /{lang}/hunt/{slug}/ /{lang}/hunt/passport/   Treasure hunts, explorer's passport
/{lang}/valley/                    How the valley works: a model with heights, ice, water and sun
/{lang}/services/ /{lang}/about/history/         Useful services; history & culture
/{lang}/credits/                   Photo credits, map data, sources
/{lang}/admin/                     Editorial dashboard (noindex): verification + translation status, moderation preview
```

## 3. Data model (summary — full types in `src/content/types.ts`)

- **Localized&lt;T&gt;** `{ en, sq?, cnr? }` + per-record `translations: { sq: "unreviewed" | "reviewed", … }`. Missing → English with a notice.
- **Source** registry: id, title, publisher, URL, kind (`official` | `reference` | `business` | `field`), accessed date.
- **Verification** on every record and on coordinates: `field-verified` | `desk-verified` | `self-reported` | `unverified`, `lastChecked`, `sources[]`, notes.
- **Media**: src, size, alt (localized), credit (author, licence, licence URL, file page), rights (`free-licence` | `owner-permission` | `owner-pending`).
- **Place**: slug, names + alternate names (with language), category, area, summary/description/highlights, coordinates (+ precision, sources), 3D scene anchor (illustrative), media, access, accessibility limits, seasonality, duration, fees, hours (each optional — omitted, never guessed), warnings, official links, related routes/tours, verification.
- **Business**: slug, name, categories, area, description, coordinates, address, public contact (phone, WhatsApp only if approved, email, website), booking links, services, attributes each with `basis: self-reported | verified`, hours/prices only when supplied and dated, media, disclosure (belongs to whoever runs the guide), `sponsored` (separate from ratings), ownership claim status, verification.
- **VirtualTour**: theme, intro, storytelling disclaimer, ordered stops (scene view + place + narration).
- **Route**: type (walk | hike | summit | canyon | cross-border), start, distance/ascent/duration/difficulty each with a source or absent, season, equipment, guide recommendation, access, permits, `track: null` (no generated GPX), `status: published | awaiting-verification`.
- **Guide** (Travel Tips): topic, sections each with sources and `editorial-verified | community | needs-verification`, owner role, updated date.
- **Itinerary** template: length, level, interests, days → stops, disclaimer.
- **Review / Tip / Report / BusinessResponse / Submission / Claim / Correction** (Phase 3): see `backend/schema.sql` — statuses, moderation actions, priorities (safety first), authorship, edit/delete by author.
- **Roles**: admin, editor, moderator, business owner (scoped to listings), visitor.

## 4. Phases

| Phase | Scope | State after this delivery |
| --- | --- | --- |
| 1 | Destination structure, 3D improvements, fallback, place pages, initial directory | Built |
| 2 | Travel Tips, search, translations, local trip planner | Built (translations machine-drafted, marked unreviewed) |
| 3 | Approved backend, reviews, submissions, enquiries, moderation | Data model, permissions, schema and preview-mode UI built; **no backend connected** — needs approval |
| 4 | Partner presentation, optimisation, launch review | Proposal page + checklist built; launch needs content verification and approvals |

## 5. Backend options for Phase 3 (not purchased, not created)

| Option | What it gives | Cost (indicative, check before buying) | Access needed |
| --- | --- | --- | --- |
| Supabase (Postgres + Auth + Storage) | Email-verified accounts, row-level security, photo storage | Free tier for a pilot; paid plan when traffic grows | A Supabase project owned by you; anon key in the front end, service key only in a server/edge function |
| Cloudflare Workers + D1 + Turnstile | Serverless API, SQLite, bot protection | Free tier generous; paid plan for scale | Cloudflare account; API token kept in CI secrets |
| Form service only (e.g. Formspree) | Business submissions and corrections by email, no reviews | Free/low tier | Endpoint URL as a repository variable |

Recommendation: Supabase for the pilot (auth, RLS and storage in one place). The schema in
`backend/schema.sql` targets it. Nothing is created until you approve it.
