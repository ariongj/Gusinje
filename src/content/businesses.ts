/**
 * The local directory. It is just starting: it does not yet list every
 * business in the area, and the pages say so.
 *
 * - Listings were created from the public accommodation pages of the
 *   Gusinje Tourism Organisation. Only the name and type are taken from
 *   there; contact details, prices and descriptions are added only when the
 *   business supplies or confirms them (claim / correction flow).
 * - No phone number, rating, price or opening time is ever estimated.
 */

import { DEMO, demoBusinesses } from "./demo";
import { OVERTURE_RELEASE, openDataListings } from "./openData";
import type { Business, OpenDataListing, TranslationStatus, Verification } from "./types";

const DRAFTS: TranslationStatus = { sq: "unreviewed", cnr: "unreviewed" };

/** Listings taken from the Gusinje Tourism Organisation's accommodation pages. */
const fromTourismListing = (source: string): Verification => ({
  status: "desk-verified",
  lastChecked: "2026-10-10",
  owner: "Editorial team",
  sources: [source],
  notes: { en: "Name and type as listed by the Gusinje Tourism Organisation. No other details collected; not claimed by the business.", sq: "Emri dhe lloji siç i rendit Organizata Turistike e Gucisë. Nuk janë mbledhur të dhëna të tjera; biznesi nuk e ka marrë në pronësi listimin.", cnr: "Naziv i vrsta prema popisu Turističke organizacije Gusinje. Drugi podaci nijesu prikupljeni; objekat nije preuzeo oglas." },
});

const listedOnlySummary = (kind: { en: string; sq: string; cnr: string }) => ({
  en: `Listed as ${kind.en} by the Gusinje Tourism Organisation. We don't have further details yet — see the official listing for contact information.`,
  sq: `Renditur si ${kind.sq} nga Organizata Turistike e Gucisë. Nuk kemi ende të dhëna të tjera — shihni listimin zyrtar për kontaktet.`,
  cnr: `Turistička organizacija Gusinje navodi ga kao ${kind.cnr}. Još nemamo više podataka — kontakt potražite u zvaničnom oglasu.`,
});

/**
 * Businesses mapped from open data (Overture Maps): name, type and position
 * only, plus a link to the business's own page. Not checked — every view says
 * so — and no phone or email until the business claims the listing.
 */
const OPEN_DATA_SUMMARY = {
  en: "From open map data: name, type and position only. Not checked by this guide yet — if this is your business, claim the listing to add photos, contacts and details.",
  sq: "Nga të dhënat e hapura të hartave: vetëm emri, lloji dhe vendndodhja. Ende e pakontrolluar nga ky udhëzues — nëse ky është biznesi juaj, merrni listimin për të shtuar foto, kontakte dhe detaje.",
  cnr: "Iz otvorenih podataka o mapama: samo naziv, vrsta i položaj. Ovaj vodič ga još nije provjerio — ako je ovo vaš objekat, preuzmite oglas da dodate fotografije, kontakte i detalje.",
};

const fromOpenData = (l: OpenDataListing): Business => ({
  slug: l.slug,
  kind: "business",
  name: l.name,
  categories: [l.category],
  area: l.area,
  summary: OPEN_DATA_SUMMARY,
  location: l.location ? { ...l.location, precision: "point", status: "unverified", sources: ["overture-places"] } : null,
  contact: { ...(l.website ? { website: l.website } : {}), ...(l.social.length ? { social: l.social } : {}) },
  photos: [],
  nearby: l.nearby,
  sponsored: false,
  claimed: false,
  verification: {
    status: "unverified",
    lastChecked: null,
    owner: "Editorial team",
    sources: ["overture-places"],
    notes: {
      en: `Name, type and position from Overture Maps open data (release ${OVERTURE_RELEASE}, record ${l.overtureId}). Not checked.`,
      sq: `Emri, lloji dhe pozicioni nga të dhënat e hapura të Overture Maps (versioni ${OVERTURE_RELEASE}, regjistrimi ${l.overtureId}). E pakontrolluar.`,
      cnr: `Naziv, vrsta i položaj iz otvorenih podataka Overture Maps (izdanje ${OVERTURE_RELEASE}, zapis ${l.overtureId}). Nije provjereno.`,
    },
  },
  translations: DRAFTS,
  origin: { kind: "open-data", dataset: "overture", id: l.overtureId },
});

const curated: Business[] = [
  /* -------------------------------- listed by the tourism organisation */
  {
    slug: "eko-katun-grebaje",
    kind: "business",
    name: "Eko-katun Grebaje",
    categories: ["cabin", "restaurant"],
    area: null,
    summary: listedOnlySummary({ en: "an eco-katun with a restaurant", sq: "katun ekologjik me restorant", cnr: "eko katun s restoranom" }),
    location: null,
    listings: ["gusinje-to-katun-grebaje", "gusinje-to-katun-grebaje-food"],
    contact: {},
    photos: [],
    nearby: [],
    sponsored: false,
    claimed: false,
    verification: fromTourismListing("gusinje-to-katun-grebaje"),
    translations: DRAFTS,
  },
  {
    slug: "guest-house-camping-dedushi",
    kind: "business",
    name: "Guest House & Camping Dedushi",
    categories: ["guesthouse", "campsite"],
    area: null,
    summary: listedOnlySummary({ en: "a guest house with a camping place", sq: "shtëpi pritjeje me vend kampingu", cnr: "gostinska kuća s mjestom za kampovanje" }),
    location: null,
    listings: ["gusinje-to-dedushi"],
    contact: {},
    photos: [],
    nearby: [],
    sponsored: false,
    claimed: false,
    verification: fromTourismListing("gusinje-to-dedushi"),
    translations: DRAFTS,
  },
  {
    slug: "guest-house-vucetaj",
    kind: "business",
    name: "Guest House Vucetaj",
    categories: ["guesthouse"],
    area: null,
    summary: listedOnlySummary({ en: "a guest house", sq: "shtëpi pritjeje", cnr: "gostinska kuća" }),
    location: null,
    listings: ["togusinje-vucetaj"],
    contact: {},
    photos: [],
    nearby: [],
    sponsored: false,
    claimed: false,
    verification: fromTourismListing("togusinje-vucetaj"),
    translations: DRAFTS,
  },
  {
    slug: "hotel-mountain-view-inn",
    kind: "business",
    name: "Hotel Mountain View Inn",
    categories: ["hotel"],
    area: null,
    summary: listedOnlySummary({ en: "a hotel", sq: "hotel", cnr: "hotel" }),
    location: null,
    listings: ["togusinje-mountain-view-inn"],
    contact: {},
    photos: [],
    nearby: [],
    sponsored: false,
    claimed: false,
    verification: fromTourismListing("togusinje-mountain-view-inn"),
    translations: DRAFTS,
  },
  {
    slug: "metro-hotel",
    kind: "business",
    name: "Metro Hotel",
    altNames: ["„METRO“ Hotel"],
    categories: ["hotel"],
    area: null,
    summary: listedOnlySummary({ en: "a hotel", sq: "hotel", cnr: "hotel" }),
    location: null,
    listings: ["gusinje-to-metro"],
    contact: {},
    photos: [],
    nearby: [],
    sponsored: false,
    claimed: false,
    verification: fromTourismListing("gusinje-to-metro"),
    translations: DRAFTS,
  },

  /* ------------------------------------------------ visitor information */
  {
    slug: "gusinje-tourism-organisation",
    kind: "business",
    name: "Gusinje Tourism Organisation",
    altNames: ["Turistička organizacija Gusinje"],
    categories: ["visitor-info"],
    area: "gusinje",
    summary: {
      en: "The municipal tourism organisation: official visitor information, events and its own listings of accommodation and restaurants.",
      sq: "Organizata turistike e komunës: informacion zyrtar për vizitorët, ngjarje dhe listat e veta të akomodimit e restoranteve.",
      cnr: "Opštinska turistička organizacija: zvanične informacije za posjetioce, događaji i sopstveni spiskovi smještaja i restorana.",
    },
    location: null,
    contact: {
      website: { url: "https://gusinje.travel/", label: "gusinje.travel" },
      social: [{ label: "Contact page", url: "https://togusinje.org/en/contact/" }],
    },
    photos: [],
    nearby: ["gusinje"],
    sponsored: false,
    claimed: false,
    verification: {
      status: "desk-verified",
      lastChecked: "2026-10-10",
      owner: "Editorial team",
      sources: ["gusinje-to", "togusinje-contact"],
      notes: { en: "Address differs between pages; contact details left to the organisation's own contact page.", sq: "Adresa ndryshon nga një faqe te tjetra; për kontaktet shihni faqen e vetë organizatës.", cnr: "Adresa se razlikuje od stranice do stranice; za kontakt pogledajte stranicu same organizacije." },
    },
    translations: DRAFTS,
  },
  {
    slug: "prokletije-national-park",
    kind: "business",
    name: "Prokletije National Park",
    altNames: ["Nacionalni park Prokletije", "JP Nacionalni parkovi Crne Gore"],
    categories: ["visitor-info"],
    area: null,
    summary: {
      en: "The national park around Grbaja, the Ropojana and the high peaks, managed by the public enterprise National Parks of Montenegro: park rules, tickets and guided routes with licensed guides.",
      sq: "Parku kombëtar rreth Gërbajës, Ropojanës dhe majave të larta, i administruar nga ndërmarrja publike Parqet Kombëtare të Malit të Zi: rregullat e parkut, biletat dhe itinerare me udhërrëfyes të licencuar.",
      cnr: "Nacionalni park oko Grbaje, Ropojane i visokih vrhova, kojim upravlja JP Nacionalni parkovi Crne Gore: pravila parka, ulaznice i ture s licenciranim vodičima.",
    },
    location: null,
    contact: { website: { url: "https://nparkovi.me/", label: "nparkovi.me" } },
    photos: [],
    nearby: ["grbaja", "ropojana", "karanfili", "zla-kolata"],
    sponsored: false,
    claimed: false,
    verification: {
      status: "desk-verified",
      lastChecked: "2026-10-10",
      owner: "Editorial team",
      sources: ["np-montenegro", "np-prokletije-plan", "np-guided-routes"],
      notes: { en: "Visitor-centre locations and opening times to be confirmed with the park.", sq: "Vendndodhjet dhe oraret e qendrave të vizitorëve duhen konfirmuar me parkun.", cnr: "Lokacije i radno vrijeme centara za posjetioce treba potvrditi s parkom." },
    },
    translations: DRAFTS,
  },
];

export const businesses: Business[] = [...curated, ...openDataListings.map(fromOpenData), ...(DEMO ? demoBusinesses : [])];
