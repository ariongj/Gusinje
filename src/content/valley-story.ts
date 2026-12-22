/**
 * "The valley, explained": how the land, the ice, the water and the sun made
 * this valley. Told while scrolling on the home page and by hand on /valley,
 * over a model built from elevation data (scripts/valley-model.mjs).
 *
 * Every figure comes from a source listed with its chapter, or is worked out
 * from the elevation data and says so. What the sources leave open (how thick
 * the ice was, what the lake does in winter) is left open here too.
 */

import type { commonsPhotos } from "./photos";
import { valleyModel } from "./valley-model";
import type { Localized, TranslationStatus, Verification } from "./types";

export type ChapterId = "heights" | "ice" | "melt" | "springs" | "lake" | "sun";
export type TopicId = "heights" | "ice" | "water" | "sun";

/** Metres from the head of each glacier at each stage: Ropojana, Grbaja. */
export type IceReach = [number, number];

const [ropojana, , grbaja] = valleyModel.glaciers;

/** Where the floor of the valley comes down to a height, in metres from the head (0 when it starts lower). */
function reachDownTo(line: (typeof ropojana)["line"], height: number): number {
  const i = line.findIndex((p) => p[2] <= height);
  return i <= 0 ? 0 : line[i][3];
}

/**
 * Four moments of the ice. The first is drawn at the lengths the study gives.
 * For the second and third it gives the average height at which such glaciers
 * ended; they are drawn down to where the floor of each valley has that height.
 */
export const iceStages: { reach: IceReach; name: Localized; text: Localized }[] = [
  {
    reach: [12500, 5000],
    name: { en: "At its longest", sq: "Në gjatësinë më të madhe", cnr: "Kad je bio najduži" },
    text: {
      en: "The Ropojana glacier is 12.5 km long and covers 20 km²; the one in Grbaja is about 5 km long. Glaciers of this stage ended, on average, at about 990 m.",
      sq: "Akullnaja e Ropojanës është 12,5 km e gjatë dhe mbulon 20 km²; ajo e Gërbajës është rreth 5 km. Akullnajat e kësaj faze mbaronin mesatarisht rreth 990 m.",
      cnr: "Ropojanski glečer dug je 12,5 km i pokriva 20 km²; onaj u Grbaji oko 5 km. Glečeri ove faze završavali su se u prosjeku na oko 990 m.",
    },
  },
  {
    reach: [reachDownTo(ropojana.line, 1350), reachDownTo(grbaja.line, 1350)],
    name: { en: "The second stage", sq: "Faza e dytë", cnr: "Druga faza" },
    text: {
      en: "The ice has drawn back up the valley. Its rubble lies, on average, at about 1,350 m. The study links this stage to the coldest part of the last ice age.",
      sq: "Akulli është tërhequr lart në luginë. Morenat e tij gjenden mesatarisht rreth 1.350 m. Studimi e lidh këtë fazë me pjesën më të ftohtë të epokës së fundit të akullnajave.",
      cnr: "Led se povukao uz dolinu. Njegove morene leže u prosjeku na oko 1.350 m. Studija ovu fazu vezuje za najhladniji dio posljednjeg ledenog doba.",
    },
  },
  {
    reach: [reachDownTo(ropojana.line, 1900), reachDownTo(grbaja.line, 1900)],
    name: { en: "The last stand", sq: "Qëndresa e fundit", cnr: "Posljednje uporište" },
    text: {
      en: "Only the high hollows under the peaks still hold ice. The rubble of this stage lies at about 1,900 m.",
      sq: "Akull ka mbetur vetëm në gropat e larta nën maja. Morenat e kësaj faze gjenden rreth 1.900 m.",
      cnr: "Leda ima još samo u visokim udubljenjima ispod vrhova. Morene ove faze leže na oko 1.900 m.",
    },
  },
  {
    reach: [0, 0],
    name: { en: "Today", sq: "Sot", cnr: "Danas" },
    text: {
      en: "The valleys are green. Across the border in Albania, a study published in 2009 still found at least four small active glaciers in these mountains.",
      sq: "Luginat janë të gjelbra. Përtej kufirit, në Shqipëri, një studim i botuar më 2009 gjeti ende të paktën katër akullnaja të vogla aktive në këto male.",
      cnr: "Doline su zelene. S druge strane granice, u Albaniji, studija objavljena 2009. još je našla najmanje četiri mala aktivna glečera u ovim planinama.",
    },
  },
];

/** The part of the year the sources describe. Nothing is said about winter and spring because they don't. */
export const waterSeasons: { lake: number; name: Localized; text: Localized }[] = [
  {
    lake: 1,
    name: { en: "Early summer", sq: "Fillimi i verës", cnr: "Početak ljeta" },
    text: {
      en: "Melting snow and rain have filled the lake at the end of the Ropojana valley.",
      sq: "Bora që shkrin dhe shiu kanë mbushur liqenin në fund të luginës së Ropojanës.",
      cnr: "Otopljeni snijeg i kiša napunili su jezero na kraju doline Ropojane.",
    },
  },
  {
    lake: 0.5,
    name: { en: "Midsummer", sq: "Mesi i verës", cnr: "Sredina ljeta" },
    text: {
      en: "No new snowmelt arrives, and the lake draws back.",
      sq: "Nuk vjen më ujë nga bora dhe liqeni tërhiqet.",
      cnr: "Nema više vode od snijega i jezero se povlači.",
    },
  },
  {
    lake: 0,
    name: { en: "Late summer", sq: "Fundi i verës", cnr: "Kraj ljeta" },
    text: {
      en: "By August or September the lake is gone. You can walk across a meadow where it was.",
      sq: "Deri në gusht a shtator liqeni është zhdukur. Aty ku ishte, ecet nëpër livadh.",
      cnr: "Do avgusta ili septembra jezera nema. Tamo gdje je bilo hoda se po livadi.",
    },
  },
  {
    lake: 0,
    name: { en: "Autumn", sq: "Vjeshta", cnr: "Jesen" },
    text: {
      en: "Now the spring can stop too: walkers have found Oko Skakavice completely dry in October and November.",
      sq: "Tani mund të ndalet edhe burimi: ecësit e kanë gjetur Oko Skakavicën krejt të thatë në tetor dhe nëntor.",
      cnr: "Sada može stati i izvor: planinari su Oko Skakavice u oktobru i novembru zatekli potpuno suvo.",
    },
  },
];

/** Days of the year to compare the sun on: [month from 0, day]. */
export const sunDays: { id: string; date: [number, number]; name: Localized }[] = [
  { id: "winter", date: [11, 21], name: { en: "Shortest day", sq: "Dita më e shkurtër", cnr: "Najkraći dan" } },
  { id: "equal", date: [2, 20], name: { en: "Equal day and night", sq: "Ditë e natë baras", cnr: "Jednaki dan i noć" } },
  { id: "summer", date: [5, 21], name: { en: "Longest day", sq: "Dita më e gjatë", cnr: "Najduži dan" } },
];

export type Chapter = {
  id: ChapterId;
  topic: TopicId;
  title: Localized;
  /** {first}, {last}, {hours} are filled with times worked out from the model. */
  text: Localized;
  /** Key in commonsPhotos and the place it shows. */
  photo?: keyof typeof commonsPhotos;
  place?: string;
};

/** The story on the home page, one chapter per screen. */
export const chapters: Chapter[] = [
  {
    id: "heights",
    topic: "heights",
    title: { en: "From the town to the summit", sq: "Nga qyteti deri në majë", cnr: "Od grada do vrha" },
    text: {
      en: "Gusinje lies at about 920 metres. Zla Kolata, on the border, reaches 2,534. That is more than 1,600 metres of climb, and only about ten kilometres between them.",
      sq: "Gucia ndodhet rreth 920 metra. Kollata e Keqe, në kufi, arrin 2.534. Janë mbi 1.600 metra ngjitje dhe vetëm rreth dhjetë kilometra mes tyre.",
      cnr: "Gusinje leži na oko 920 metara. Zla Kolata, na granici, doseže 2.534. To je više od 1.600 metara uspona, a između njih svega desetak kilometara.",
    },
    photo: "zlaKolataNorthEast",
    place: "zla-kolata",
  },
  {
    id: "ice",
    topic: "ice",
    title: { en: "A river of ice", sq: "Një lumë akulli", cnr: "Rijeka od leda" },
    text: {
      en: "In the ice age a glacier 12.5 kilometres long came down from the peaks and past the place where Vusanje stands. It was the longest in this part of the Prokletije, and it carved the valley you walk through today.",
      sq: "Në epokën e akullnajave, një akullnajë 12,5 kilometra e gjatë zbriste nga majat dhe kalonte vendin ku ndodhet Vuthaj. Ishte më e gjata në këtë pjesë të Bjeshkëve të Nemuna dhe gdhendi luginën ku ecni sot.",
      cnr: "U ledeno doba glečer dug 12,5 kilometara spuštao se s vrhova i prolazio pored mjesta gdje je danas Vusanje. Bio je najduži u ovom dijelu Prokletija i izdubio je dolinu kojom danas hodate.",
    },
    photo: "ropojanaUpper",
    place: "ropojana",
  },
  {
    id: "melt",
    topic: "ice",
    title: { en: "Then it let go", sq: "Pastaj u tërhoq", cnr: "Onda se povukao" },
    text: {
      en: "Rubble left at about 990, 1,350 and 1,900 metres marks three stages of the ice in these mountains, each higher than the last. It is not quite over: across the border, at least four small glaciers were still alive in 2009.",
      sq: "Morenat rreth 990, 1.350 dhe 1.900 metra shënojnë tri faza të akullit në këto male, secila më lart se e para. Ende s'ka mbaruar krejt: përtej kufirit, më 2009 ishin gjallë të paktën katër akullnaja të vogla.",
      cnr: "Morene na oko 990, 1.350 i 1.900 metara obilježavaju tri faze leda u ovim planinama, svaka viša od prethodne. Nije sasvim gotovo: s druge strane granice 2009. su još živjela najmanje četiri mala glečera.",
    },
  },
  {
    id: "springs",
    topic: "water",
    title: { en: "The mountain drinks the rain", sq: "Mali e pi shiun", cnr: "Planina pije kišu" },
    text: {
      en: "These peaks are limestone. Rain and melting snow sink into the rock, travel through it, and come out again at its foot. Ali Pasha's Springs fill a whole pool this way, at about 6 °C all year.",
      sq: "Këto maja janë gëlqerore. Shiu dhe bora që shkrin futen në shkëmb, udhëtojnë nëpër të dhe dalin sërish në rrëzë. Kështu Burimet e Ali Pashës mbushin një pellg të tërë, rreth 6 °C gjatë gjithë vitit.",
      cnr: "Ovi vrhovi su od krečnjaka. Kiša i otopljeni snijeg poniru u stijenu, putuju kroz nju i ponovo izbijaju u podnožju. Tako Alipašini izvori pune cijelo jezerce, na oko 6 °C tokom cijele godine.",
    },
    photo: "aliPashaSprings",
    place: "ali-pashas-springs",
  },
  {
    id: "lake",
    topic: "water",
    title: { en: "A lake that comes and goes", sq: "Një liqen që vjen e shkon", cnr: "Jezero koje dolazi i odlazi" },
    text: {
      en: "Where the Ropojana valley ends, snowmelt gathers into a lake in early summer. By August or September it is a meadow. Further down, the blue eye of Oko Skakavice can fall dry in October.",
      sq: "Aty ku mbaron lugina e Ropojanës, në fillim të verës uji i borës mblidhet në një liqen. Deri në gusht a shtator bëhet livadh. Më poshtë, syri i kaltër i Oko Skakavices mund të thahet në tetor.",
      cnr: "Tamo gdje se dolina Ropojane završava, početkom ljeta voda od snijega skupi se u jezero. Do avgusta ili septembra to je livada. Niže, plavo Oko Skakavice može presušiti u oktobru.",
    },
    photo: "blueEye",
    place: "oko-skakavice",
  },
  {
    id: "sun",
    topic: "sun",
    title: { en: "The mountains decide when it's morning", sq: "Malet vendosin kur zbardh", cnr: "Planine odlučuju kad je jutro" },
    text: {
      en: "On the shortest day of the year, the sun clears the ridges above Vusanje at about {first} and is gone by about {last}. On the longest day the village gets some {hours} hours of it.",
      sq: "Në ditën më të shkurtër të vitit, dielli del mbi kreshtat e Vuthajve rreth orës {first} dhe ikën rreth orës {last}. Në ditën më të gjatë fshati e ka rreth {hours} orë.",
      cnr: "Najkraćeg dana u godini sunce se pojavi iznad grebena kod Vusanja oko {first}, a nestane oko {last}. Najdužeg dana selo ga ima oko {hours} sati.",
    },
  },
];

export type Topic = {
  id: TopicId;
  title: Localized;
  body: Localized<string[]>;
  /** What in the drawing is measured, and what isn't. */
  drawn: Localized;
  photo: keyof typeof commonsPhotos;
  places: string[];
  sources: string[];
};

/** The longer explanations on /valley. */
export const topics: Topic[] = [
  {
    id: "heights",
    title: { en: "The heights", sq: "Lartësitë", cnr: "Visine" },
    body: {
      en: [
        "The floor of the valley at Gusinje lies at about 920 metres. From there the road south climbs gently to Vusanje, and then the walls close in: limestone faces on both sides, and behind them the summits on the border with Albania.",
        "Zla Kolata, Montenegro's highest summit, reaches 2,534 metres about ten kilometres south-east of the town. Karanfili, above Grbaja, reaches 2,490.",
      ],
      sq: [
        "Fundi i luginës në Guci ndodhet rreth 920 metra. Prej aty rruga në jug ngjitet butë deri në Vuthaj, e pastaj muret mbyllen: faqe gëlqerore në të dy anët dhe pas tyre majat në kufirin me Shqipërinë.",
        "Kollata e Keqe, maja më e lartë e Malit të Zi, arrin 2.534 metra rreth dhjetë kilometra në juglindje të qytetit. Karanfili, mbi Gërbajë, arrin 2.490.",
      ],
      cnr: [
        "Dno doline kod Gusinja leži na oko 920 metara. Odatle se put na jug blago penje do Vusanja, a onda se zidovi zatvaraju: krečnjačke litice s obje strane, a iza njih vrhovi na granici s Albanijom.",
        "Zla Kolata, najviši vrh Crne Gore, doseže 2.534 metra desetak kilometara jugoistočno od grada. Karanfili, iznad Grbaje, dosežu 2.490.",
      ],
    },
    drawn: {
      en: "The land is drawn from satellite elevation data, a point about every 50 metres, and a third steeper than it is so the slopes read clearly. Sharp summits come out a little too low, so the heights of peaks in the text are the published ones. Woods, meadows, rivers and roads come from OpenStreetMap; the fine texture of the rock is drawn.",
      sq: "Toka vizatohet nga të dhëna satelitore të lartësisë, një pikë rreth çdo 50 metra, dhe një të tretën më e pjerrët se në të vërtetë që shpatet të dallohen. Majat e mprehta dalin pak më të ulëta, prandaj në tekst jepen lartësitë e botuara. Pyjet, livadhet, lumenjtë dhe rrugët vijnë nga OpenStreetMap; imtësia e shkëmbit është e vizatuar.",
      cnr: "Zemljište je nacrtano iz satelitskih podataka o visini, tačka na otprilike svakih 50 metara, i za trećinu strmije nego što jeste da bi se padine jasno vidjele. Oštri vrhovi ispadaju malo preniski, pa su u tekstu objavljene visine. Šume, livade, rijeke i putevi su iz OpenStreetMap-a; sitna tekstura stijena je docrtana.",
    },
    photo: "zlaKolataNorthEast",
    places: ["gusinje", "vusanje", "zla-kolata", "karanfili"],
    sources: ["terrain-tiles", "osm", "wiki-zla-kolata", "summitpost-karanfili"],
  },
  {
    id: "ice",
    title: { en: "The ice", sq: "Akulli", cnr: "Led" },
    body: {
      en: [
        "Ropojana is a valley made by ice. Geographers who mapped the rubble and scoured rock in these mountains worked out that its glacier was 12.5 kilometres long and covered 20 square kilometres, the longest in the central Prokletije. In Grbaja, next door, the ice was about 5 kilometres long.",
        "The ridges of rubble (moraines) lie in three groups, on average at about 990, 1,350 and 1,900 metres. The study reads them as three stages: one older than the peak of the last ice age, one at that peak, and one from the last cold spell after it. When it was published, nobody had yet dated the stones directly.",
        "It used to be thought that the ice reached as far as Lake Plav. The deposits there are now read as gravel spread by rivers.",
      ],
      sq: [
        "Ropojana është luginë e gdhendur nga akulli. Gjeografët që hartuan morenat dhe shkëmbinjtë e gërryer në këto male llogaritën se akullnaja e saj ishte 12,5 kilometra e gjatë dhe mbulonte 20 kilometra katrorë, më e gjata në Bjeshkët e Nemuna qendrore. Në Gërbajë, ngjitur, akulli ishte rreth 5 kilometra i gjatë.",
        "Kreshtat e gurishtes (morenat) ndahen në tri grupe, mesatarisht rreth 990, 1.350 dhe 1.900 metra. Studimi i lexon si tri faza: një më e vjetër se kulmi i epokës së fundit të akullnajave, një në atë kulm dhe një nga periudha e fundit e ftohtë pas tij. Kur u botua, askush nuk i kishte datuar ende drejtpërdrejt gurët.",
        "Dikur mendohej se akulli arrinte deri te Liqeni i Plavës. Depozitimet atje sot lexohen si zhavorr i sjellë nga lumenjtë.",
      ],
      cnr: [
        "Ropojana je dolina koju je napravio led. Geografi koji su kartirali morene i izbrušene stijene u ovim planinama izračunali su da je njen glečer bio dug 12,5 kilometara i pokrivao 20 kvadratnih kilometara, najduži u centralnim Prokletijama. U susjednoj Grbaji led je bio dug oko 5 kilometara.",
        "Bedemi kamenja (morene) leže u tri grupe, u prosjeku na oko 990, 1.350 i 1.900 metara. Studija ih čita kao tri faze: jednu stariju od vrhunca posljednjeg ledenog doba, jednu iz tog vrhunca i jednu iz posljednjeg hladnog perioda poslije njega. U vrijeme objavljivanja kamenje još niko nije direktno datirao.",
        "Ranije se mislilo da je led dopirao do Plavskog jezera. Naslage tamo danas se tumače kao šljunak koji su nanijele rijeke.",
      ],
    },
    drawn: {
      en: "The lengths come from the study. The line the ice followed is the floor of each valley in the elevation data. Its thickness is not known from our sources: it is drawn with the textbook curve for ice on a flat bed, so read it as an idea, not a measurement. Only these two valleys are shown; there were others.",
      sq: "Gjatësitë vijnë nga studimi. Vija që ndoqi akulli është fundi i çdo lugine sipas të dhënave të lartësisë. Trashësinë burimet tona nuk e japin: vizatohet me kurbën e teksteve shkollore për akull mbi shtrat të rrafshët, ndaj merreni si ide, jo si matje. Tregohen vetëm këto dy lugina; kishte edhe të tjera.",
      cnr: "Dužine su iz studije. Linija kojom je led išao je dno svake doline prema podacima o visini. Debljinu naši izvori ne navode: nacrtana je po udžbeničkoj krivoj za led na ravnoj podlozi, pa je shvatite kao predstavu, a ne mjerenje. Prikazane su samo ove dvije doline; bilo ih je još.",
    },
    photo: "ropojanaUpper",
    places: ["ropojana", "grbaja", "vusanje"],
    sources: ["milivojevic-2008", "wiki-ropojana", "hughes-2009"],
  },
  {
    id: "water",
    title: { en: "The water", sq: "Uji", cnr: "Voda" },
    body: {
      en: [
        "Limestone does not hold water on its surface. Rain and snowmelt go down through cracks and channels and run on inside the mountain, fast: tests with dye across Montenegro's limestone found the water moving about 2.65 kilometres a day on average.",
        "Where the rock ends, the water has to come out. That is why springs as big as Ali Pasha's rise at the very edge of the valley floor, and why they are so cold: 5.6 to 6.6 °C has been measured.",
        "Oko Skakavice, “the eye of the Skakavica”, is such a spring too. Its stream runs down to Vusanje and drops about 15 metres into the Grlja canyon. The lake at the end of Ropojana lives only from snowmelt and rain, so it comes and goes with the year.",
      ],
      sq: [
        "Guri gëlqeror nuk e mban ujin në sipërfaqe. Shiu dhe bora e shkrirë zbresin nëpër çarje e kanale dhe rrjedhin brenda malit, shpejt: provat me ngjyrues në gëlqerorët e Malit të Zi gjetën se uji lëviz mesatarisht rreth 2,65 kilometra në ditë.",
        "Aty ku mbaron shkëmbi, uji duhet të dalë. Prandaj burime aq të mëdha si ato të Ali Pashës dalin pikërisht në skajin e fundit të luginës dhe prandaj janë kaq të ftohta: janë matur 5,6 deri 6,6 °C.",
        "Edhe Oko Skakavice, “syri i Skakavicës”, është burim i tillë. Përroi i tij zbret deri në Vuthaj dhe bie rreth 15 metra në kanionin e Grlës. Liqeni në fund të Ropojanës mbahet vetëm nga bora e shkrirë dhe shiu, ndaj vjen e shkon me stinët.",
      ],
      cnr: [
        "Krečnjak ne zadržava vodu na površini. Kiša i otopljeni snijeg spuštaju se kroz pukotine i kanale i teku dalje unutar planine, i to brzo: opiti s bojom u krečnjacima Crne Gore pokazali su da voda u prosjeku prelazi oko 2,65 kilometara na dan.",
        "Tamo gdje se stijena završava, voda mora izaći. Zato izvori veliki kao Alipašini izbijaju na samoj ivici dna doline i zato su tako hladni: izmjereno je 5,6 do 6,6 °C.",
        "I Oko Skakavice je takav izvor. Njegov potok teče do Vusanja i pada oko 15 metara u kanjon Grlje. Jezero na kraju Ropojane živi samo od otopljenog snijega i kiše, pa dolazi i odlazi s godišnjim dobom.",
      ],
    },
    drawn: {
      en: "Rivers and the outline of the lake come from OpenStreetMap. How the lake shrinks between full and dry is drawn, not measured, and years differ. Our sources describe it from early summer to autumn only, so winter and spring are left out.",
      sq: "Lumenjtë dhe skica e liqenit vijnë nga OpenStreetMap. Si zvogëlohet liqeni nga i mbushur në i thatë është vizatuar, jo matur, dhe vitet ndryshojnë. Burimet tona e përshkruajnë vetëm nga fillimi i verës deri në vjeshtë, ndaj dimri dhe pranvera janë lënë jashtë.",
      cnr: "Rijeke i obris jezera su iz OpenStreetMap-a. Kako se jezero smanjuje od punog do suvog je nacrtano, a ne izmjereno, i godine se razlikuju. Naši izvori ga opisuju samo od početka ljeta do jeseni, pa su zima i proljeće izostavljeni.",
    },
    photo: "blueEye",
    places: ["ali-pashas-springs", "oko-skakavice", "grlja", "ropojana"],
    sources: ["springer-karst", "photomne-alipasa", "komoot-alipasa", "photomne-oko", "hikr-oko", "wiki-ropojana", "wiki-lake-ropojana"],
  },
  {
    id: "sun",
    title: { en: "The sun", sq: "Dielli", cnr: "Sunce" },
    body: {
      en: [
        "In a deep valley, sunrise is not when the sun comes up but when it clears the ridge. The model works that out for any day: where the sun stands, and how high the mountains rise in that direction.",
        "It is useful as well as beautiful. It tells you when a terrace gets its first warmth, when the light leaves a village, and why the snow in the shade of Grbaja's walls has little to fear in December.",
      ],
      sq: [
        "Në një luginë të thellë, dielli nuk lind kur ngrihet në horizont, por kur kalon kreshtën. Modeli e llogarit këtë për çdo ditë: ku ndodhet dielli dhe sa lart ngrihen malet në atë drejtim.",
        "Është e dobishme, jo vetëm e bukur. Tregon kur ngrohet një tarracë, kur ikën drita nga një fshat dhe pse bora në hijen e mureve të Gërbajës s'ka shumë nga se të trembet në dhjetor.",
      ],
      cnr: [
        "U dubokoj dolini izlazak sunca nije kad se sunce digne, nego kad pređe greben. Model to računa za svaki dan: gdje je sunce i koliko se planine dižu u tom pravcu.",
        "To je i korisno, ne samo lijepo. Pokazuje kad se terasa prvi put ugrije, kad svjetlost napusti selo i zašto snijeg u sjenci zidova Grbaje u decembru nema mnogo čega da se boji.",
      ],
    },
    drawn: {
      en: "Times are worked out from the sun's position and the elevation data for one point in each place, under a clear sky. Expect them to be right to within about a quarter of an hour; a tree or a house next to you changes them.",
      sq: "Orët llogariten nga pozicioni i diellit dhe të dhënat e lartësisë për një pikë në çdo vend, me qiell të kthjellët. Pritni një saktësi prej rreth një çerek ore; një pemë a një shtëpi pranë jush i ndryshon.",
      cnr: "Vremena su izračunata iz položaja sunca i podataka o visini za po jednu tačku u svakom mjestu, uz vedro nebo. Očekujte tačnost od oko četvrt sata; drvo ili kuća pored vas ih mijenja.",
    },
    photo: "grbajaEvening",
    places: ["vusanje", "grbaja", "gusinje"],
    sources: ["terrain-tiles"],
  },
];

export const valleyLead: Localized = {
  en: "Turn the valley in your hands. Bring back the ice, watch a lake disappear, and see where the sun falls on any day of the year.",
  sq: "Rrotullojeni luginën me dorë. Kthejeni akullin, shihni si zhduket një liqen dhe ku bie dielli në çdo ditë të vitit.",
  cnr: "Okrenite dolinu rukom. Vratite led, gledajte kako jezero nestaje i vidite gdje pada sunce bilo kog dana u godini.",
};

export const valleyVerification: Verification = {
  status: "desk-verified",
  lastChecked: "2026-12-22",
  owner: "Editorial team",
  sources: ["milivojevic-2008", "hughes-2009", "springer-karst", "terrain-tiles"],
  notes: {
    en: "The three scientific papers were read in abstracts and excerpts, not in full. A geographer should check this page before it is relied on.",
    sq: "Tri punimet shkencore u lexuan në përmbledhje dhe fragmente, jo të plota. Një gjeograf duhet ta kontrollojë këtë faqe para se të merret si e sigurt.",
    cnr: "Tri naučna rada pročitana su u sažecima i odlomcima, ne u cjelini. Geograf treba da provjeri ovu stranicu prije nego što se na nju oslonite.",
  },
};

export const valleyTranslations: TranslationStatus = { sq: "unreviewed", cnr: "unreviewed" };
