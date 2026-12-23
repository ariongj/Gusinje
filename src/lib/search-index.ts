import "server-only";

import { businesses, guides, itineraries, places, recordPath, routes, tours } from "@/content";
import { historyLead } from "@/content/history";
import type { RecordKind } from "@/content/types";
import { films } from "@/content/films";
import { topics, valleyLead } from "@/content/valley-story";
import { href, type Locale } from "@/i18n/config";
import { getMessages } from "@/i18n";
import { fold, loc } from "@/i18n/localize";

export type SearchDoc = {
  key: string;
  kind: RecordKind;
  /** What it is, e.g. "Waterfall · Vusanje". */
  kindLabel: string;
  /** Said beside the name: an invented listing, or one nobody has checked. */
  mark?: "demo" | "open-data";
  title: string;
  summary: string;
  href: string;
  /** Folded names in every language plus alternate names. */
  names: string;
  /** Folded body text in this language and English. */
  text: string;
};

/** The search index for one language, built at build time and shipped with the search page. */
export function searchIndex(lang: Locale): SearchDoc[] {
  const t = getMessages(lang);
  const doc = (kind: RecordKind, slug: string, title: string, summary: string, names: string[], text: string[], kindLabel = t.search.kind[kind], mark?: SearchDoc["mark"]): SearchDoc => ({
    key: `${kind}:${slug}`,
    kind,
    kindLabel,
    mark,
    title,
    summary,
    href: href(lang, recordPath(kind, slug)),
    names: fold(names.filter(Boolean).join(" ")),
    text: fold(text.filter(Boolean).join(" ")),
  });
  return [
    ...places.map((p) =>
      doc(
        "place",
        p.slug,
        loc(p.name, lang),
        loc(p.summary, lang),
        [p.name.en, p.name.sq ?? "", p.name.cnr ?? "", ...p.altNames.map((a) => a.name)],
        [loc(p.summary, lang), ...loc(p.description, lang), p.summary.en, t.placeCategory[p.category], t.area[p.area]],
        `${t.placeCategory[p.category]} · ${t.area[p.area]}`,
      ),
    ),
    ...businesses.map((b) =>
      doc(
        "business",
        b.slug,
        b.name,
        loc(b.summary, lang),
        [b.name, ...(b.altNames ?? [])],
        [loc(b.summary, lang), b.summary.en, ...b.categories.map((c) => t.businessCategory[c]), b.area ? t.area[b.area] : ""],
        [...b.categories.map((c) => t.businessCategory[c]), ...(b.area ? [t.area[b.area]] : [])].join(" · "),
        b.origin?.kind,
      ),
    ),
    ...routes.map((r) =>
      doc("route", r.slug, loc(r.name, lang), loc(r.summary, lang), [r.name.en, r.name.sq ?? "", r.name.cnr ?? ""], [loc(r.summary, lang), r.summary.en, t.hikes.type[r.type]], `${t.hikes.type[r.type]} · ${t.area[r.area]}`),
    ),
    ...guides.map((g) =>
      doc(
        "guide",
        g.slug,
        loc(g.title, lang),
        loc(g.summary, lang),
        [g.title.en, g.title.sq ?? "", g.title.cnr ?? ""],
        [loc(g.summary, lang), ...g.sections.flatMap((s) => [loc(s.heading, lang), ...loc(s.body, lang)]), g.summary.en],
      ),
    ),
    // Pages that aren't records, found under the guides.
    {
      ...doc("guide", "valley", t.valley.title, loc(valleyLead, lang), [t.valley.title, ...topics.map((x) => loc(x.title, lang))], [loc(valleyLead, lang), ...topics.flatMap((x) => [...loc(x.body, lang), ...x.body.en])]),
      href: href(lang, "/valley"),
    },
    { ...doc("guide", "films", t.films.title, t.films.lead, [t.films.title, t.seasons.title], [t.films.lead, t.seasons.lead, ...films.flatMap((f) => [f.title, f.channel])]), href: href(lang, "/films") },
    { ...doc("guide", "history", t.history.title, loc(historyLead, lang), [t.history.title], [loc(historyLead, lang), historyLead.en]), href: href(lang, "/about/history") },
    ...tours.map((x) => doc("tour", x.slug, loc(x.title, lang), loc(x.intro, lang), [x.title.en, x.title.sq ?? "", x.title.cnr ?? ""], [loc(x.intro, lang)])),
    ...itineraries.map((i) =>
      doc("itinerary", i.slug, loc(i.title, lang), loc(i.summary, lang), [i.title.en, i.title.sq ?? "", i.title.cnr ?? ""], [loc(i.summary, lang), loc(i.interests, lang)]),
    ),
  ];
}
