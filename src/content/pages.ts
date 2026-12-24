/**
 * Long-form page text: About the Region, About this guide, and the proposal
 * for tourism partners. Facts cite sources (ids in ./sources.ts). The partner
 * section is a proposal only — nothing in it is agreed, approved or endorsed.
 */


import type { Localized } from "./types";

export type ProseSection = { heading: Localized; body: Localized<string[]>; sources?: string[] };

export const aboutRegion: { lead: Localized; sections: ProseSection[] } = {
  lead: {
    en: "Gusinje and Vusanje lie in north-eastern Montenegro, close to the border with Albania, where green valleys run up into the limestone walls of the Prokletije.",
    sq: "Gucia dhe Vuthaj ndodhen në verilindje të Malit të Zi, pranë kufirit me Shqipërinë, ku lugina të gjelbra ngjiten drejt mureve gëlqerore të Bjeshkëve të Nemuna.",
    cnr: "Gusinje i Vusanje leže na sjeveroistoku Crne Gore, blizu granice s Albanijom, gdje se zelene doline penju ka krečnjačkim zidovima Prokletija.",
  },
  sections: [
    {
      heading: { en: "The valleys", sq: "Luginat", cnr: "Doline" },
      body: {
        en: [
          "From Gusinje a road runs south to the village of Vusanje, about 4.5 km away, where the Grlja waterfall and the Oko Skakavice spring lie close together. Beyond Vusanje, the Ropojana valley continues to the Albanian border and a seasonal lake.",
          "West of Gusinje, the Grbaja valley lies about 7 km away under the jagged Karanfili massif. Montenegro's highest summit, Zla Kolata, stands on the border about 10 km south of Gusinje.",
        ],
        sq: [
          "Nga Gucia një rrugë shkon në jug drejt fshatit Vuthaj, rreth 4,5 km larg, ku ujëvara e Grlës dhe burimi Oko Skakavice ndodhen pranë njëri-tjetrit. Përtej Vuthajve, lugina e Ropojanës vazhdon deri te kufiri me Shqipërinë dhe një liqen sezonal.",
          "Në perëndim të Gucisë, lugina e Gërbajës ndodhet rreth 7 km larg nën masivin e dhëmbëzuar të Karanfilit. Maja më e lartë e Malit të Zi, Kollata e Keqe, ngrihet në kufi rreth 10 km në jug të Gucisë.",
        ],
        cnr: [
          "Iz Gusinja put vodi na jug do sela Vusanje, oko 4,5 km daleko, gdje su vodopad Grlja i izvor Oko Skakavice blizu jedno drugom. Iza Vusanja dolina Ropojane nastavlja se do granice s Albanijom i sezonskog jezera.",
          "Zapadno od Gusinja, oko 7 km daleko, leži dolina Grbaja ispod nazubljenog masiva Karanfila. Najviši vrh Crne Gore, Zla Kolata, nalazi se na granici oko 10 km južno od Gusinja.",
        ],
      },
      sources: ["mapcarta-gusinje", "summitpost-karanfili", "wiki-gusinje-municipality", "wiki-ropojana"],
    },
    {
      heading: { en: "Prokletije National Park", sq: "Parku Kombëtar i Bjeshkëve të Nemuna", cnr: "Nacionalni park Prokletije" },
      body: {
        en: [
          "Prokletije National Park was established by Montenegro's 2009 Law on National Parks. Its management plan gives an area of 16,630 hectares, in IUCN category II, and the park is managed by the public enterprise National Parks of Montenegro.",
          "The park records most visitors from June to October. Its management plan counts 13 maintained hiking trails of about 200 km in total, and notes that most markings need renewing.",
        ],
        sq: [
          "Parku Kombëtar i Bjeshkëve të Nemuna u themelua me Ligjin për Parqet Kombëtare të Malit të Zi të vitit 2009. Plani i menaxhimit jep një sipërfaqe prej 16.630 hektarësh, në kategorinë II të IUCN, dhe parku administrohet nga ndërmarrja publike Parqet Kombëtare të Malit të Zi.",
          "Parku regjistron më shumë vizitorë nga qershori deri në tetor. Plani i menaxhimit numëron 13 shtigje ecjeje të mirëmbajtura me gjithsej rreth 200 km dhe vëren se shumica e shenjave duhet të rinovohen.",
        ],
        cnr: [
          "Nacionalni park Prokletije osnovan je Zakonom o nacionalnim parkovima Crne Gore iz 2009. Plan upravljanja navodi površinu od 16.630 hektara, u kategoriji II IUCN-a, a parkom upravlja JP Nacionalni parkovi Crne Gore.",
          "Park bilježi najveću posjećenost od juna do oktobra. Plan upravljanja navodi 13 uređenih planinarsko-pješačkih staza ukupne dužine oko 200 km i ističe da većinu markacija treba obnoviti.",
        ],
      },
      sources: ["np-prokletije-plan", "np-plan-2026", "np-montenegro"],
    },
    {
      heading: { en: "Two languages, many names", sq: "Dy gjuhë, shumë emra", cnr: "Dva jezika, mnogo naziva" },
      body: {
        en: [
          "Albanian and Montenegrin are both spoken here, and most places have two names: Gusinje is Gucia, Vusanje is Vuthaj, Zla Kolata is Kollata e Keqe. This guide shows both, with correct spelling, so you can recognise places on signs and maps.",
        ],
        sq: [
          "Këtu flitet edhe shqip edhe malazisht, dhe shumica e vendeve kanë dy emra: Gucia është Gusinje, Vuthaj është Vusanje, Kollata e Keqe është Zla Kolata. Ky udhëzues i tregon të dyja, me drejtshkrim të saktë, që t'i njihni vendet në tabela dhe harta.",
        ],
        cnr: [
          "Ovdje se govore i albanski i crnogorski, a većina mjesta ima dva naziva: Gusinje je Gucia, Vusanje je Vuthaj, Zla Kolata je Kollata e Keqe. Ovaj vodič prikazuje oba, s pravilnim pisanjem, da biste mjesta prepoznali na tablama i kartama.",
        ],
      },
      sources: ["wiki-gusinje", "wiki-vusanje", "wiki-zla-kolata"],
    },
    {
      heading: { en: "One street, three faiths", sq: "Një rrugë, tri besime", cnr: "Jedna ulica, tri vjere" },
      body: {
        en: [
          "In the centre of Gusinje the Vizier's Mosque, the Orthodox Church of St. Đorđe and the Catholic Church of St. Anton stand on the same street. The Vizier's Mosque is described as the oldest preserved mosque in the town.",
        ],
        sq: [
          "Në qendër të Gucisë, Xhamia e Vezirit, Kisha Ortodokse e Shën Gjergjit dhe Kisha Katolike e Shën Ndout ndodhen në të njëjtën rrugë. Xhamia e Vezirit përshkruhet si xhamia më e vjetër e ruajtur në qytet.",
        ],
        cnr: [
          "U centru Gusinja Vezirova džamija, pravoslavna crkva Svetog Đorđa i katolička crkva Svetog Antona nalaze se u istoj ulici. Vezirova džamija opisuje se kao najstarija sačuvana džamija u gradu.",
        ],
      },
      sources: ["mne-travel-mountain-towns", "recultivatur-mosque"],
    },
  ],
};

export const aboutPlatform: { lead: Localized; sections: ProseSection[] } = {
  lead: {
    en: "A concept for a destination guide, shown with Gusinje, Vusanje and the Prokletije as its example. It is not an official tourism website and is not endorsed by any tourism organisation or public body.",
    sq: "Koncept për një udhëzues destinacioni, i treguar me Gucinë, Vuthajt dhe Bjeshkët e Nemuna si shembull. Nuk është faqe zyrtare turistike dhe nuk është i miratuar nga asnjë organizatë turistike apo institucion publik.",
    cnr: "Koncept vodiča za destinaciju, prikazan na primjeru Gusinja, Vusanja i Prokletija. Nije zvanični turistički sajt i ne podržava ga nijedna turistička organizacija niti javna institucija.",
  },
  sections: [
    {
      heading: { en: "What this is", sq: "Çfarë është kjo", cnr: "Šta je ovo" },
      body: {
        en: [
          "A working destination platform, complete enough to use, with one real valley as its example. Nobody runs it as a public service yet, and its name is a working title. The organisations and businesses it mentions have not commissioned or approved it.",
        ],
        sq: [
          "Një platformë destinacioni që funksionon, mjaft e plotë për t'u përdorur, me një luginë të vërtetë si shembull. Askush nuk e drejton ende si shërbim publik dhe emri i saj është i përkohshëm. Organizatat dhe bizneset që përmend nuk e kanë porositur as miratuar.",
        ],
        cnr: [
          "Platforma za destinaciju koja radi i dovoljno je potpuna za korišćenje, sa stvarnom dolinom kao primjerom. Još je niko ne vodi kao javni servis, a naziv je radni. Organizacije i objekti koje pominje nijesu je naručili niti odobrili.",
        ],
      },
    },
    {
      heading: { en: "How information is checked", sq: "Si kontrollohet informacioni", cnr: "Kako se provjeravaju informacije" },
      body: {
        en: [
          "Every place, listing, walk and guide shows how it is known: checked on site, checked against published sources, supplied by the business, or not yet verified — with the date of the last check, who keeps it current, and its sources.",
          "Practical facts such as fees, opening times, distances and prices appear only when a source confirms them. Missing facts are shown as missing, never guessed. Where sources disagree, the page says so.",
          "For this first release, the desk checks were made from published sources in October 2026. None of the places has yet been checked on the ground for this guide.",
        ],
        sq: [
          "Çdo vend, listim, shteg dhe udhëzues tregon si dihet: i kontrolluar në vend, i kontrolluar me burime të publikuara, i dhënë nga biznesi, ose ende i paverifikuar — me datën e kontrollit të fundit, kush e mban të përditësuar dhe burimet e tij.",
          "Faktet praktike si tarifat, oraret, distancat dhe çmimet shfaqen vetëm kur një burim i konfirmon. Faktet që mungojnë tregohen si të munguara, kurrë të hamendësuara. Kur burimet nuk pajtohen, faqja e thotë.",
          "Për këtë botim të parë, kontrollet u bënë me burime të publikuara në tetor 2026. Asnjë nga vendet nuk është kontrolluar ende në terren për këtë udhëzues.",
        ],
        cnr: [
          "Svako mjesto, oglas, staza i vodič pokazuje kako se zna: provjereno na licu mjesta, provjereno u objavljenim izvorima, dostavljeno od strane objekta ili još neprovjereno — s datumom posljednje provjere, ko ga održava i izvorima.",
          "Praktične informacije kao što su ulaznice, radno vrijeme, udaljenosti i cijene prikazuju se samo kada ih izvor potvrdi. Ono što nedostaje prikazuje se kao nedostajuće, nikad nagađano. Kada se izvori ne slažu, stranica to navodi.",
          "Za ovo prvo izdanje provjere su rađene u objavljenim izvorima u oktobru 2026. Nijedno mjesto još nije provjereno na terenu za ovaj vodič.",
        ],
      },
    },
    {
      heading: { en: "Listings", sq: "Listimet", cnr: "Oglasi" },
      body: {
        en: [
          "The directory is just starting and does not yet list every business. Listings are ordered A–Z and nobody pays for position. There are no sponsored listings; if they are ever offered, they will be clearly labelled and kept separate from reviews.",
          "Each feature says whether it is self-reported by the business or independently checked. Businesses can submit a listing, claim an existing one after verification, or suggest corrections. Owners will be able to edit only their own listings and will never be able to change reviews.",
        ],
        sq: [
          "Drejtoria sapo ka nisur dhe nuk i rendit ende të gjitha bizneset. Listimet renditen sipas alfabetit dhe askush nuk paguan për pozicionin. Nuk ka listime të sponsorizuara; nëse ofrohen ndonjëherë, do të shënohen qartë dhe do të mbahen të ndara nga vlerësimet.",
          "Çdo veçori tregon nëse është vetëdeklaruar nga biznesi apo kontrolluar në mënyrë të pavarur. Bizneset mund të paraqesin një listim, të marrin në pronësi një ekzistues pas verifikimit, ose të sugjerojnë korrigjime. Pronarët do të mund të redaktojnë vetëm listimet e tyre dhe kurrë nuk do të mund të ndryshojnë vlerësimet.",
        ],
        cnr: [
          "Imenik je tek počeo i još ne navodi sve objekte. Oglasi su poređani abecedno i niko ne plaća za poziciju. Nema sponzorisanih oglasa; ako se ikada ponude, biće jasno označeni i odvojeni od recenzija.",
          "Za svaku stavku piše da li je navodi sam objekat ili je nezavisno provjerena. Objekti mogu prijaviti oglas, preuzeti postojeći nakon provjere ili predložiti ispravke. Vlasnici će moći da uređuju samo svoje oglase i nikada neće moći da mijenjaju recenzije.",
        ],
      },
    },
    {
      heading: { en: "Reviews and tips (not open yet)", sq: "Vlerësimet dhe këshillat (ende jo të hapura)", cnr: "Recenzije i savjeti (još nijesu otvoreni)" },
      body: {
        en: [
          "Reviews and community tips will open once an approved account and moderation service is connected. Until then, every page shows “No reviews yet” and the forms work only as a preview — nothing is sent or stored. No ratings are copied from other websites.",
          "When open: visitors sign in with a verified email address, can edit or delete their own contributions, and can report problems. Moderation removes spam, impersonation, private information and abuse, but not honest criticism. Businesses can reply publicly but cannot change reviews. Safety-related corrections are handled first.",
        ],
        sq: [
          "Vlerësimet dhe këshillat e komunitetit do të hapen sapo të lidhet një shërbim i miratuar llogarish dhe moderimi. Deri atëherë, çdo faqe tregon “Ende pa vlerësime” dhe formularët funksionojnë vetëm si parapamje — asgjë nuk dërgohet as ruhet. Asnjë vlerësim nuk kopjohet nga faqe të tjera.",
          "Kur të hapen: vizitorët hyjnë me një adresë email të verifikuar, mund të redaktojnë ose fshijnë kontributet e tyre dhe mund të raportojnë probleme. Moderimi heq spamin, imitimin, të dhënat private dhe abuzimin, por jo kritikën e ndershme. Bizneset mund të përgjigjen publikisht, por nuk mund t'i ndryshojnë vlerësimet. Korrigjimet që lidhen me sigurinë trajtohen të parat.",
        ],
        cnr: [
          "Recenzije i savjeti zajednice biće otvoreni kada se poveže odobreni servis za naloge i moderaciju. Do tada svaka stranica prikazuje „Još nema recenzija”, a obrasci rade samo kao pregled — ništa se ne šalje niti čuva. Nijedna ocjena nije preuzeta s drugih sajtova.",
          "Kada se otvore: posjetioci se prijavljuju potvrđenom email adresom, mogu da uređuju ili brišu svoje priloge i da prijave probleme. Moderacija uklanja spam, lažno predstavljanje, privatne podatke i uvrede, ali ne i iskrenu kritiku. Objekti mogu javno odgovoriti, ali ne mogu mijenjati recenzije. Ispravke vezane za bezbjednost rješavaju se prve.",
        ],
      },
    },
    {
      heading: { en: "Privacy", sq: "Privatësia", cnr: "Privatnost" },
      body: {
        en: [
          "This site sets no cookies and runs no analytics. My Trip is stored only in your browser; a shared trip link carries the trip itself, after the # sign, which browsers don't send to servers. Pages you open are also saved in your browser so they work without signal; clearing this site's data removes them. “Show where I am” on the map asks your browser for your position and draws it on your screen only; it is never sent or stored. The treasure hunt's passport — your stamps, badges and revealed clues — is stored in your browser only, and “I'm here” compares your position with the place on your device.",
          "The map loads its tiles from OpenFreeMap (OpenStreetMap data) and elevation tiles from Amazon Web Services' open data. Those services receive your IP address when your browser fetches them. “Send enquiry” opens your own email app; nothing passes through this site.",
          "Films play from YouTube. Nothing is asked of YouTube until you press play on one; from then on it receives your IP address and may store data on your device, under Google's privacy policy.",
        ],
        sq: [
          "Kjo faqe nuk vendos cookies dhe nuk përdor analitikë. Udhëtimi im ruhet vetëm në shfletuesin tuaj; një lidhje e ndarë udhëtimi mbart vetë udhëtimin, pas shenjës #, të cilën shfletuesit nuk ua dërgojnë serverëve. Faqet që hapni ruhen gjithashtu në shfletuesin tuaj, që të punojnë edhe pa sinjal; fshirja e të dhënave të kësaj faqeje i heq ato. “Trego ku jam” në hartë i kërkon shfletuesit pozicionin tuaj dhe e vizaton vetëm në ekranin tuaj; nuk dërgohet e nuk ruhet kurrë. Pasaporta e gjuetisë së thesarit — vulat, stemat dhe të dhënat e zbuluara — ruhet vetëm në shfletuesin tuaj, dhe “Jam këtu” e krahason pozicionin tuaj me vendin në pajisjen tuaj.",
          "Harta ngarkon pllakat nga OpenFreeMap (të dhëna të OpenStreetMap) dhe pllakat e lartësisë nga të dhënat e hapura të Amazon Web Services. Këto shërbime marrin adresën tuaj IP kur shfletuesi juaj i shkarkon. “Dërgo pyetje” hap aplikacionin tuaj të emailit; asgjë nuk kalon përmes kësaj faqeje.",
          "Filmat luhen nga YouTube. Asgjë nuk kërkohet prej tij derisa të shtypni luaj; që nga ai çast ai merr adresën tuaj IP dhe mund të ruajë të dhëna në pajisjen tuaj, sipas politikës së privatësisë së Google.",
        ],
        cnr: [
          "Ovaj sajt ne postavlja kolačiće i ne koristi analitiku. Moje putovanje čuva se samo u vašem pregledaču; podijeljeni link putovanja nosi samo putovanje, iza znaka #, koji pregledači ne šalju serverima. Stranice koje otvorite čuvaju se i u vašem pregledaču, da bi radile i bez signala; brisanje podataka ovog sajta ih uklanja. „Prikaži gdje sam” na karti traži od pregledača vašu poziciju i crta je samo na vašem ekranu; nikada se ne šalje niti čuva. Pasoš potrage za blagom — vaši pečati, značke i otkriveni tragovi — čuva se samo u vašem pregledaču, a „Ovdje sam” upoređuje vašu poziciju s mjestom na vašem uređaju.",
          "Karta učitava pločice s OpenFreeMap-a (podaci OpenStreetMap-a) i pločice visina iz otvorenih podataka Amazon Web Services-a. Ti servisi primaju vašu IP adresu kada ih vaš pregledač preuzme. „Pošalji upit” otvara vašu email aplikaciju; ništa ne prolazi kroz ovaj sajt.",
          "Filmovi se puštaju s YouTube-a. Od njega se ništa ne traži dok ne pustite film; od tada prima vašu IP adresu i može čuvati podatke na vašem uređaju, prema Google-ovoj politici privatnosti.",
        ],
      },
    },
    {
      heading: { en: "Translations", sq: "Përkthimet", cnr: "Prevodi" },
      body: {
        en: [
          "English is the source language. The Albanian and Montenegrin texts are drafts and are marked as unreviewed until a fluent local editor has checked them.",
        ],
        sq: ["Anglishtja është gjuha burimore. Tekstet shqip dhe malazisht janë drafte dhe shënohen si të pashqyrtuara derisa t'i kontrollojë një redaktor vendas që i flet rrjedhshëm."],
        cnr: ["Engleski je izvorni jezik. Albanski i crnogorski tekstovi su nacrti i označeni su kao nepregledani dok ih ne provjeri lokalni urednik koji tečno govori jezik."],
      },
    },
  ],
};

/** One working part of the platform, shown on the concept page with a link into it. */
/** `path` also names its picture: public/screens/<lang>/<path>-<width>.webp (scripts/screens.mjs). */
export type ConceptPart = { path: string; title: Localized; text: Localized };

export const partners: {
  status: Localized;
  lead: Localized;
  parts: ConceptPart[];
  /** Before and after the list of candidate places for a pilot. */
  sections: ProseSection[];
  pilot: ProseSection[];
  pilotPlaces: Localized<string[]>;
  running: ProseSection[];
} = {
  status: {
    en: "This is a concept. Nothing here has been agreed with, approved by or endorsed by any tourism organisation or public body. A partnership, the use of official logos, sponsorship or data sharing would each need a written agreement.",
    sq: "Ky është një koncept. Asgjë këtu nuk është rënë dakord, miratuar apo mbështetur nga ndonjë organizatë turistike apo institucion publik. Partneriteti, përdorimi i logove zyrtare, sponsorizimi apo ndarja e të dhënave do të kërkonin secili marrëveshje me shkrim.",
    cnr: "Ovo je koncept. Ništa ovdje nije dogovoreno, odobreno niti podržano od strane bilo koje turističke organizacije ili javne institucije. Partnerstvo, korišćenje zvaničnih logotipa, sponzorstvo ili dijeljenje podataka zahtijevali bi pisani sporazum.",
  },
  lead: {
    en: "Everything a visitor needs in one place, shown here with one real valley. The name, colours, languages and region are yours to change.",
    sq: "Gjithçka i duhet vizitorit në një vend, e treguar këtu me një luginë të vërtetë. Emri, ngjyrat, gjuhët dhe rajoni janë tuajat për t'i ndryshuar.",
    cnr: "Sve što posjetiocu treba na jednom mjestu, prikazano na jednoj stvarnoj dolini. Naziv, boje, jezici i region su vaši da ih promijenite.",
  },
  parts: [
    {
      path: "/explore",
      title: { en: "The valley in 3D", sq: "Lugina në 3D", cnr: "Dolina u 3D" },
      text: {
        en: "Real mountains under real satellite pictures, in any of four seasons. Fly into a place, lay the map flat, or read it all as a list.",
        sq: "Male të vërteta nën pamje të vërteta satelitore, në cilëndo nga katër stinët. Fluturoni drejt një vendi, shtrijeni hartën ose lexoni gjithçka si listë.",
        cnr: "Stvarne planine pod stvarnim satelitskim snimcima, u bilo kojem od četiri godišnja doba. Doletite do mjesta, položite kartu ili čitajte sve kao spisak.",
      },
    },
    {
      path: "/valley",
      title: { en: "A valley that explains itself", sq: "Një luginë që shpjegohet vetë", cnr: "Dolina koja sama sebe objašnjava" },
      text: {
        en: "A model of the land to turn by hand: ice comes and goes, a lake dries, and the sun moves over the ridges on any day of the year.",
        sq: "Një model i tokës që rrotullohet me dorë: akulli vjen e shkon, një liqen thahet dhe dielli lëviz mbi kreshta në çdo ditë të vitit.",
        cnr: "Model zemljišta koji se okreće rukom: led dolazi i odlazi, jezero presušuje, a sunce prelazi preko grebena bilo kog dana u godini.",
      },
    },
    {
      path: "/hunt",
      title: { en: "A treasure hunt", sq: "Një gjueti thesari", cnr: "Potraga za blagom" },
      text: {
        en: "Clues to real places, a hot-or-cold compass, stamps on site and badges: a reason to visit the next place too.",
        sq: "Të dhëna për vende të vërteta, një busull ngrohtë-ftohtë, vula në vend dhe stema: një arsye për të vizituar edhe vendin tjetër.",
        cnr: "Tragovi do stvarnih mjesta, kompas toplo-hladno, pečati na licu mjesta i značke: razlog da se posjeti i sljedeće mjesto.",
      },
    },
    {
      path: "/tours",
      title: { en: "Guided flights", sq: "Fluturime të udhëhequra", cnr: "Vođeni letovi" },
      text: {
        en: "Narrated tours over the 3D map, and trip plans flown stop by stop. Each has a text version.",
        sq: "Ture me rrëfim mbi hartën 3D dhe plane udhëtimi të fluturuara ndalesë pas ndalese. Secila ka edhe version me tekst.",
        cnr: "Ture s naracijom iznad 3D karte i planovi puta, stanica po stanica. Svaka ima i tekstualnu verziju.",
      },
    },
    {
      path: "/plan",
      title: { en: "A trip planner", sq: "Një planifikues udhëtimi", cnr: "Planer putovanja" },
      text: {
        en: "Save places, group them by day, print them or share a link. No account, and nothing leaves the phone.",
        sq: "Ruani vende, grupojini sipas ditëve, printojini ose ndani një lidhje. Pa llogari dhe asgjë nuk del nga telefoni.",
        cnr: "Sačuvajte mjesta, grupišite ih po danima, odštampajte ili podijelite link. Bez naloga, i ništa ne napušta telefon.",
      },
    },
    {
      path: "/stay",
      title: { en: "A fair directory", sq: "Një drejtori e drejtë", cnr: "Pravičan imenik" },
      text: {
        en: "Listings in A–Z order that say what was checked and what the business said. Owners can claim theirs.",
        sq: "Listime sipas alfabetit që tregojnë çfarë u kontrollua dhe çfarë tha biznesi. Pronarët mund ta marrin listimin e tyre.",
        cnr: "Oglasi po abecedi koji kažu šta je provjereno, a šta navodi objekat. Vlasnici mogu preuzeti svoj oglas.",
      },
    },
    {
      path: "/films",
      title: { en: "Films and photos", sq: "Filma dhe foto", cnr: "Filmovi i fotografije" },
      text: {
        en: "Films by people who were there, a wall of photos with their authors, and the valley's year seen from space.",
        sq: "Filma nga njerëz që kanë qenë atje, një mur fotografish me autorët e tyre dhe viti i luginës i parë nga hapësira.",
        cnr: "Filmovi ljudi koji su bili tamo, zid fotografija s njihovim autorima i godina u dolini viđena iz svemira.",
      },
    },
    {
      path: "/admin",
      title: { en: "An editor's overview", sq: "Një pasqyrë për redaktorët", cnr: "Pregled za urednike" },
      text: {
        en: "What is verified, what is missing and what still needs translating, for every record on the site.",
        sq: "Çfarë është verifikuar, çfarë mungon dhe çfarë duhet ende përkthyer, për çdo regjistrim në faqe.",
        cnr: "Šta je provjereno, šta nedostaje i šta još treba prevesti, za svaki zapis na sajtu.",
      },
    },
  ],
  sections: [
    {
      heading: { en: "Make it your own", sq: "Bëjeni tuajin", cnr: "Neka bude vaš" },
      body: {
        en: [
          "The name, wordmark, operator and web address sit in one file, and the colours in another. Pages, search, the map, share cards and QR codes follow.",
          "Another region needs its own records (places, walks, listings, tours and hunts, all in one folder), its map settings in one file, and its skyline, seasons from the air and valley model, which the included scripts make from open elevation and satellite data.",
        ],
        sq: [
          "Emri, shkrimi i logos, operatori dhe adresa e internetit janë në një skedar, ngjyrat në një tjetër. Faqet, kërkimi, harta, kartat e ndarjes dhe kodet QR i ndjekin.",
          "Një rajon tjetër kërkon regjistrimet e veta (vende, shtigje, listime, ture dhe gjueti, të gjitha në një dosje), cilësimet e hartës në një skedar, si dhe vijën e maleve, stinët nga ajri dhe modelin e luginës, të cilat skriptet e përfshira i bëjnë nga të dhëna të hapura lartësie dhe satelitore.",
        ],
        cnr: [
          "Naziv, logotip, operater i web adresa nalaze se u jednom fajlu, a boje u drugom. Stranice, pretraga, karta, kartice za dijeljenje i QR kodovi ih prate.",
          "Drugi region traži svoje zapise (mjesta, staze, oglase, ture i potrage, sve u jednom folderu), podešavanja karte u jednom fajlu, kao i svoju liniju planina, godišnja doba iz vazduha i model doline, koje priložene skripte prave iz otvorenih visinskih i satelitskih podataka.",
        ],
      },
    },
    {
      heading: { en: "What works today, and what is left", sq: "Çfarë funksionon sot dhe çfarë mbetet", cnr: "Šta radi danas, a šta ostaje" },
      body: {
        en: [
          "Working: everything linked above, in three languages, on phones and on computers. The site is a set of static files, so any web host can serve it. It needs no server or database and sets no cookies, and pages already opened keep working without signal.",
          "Left for whoever takes it on: checking the content on the ground, a fluent review of the Albanian and Montenegrin texts, and real listings in place of the demo ones. Reviews and submissions open once accounts and moderation are connected; their database design is written and tested, but not running.",
        ],
        sq: [
          "Funksionon: gjithçka e lidhur më sipër, në tri gjuhë, në telefon dhe në kompjuter. Faqja është një grup skedarësh statikë, ndaj çdo host mund ta shërbejë. Nuk kërkon server as bazë të dhënash, nuk vendos cookies, dhe faqet e hapura punojnë edhe pa sinjal.",
          "Mbetet për atë që e merr përsipër: kontrolli i përmbajtjes në terren, rishikimi i teksteve shqip e malazisht nga një folës i rrjedhshëm dhe listime të vërteta në vend të atyre demo. Vlerësimet dhe dërgimet hapen kur të lidhen llogaritë dhe moderimi; projekti i bazës së të dhënave është shkruar dhe testuar, por nuk është në punë.",
        ],
        cnr: [
          "Radi: sve što je povezano iznad, na tri jezika, na telefonu i na računaru. Sajt je skup statičkih fajlova, pa ga može služiti svaki hosting. Ne treba mu server ni baza, ne postavlja kolačiće, a već otvorene stranice rade i bez signala.",
          "Ostaje onome ko ga preuzme: provjera sadržaja na terenu, pregled albanskih i crnogorskih tekstova od strane nekoga ko tečno govori jezik i pravi oglasi umjesto demo oglasa. Recenzije i prijave otvaraju se kada se povežu nalozi i moderacija; dizajn baze je napisan i testiran, ali nije pokrenut.",
        ],
      },
    },
    {
      heading: { en: "For visitors", sq: "Për vizitorët", cnr: "Za posjetioce" },
      body: {
        en: [
          "One place to explore the valley in 3D, on a map or as a list; pages for each place with sources and check dates; walks with honest information about what is and isn't verified; practical tips; and a trip planner that works without an account — in English, Albanian and Montenegrin, and on phones with slow connections.",
        ],
        sq: [
          "Një vend për të eksploruar luginën në 3D, në hartë ose si listë; faqe për çdo vend me burime dhe data kontrolli; shtigje me informacion të ndershëm për atë që është dhe s'është verifikuar; këshilla praktike; dhe një planifikues udhëtimi që punon pa llogari — në anglisht, shqip dhe malazisht, dhe në telefona me lidhje të ngadalta.",
        ],
        cnr: [
          "Jedno mjesto za istraživanje doline u 3D, na karti ili kao spisak; stranice za svako mjesto s izvorima i datumima provjere; staze s iskrenim informacijama o tome šta jeste, a šta nije provjereno; praktični savjeti; i planer putovanja koji radi bez naloga — na engleskom, albanskom i crnogorskom, i na telefonima sa sporim internetom.",
        ],
      },
    },
    {
      heading: { en: "For local businesses", sq: "Për bizneset vendore", cnr: "Za lokalne objekte" },
      body: {
        en: [
          "A free, fair listing: A–Z order, no paid placement, a clear line between what a business says and what has been checked, direct contact links (call, website, email enquiry, WhatsApp where approved), and the chance to claim and maintain their own listing after verification.",
        ],
        sq: [
          "Një listim falas dhe i drejtë: renditje sipas alfabetit, pa pozicion me pagesë, ndarje e qartë mes asaj që thotë biznesi dhe asaj që është kontrolluar, lidhje kontakti direkte (telefon, faqe interneti, pyetje me email, WhatsApp kur miratohet), dhe mundësia për ta marrë në pronësi e për ta mirëmbajtur listimin pas verifikimit.",
        ],
        cnr: [
          "Besplatan i pravičan oglas: abecedni redosljed, bez plaćenih pozicija, jasna razlika između onoga što objekat navodi i onoga što je provjereno, direktni kontakti (poziv, sajt, upit emailom, WhatsApp gdje je odobren) i mogućnost da nakon provjere preuzmu i održavaju svoj oglas.",
        ],
      },
    },
  ],
  pilot: [
    {
      heading: { en: "Proposed pilot: five to eight verified places", sq: "Pilot i propozuar: pesë deri në tetë vende të verifikuara", cnr: "Predloženi pilot: pet do osam provjerenih lokacija" },
      body: {
        en: [
          "Together with local partners, check a small set of places on the ground: exact positions, access, accessibility limits, warnings and seasonal notes, with photos taken with permission. Each would then be marked “checked on site” with the date and the partner responsible.",
          "These are candidates; the final choice would be the partners'.",
        ],
        sq: [
          "Së bashku me partnerët vendorë, të kontrollohet në terren një grup i vogël vendesh: pozicionet e sakta, qasja, kufizimet e aksesueshmërisë, paralajmërimet dhe shënimet sezonale, me foto të bëra me leje. Secili do të shënohej pastaj “i kontrolluar në vend” me datën dhe partnerin përgjegjës.",
          "Këto janë vende kandidate; zgjedhja përfundimtare do t'u takonte partnerëve.",
        ],
        cnr: [
          "Zajedno s lokalnim partnerima, provjeriti na terenu mali broj mjesta: tačne položaje, pristup, ograničenja pristupačnosti, upozorenja i sezonske napomene, s fotografijama snimljenim uz dozvolu. Svako bi zatim bilo označeno kao „provjereno na licu mjesta” s datumom i odgovornim partnerom.",
          "Ovo su kandidati; konačan izbor bio bi na partnerima.",
        ],
      },
    },
  ],
  pilotPlaces: {
    en: [
      "Ali Pasha's Springs",
      "Grlja waterfall viewpoint (not the canyon)",
      "Oko Skakavice",
      "Vusanje village centre",
      "Grbaja valley entry point",
      "Ropojana valley entry point",
      "Gusinje centre: the Vizier's Mosque and the churches of St. Đorđe and St. Anton",
      "A visitor-information point",
    ],
    sq: [
      "Burimet e Ali Pashës",
      "Pika e shikimit të ujëvarës së Grlës (jo kanioni)",
      "Oko Skakavice",
      "Qendra e fshatit Vuthaj",
      "Pika e hyrjes në luginën e Gërbajës",
      "Pika e hyrjes në luginën e Ropojanës",
      "Qendra e Gucisë: Xhamia e Vezirit dhe kishat e Shën Gjergjit e të Shën Ndout",
      "Një pikë informacioni për vizitorët",
    ],
    cnr: [
      "Alipašini izvori",
      "Vidikovac na vodopad Grlja (ne kanjon)",
      "Oko Skakavice",
      "Centar sela Vusanje",
      "Ulazni punkt u dolinu Grbaja",
      "Ulazni punkt u dolinu Ropojane",
      "Centar Gusinja: Vezirova džamija i crkve Svetog Đorđa i Svetog Antona",
      "Info-punkt za posjetioce",
    ],
  },
  running: [
    {
      heading: { en: "Verification and corrections", sq: "Verifikimi dhe korrigjimet", cnr: "Provjera i ispravke" },
      body: {
        en: [
          "Partners would review content for their area, flag errors through the correction form, and approve official links. Safety-related corrections would be reviewed first. Every record shows who keeps it current and when it was last checked.",
        ],
        sq: [
          "Partnerët do të shqyrtonin përmbajtjen për zonën e tyre, do të sinjalizonin gabimet përmes formularit të korrigjimit dhe do të miratonin lidhjet zyrtare. Korrigjimet që lidhen me sigurinë do të shqyrtoheshin të parat. Çdo regjistrim tregon kush e mban të përditësuar dhe kur u kontrollua për herë të fundit.",
        ],
        cnr: [
          "Partneri bi pregledali sadržaj za svoje područje, prijavljivali greške kroz obrazac za ispravke i odobravali zvanične linkove. Ispravke vezane za bezbjednost pregledale bi se prve. Svaki zapis pokazuje ko ga održava i kada je posljednji put provjeren.",
        ],
      },
    },
    {
      heading: { en: "QR codes at willing locations", sq: "Kode QR në vendet e gatshme", cnr: "QR kodovi na voljnim lokacijama" },
      body: {
        en: [
          "Every page already has a printable QR code. Cards could be placed — only where owners agree — at accommodation and visitor-information points, linking to the place, the map or the guide in the visitor's language.",
        ],
        sq: [
          "Çdo faqe ka tashmë një kod QR për printim. Kartat mund të vendoseshin — vetëm aty ku pajtohen pronarët — në akomodime dhe pika informacioni, me lidhje te vendi, harta ose udhëzuesi në gjuhën e vizitorit.",
        ],
        cnr: [
          "Svaka stranica već ima QR kod za štampu. Kartice bi se mogle postaviti — samo gdje se vlasnici slože — u smještajnim objektima i info-punktovima, s linkom ka mjestu, karti ili vodiču na jeziku posjetioca.",
        ],
      },
    },
    {
      heading: { en: "Measuring use, privately", sq: "Matja e përdorimit, në mënyrë private", cnr: "Mjerenje korišćenja, privatno" },
      body: {
        en: [
          "Today the site collects no analytics. A pilot would use cookie-free, aggregate statistics only — page views by language and section, QR scans by location — with no personal data, shared with partners in a monthly summary. This would be switched on only with the partners' agreement and a published privacy notice.",
        ],
        sq: [
          "Sot faqja nuk mbledh analitikë. Një pilot do të përdorte vetëm statistika të përgjithshme pa cookies — shikime faqesh sipas gjuhës dhe seksionit, skanime QR sipas vendit — pa të dhëna personale, të ndara me partnerët në një përmbledhje mujore. Kjo do të aktivizohej vetëm me pëlqimin e partnerëve dhe me një njoftim privatësie të publikuar.",
        ],
        cnr: [
          "Sajt danas ne prikuplja analitiku. Pilot bi koristio samo zbirnu statistiku bez kolačića — preglede stranica po jeziku i rubrici, skeniranja QR kodova po lokaciji — bez ličnih podataka, s mjesečnim izvještajem za partnere. To bi se uključilo samo uz saglasnost partnera i objavljeno obavještenje o privatnosti.",
        ],
      },
    },
    {
      heading: { en: "Link or embed", sq: "Lidhje ose integrim", cnr: "Link ili ugradnja" },
      body: {
        en: [
          "Partners could link to the guide or embed the map on their own website. The embed would show the same places, with attribution, and could be removed at any time.",
        ],
        sq: [
          "Partnerët mund të lidheshin me udhëzuesin ose të integronin hartën në faqen e tyre. Integrimi do të tregonte të njëjtat vende, me atribuim, dhe mund të hiqej në çdo kohë.",
        ],
        cnr: [
          "Partneri bi mogli da postave link ka vodiču ili da ugrade kartu na svoj sajt. Ugrađena karta prikazivala bi ista mjesta, uz navođenje izvora, i mogla bi se ukloniti u svakom trenutku.",
        ],
      },
    },
  ],
};
