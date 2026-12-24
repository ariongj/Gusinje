/**
 * Films of the valley, made by other people and played from their own YouTube
 * pages. Nothing is copied here: the site keeps the address, the title and the
 * channel's name, shows one of its own photos of the place or the land around
 * it as the cover, and loads YouTube's player only when a visitor presses play.
 *
 * Titles are the makers' own, in their own language. `scripts/films.mjs` asks
 * YouTube whether each film is still there, may be shown on other sites and
 * still has this title and channel; run it now and then, and after adding one.
 */

import type { PhotoKey } from "./photos";

export const filmTopics = ["valleys", "water", "mountains", "people"] as const;

export type FilmTopic = (typeof filmTopics)[number];

export type Film = {
  /** YouTube's id of the film. */
  id: string;
  title: string;
  /** Language of the title, for screen readers. */
  titleLang: "en" | "sq" | "sr-Latn" | "de" | "pl";
  channel: string;
  channelUrl: string;
  topic: FilmTopic;
  /** Places (src/content/places.ts) it is about, the main one first. */
  places: [string, ...string[]];
  /** Walks (src/content/routes.ts) it follows. */
  routes?: string[];
  /** A photo of what the film shows; without one it gets a plain cover, never another place's picture. */
  cover?: PhotoKey;
  /** Among the few on the home page. */
  home?: true;
};

/** When every film below was last checked with scripts/films.mjs (YYYY-MM-DD). */
export const filmsChecked = "2026-12-23";

export const films: Film[] = [
  {
    id: "o4daC--scrs",
    title: "4K The Grebaje Valley / Gusinje / Montenegro v1",
    titleLang: "en",
    channel: "Vujosevic Aleksa",
    channelUrl: "https://www.youtube.com/@vujosevicaleksa4095",
    topic: "valleys",
    places: ["grbaja"],
    cover: "grbajaUpper",
    home: true,
  },
  {
    id: "EnPHfx9_GPA",
    title: "Oko Skakavice - dolina Rapojana, Crna Gora",
    titleLang: "sr-Latn",
    channel: "NoYesO",
    channelUrl: "https://www.youtube.com/@nedaojdanic",
    topic: "water",
    places: ["oko-skakavice", "vusanje"],
    cover: "blueEye",
    home: true,
  },
  {
    id: "iIjfk3EAldU",
    title: "Guci Plave Vuthaj, nentor 2022",
    titleLang: "sq",
    channel: "Plava e Gucia Sot",
    channelUrl: "https://www.youtube.com/@PlavaeGuciaSot",
    topic: "people",
    places: ["vusanje", "gusinje"],
    cover: "vusanjeVillage",
    home: true,
  },
  {
    id: "hv-jFlFt0wg",
    title: "Drugi Avgust - Ali Pasini Izvor, Gusinje 2023 (08.02.2023)",
    titleLang: "sr-Latn",
    channel: "CaptureByRad",
    channelUrl: "https://www.youtube.com/@CaptureByRad",
    topic: "people",
    places: ["ali-pashas-springs", "gusinje"],
    cover: "aliPashaSprings",
    home: true,
  },
  {
    id: "pn1Lles9dNI",
    title: "Prokletije - Zla Kolata(2534m) Drone video",
    titleLang: "en",
    channel: "nedimdzk",
    channelUrl: "https://www.youtube.com/@nedimdzk",
    topic: "mountains",
    places: ["zla-kolata"],
    routes: ["zla-kolata-from-vusanje"],
    cover: "zlaKolataNorthFace",
    home: true,
  },
  {
    id: "MVXBuIbdTJQ",
    title: "Vuthaj, v.1985 dhe në bjeshkên: QAFA E BORIT",
    titleLang: "sq",
    channel: "Plava e Gucia Sot",
    channelUrl: "https://www.youtube.com/@PlavaeGuciaSot",
    topic: "people",
    places: ["vusanje"],
    cover: "vusanjeStoneHouse",
  },
  {
    id: "N3gjNqNqZEg",
    title: "Vodopad Grlja Prokletije Montenegro",
    titleLang: "sr-Latn",
    channel: "Universal Stories Channel",
    channelUrl: "https://www.youtube.com/@universalstorieschannel78",
    topic: "water",
    places: ["grlja"],
    routes: ["grlja-canyon"],
    cover: "grlja",
  },
  {
    id: "7XZhNNJXYOQ",
    title: "OKO SKAKAVICE, PROKLETIJE, EYE RIVER SKAKAVICA, PROKLETIJE, VUSANJE, MONTENEGRO",
    titleLang: "sr-Latn",
    channel: "Veljko Vujanovic",
    channelUrl: "https://www.youtube.com/@TARAGRAB",
    topic: "water",
    places: ["oko-skakavice"],
    cover: "blueEye",
  },
  {
    id: "3bFEFXqqr7k",
    title: "Ropojana Tal Montenegro – Unglaubliche Landschaft, magisches Tal & Interview beim lokalen TV",
    titleLang: "de",
    channel: "Stop Auszeit",
    channelUrl: "https://www.youtube.com/@StopAuszeit",
    topic: "valleys",
    places: ["ropojana", "vusanje"],
    routes: ["vusanje-ropojana"],
    cover: "ropojanaUpper",
  },
  {
    id: "PbIu9IDbJJ4",
    title: "Karanfili in the Prokletije National Park, Crna Gora",
    titleLang: "en",
    channel: "Ivan Dupont",
    channelUrl: "https://www.youtube.com/@ivandupont5126",
    topic: "mountains",
    places: ["karanfili", "grbaja"],
    cover: "karanfili",
  },
  {
    id: "AzXxtymtuAM",
    title: "Lake Plav/ Plavsko jezero 2019",
    titleLang: "en",
    channel: "ELIS KUCEVIC",
    channelUrl: "https://www.youtube.com/@eliskucevic340",
    topic: "water",
    places: ["lake-plav"],
    cover: "lakePlavWide",
  },
  {
    id: "ULNLItSKLZk",
    title: "Gusinje, Crna Gora, 2018.",
    titleLang: "sr-Latn",
    channel: "Elmir Habibovic",
    channelUrl: "https://www.youtube.com/@cacozoom",
    topic: "people",
    places: ["gusinje"],
    cover: "gusinjeHouses",
  },
  {
    id: "StEZOdJIdkk",
    title: "Oko Skakavice i Vodopad Grlja",
    titleLang: "sr-Latn",
    channel: "Gusinjski Haber",
    channelUrl: "https://www.youtube.com/@gusinjskihaber",
    topic: "water",
    places: ["grlja", "oko-skakavice"],
    routes: ["grlja-oko-skakavice-walk"],
    cover: "vusanjePeaks",
  },
  {
    id: "cTmiPwXT4g8",
    title: "Dolina Prokletija (Grnčar, Grebaje, Vusanje i Gusinje)",
    titleLang: "sr-Latn",
    channel: "B Lu",
    channelUrl: "https://www.youtube.com/@bolucic",
    topic: "valleys",
    places: ["grncar-valley", "grbaja", "vusanje", "gusinje"],
    cover: "gusinjeAerial",
  },
  {
    id: "ZIJAVnNoqyU",
    title: "Prokletijama: Doline Ropojana i Grebaje (III dio)",
    titleLang: "sr-Latn",
    channel: "Lokalni Hodači",
    channelUrl: "https://www.youtube.com/@lokalnihodaci1508",
    topic: "valleys",
    places: ["ropojana", "grbaja"],
    cover: "grbajaEvening",
  },
  {
    id: "njPmUl5F8Yw",
    title: "Volušnica Talijanka i Popadija",
    titleLang: "sr-Latn",
    channel: "Jure Curkovic",
    channelUrl: "https://www.youtube.com/@jurecurkovic4432",
    topic: "mountains",
    places: ["volusnica", "talijanka-popadija"],
    routes: ["volusnica-from-grbaja"],
    cover: "karanfilWest",
  },
  {
    id: "1sJg9ynOxBk",
    title: "Mt. Talijanka, Grebaje valley, Prokletije N.P.",
    titleLang: "en",
    channel: "Over the Hills",
    channelUrl: "https://www.youtube.com/@OvertheHills",
    topic: "mountains",
    places: ["talijanka-popadija", "grbaja"],
    cover: "grbajaFromTalijanka",
  },
  {
    id: "5ogZuOiuMuM",
    title: "Peaks of the Balkans trail: Vusanje to Theth (HYPERLAPSE)",
    titleLang: "en",
    channel: "Rupert Thomas",
    channelUrl: "https://www.youtube.com/@rupertthomas8485",
    topic: "mountains",
    places: ["vusanje", "ropojana"],
    routes: ["vusanje-theth"],
    cover: "ropojanaHiker",
  },
  {
    id: "nRX4EFAkEyk",
    title: "Peaks of the Balkans--Day 7: Vusanje to Theth",
    titleLang: "en",
    channel: "Cathleen's Odyssey",
    channelUrl: "https://www.youtube.com/@cathleensodyssey",
    topic: "mountains",
    places: ["vusanje", "ropojana"],
    routes: ["vusanje-theth"],
    cover: "ropojanaMeadow",
  },
  {
    id: "Y61GXYBoSlw",
    title: "Hridsko jezero",
    titleLang: "sr-Latn",
    channel: "meelosh",
    channelUrl: "https://www.youtube.com/@turdigrada",
    topic: "water",
    places: ["hridsko-lake"],
    cover: "hridskoLake",
  },
  {
    id: "BKCCYlOuczo",
    title: "Zla Kolata - view from highest peak of Montenegro",
    titleLang: "en",
    channel: "panoraMIX",
    channelUrl: "https://www.youtube.com/@panoraMIX0",
    topic: "mountains",
    places: ["zla-kolata"],
    cover: "zlaKolataSummit",
  },
  {
    id: "6_54TA4gUrQ",
    title: "VRHUNSKA ATRAKCIJA U GUSINJU - ALI PAŠINI IZVORI!",
    titleLang: "sr-Latn",
    channel: "MONDO Crna Gora",
    channelUrl: "https://www.youtube.com/@mondocrnagora",
    topic: "water",
    places: ["ali-pashas-springs"],
    cover: "aliPashaSprings",
  },
  {
    id: "hSUhNfaSNnQ",
    title: "Montenegro: Peaks of the Balkans ⛰️ Prokletije National Park & Grebaje Valley [Montenegro Hiking]",
    titleLang: "en",
    channel: "Chris on Tour",
    channelUrl: "https://www.youtube.com/@ChrisonTour",
    topic: "valleys",
    places: ["grbaja"],
    cover: "karanfilWest",
  },
  {
    id: "ZriuFWdDWrM",
    title: "Czarnogóra. Wycieczka rowerowa. Dolina Vusanje - Gusinje - Jezioro Plav.",
    titleLang: "pl",
    channel: "Jarek Poskart",
    channelUrl: "https://www.youtube.com/@jarekposkart9884",
    topic: "valleys",
    places: ["vusanje", "gusinje", "lake-plav"],
    cover: "gusinjeValley",
  },
  {
    id: "II8IlabVaMU",
    title: "Epic Vusanje Hiking Adventure | Conquering Montenegro's Majestic Peaks | Travel Montenegro 4k",
    titleLang: "en",
    channel: "kisvex",
    channelUrl: "https://www.youtube.com/@kisvex",
    topic: "mountains",
    places: ["vusanje"],
    cover: "vusanjeGuesthouses",
  },
  {
    id: "HowBbe5z3mE",
    title: "PRIKLETIJE-Maja E Rosit 06.08.2016.",
    titleLang: "sr-Latn",
    channel: "Adnan Adilovic",
    channelUrl: "https://www.youtube.com/@AdnanAdilovic",
    topic: "mountains",
    places: ["rosni-vrh"],
  },
  {
    id: "pupcn1_PWfk",
    title: "Visitor i Visitorsko jezero u zagrljaju medveda, molike......",
    titleLang: "sr-Latn",
    channel: "RADE RADEvić",
    channelUrl: "https://www.youtube.com/@raderadevic1180",
    topic: "water",
    places: ["lake-visitor"],
  },
  {
    id: "1Rtw0RSp5LY",
    title: "1,80m snijega Melja u Gusinje",
    titleLang: "sr-Latn",
    channel: "EPMSTROZAJE",
    channelUrl: "https://www.youtube.com/@EPMSTROZAJE",
    topic: "mountains",
    places: ["gusinje"],
    cover: "karanfilWinter",
  },
];

export const filmsForPlace = (slug: string) => films.filter((f) => f.places.includes(slug)).sort((a, b) => a.places.indexOf(slug) - b.places.indexOf(slug));
export const filmsForRoute = (slug: string) => films.filter((f) => f.routes?.includes(slug));
export const filmPage = (id: string) => `https://www.youtube.com/watch?v=${id}`;
