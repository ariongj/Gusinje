import type { Metadata } from "next";

import { PageIntro } from "@/components/content/PageIntro";
import { SearchPage } from "@/components/search/SearchPage";
import { getPlace } from "@/content";
import { getMessages, resolveLocale } from "@/i18n";
import { href } from "@/i18n/config";
import { fold, loc } from "@/i18n/localize";
import { searchIndex } from "@/lib/search-index";
import { pageMetadata } from "@/lib/seo";
import ui from "@/styles/ui.module.css";

export async function generateMetadata({ params }: PageProps<"/[lang]/search">): Promise<Metadata> {
  const lang = resolveLocale((await params).lang);
  const t = getMessages(lang);
  return pageMetadata({ lang, path: "/search", title: t.search.title, description: t.search.hint });
}

export default async function Search({ params }: PageProps<"/[lang]/search">) {
  const lang = resolveLocale((await params).lang);
  const t = getMessages(lang);
  const docs = searchIndex(lang);
  // Only searches that find something in this edition of the guide.
  const ideas = [
    loc(getPlace("vusanje").name, lang),
    t.placeCategory.waterfall,
    t.placeCategory.spring,
    t.placeCategory.lake,
    t.hikes.type.summit,
    t.businessCategory.restaurant,
    t.businessCategory.guesthouse,
    t.businessCategory.guide,
  ].filter((idea) => {
    const words = fold(idea).split(" ");
    return docs.some((d) => words.every((w) => d.names.includes(w) || d.text.includes(w)));
  });
  return (
    <>
      <PageIntro lang={lang} t={t} title={t.search.title} crumbs={[[t.nav.home, href(lang)]]} />
      <div className={ui.wrap}>
        <div className={ui.section}>
          <SearchPage docs={docs} ideas={ideas} />
        </div>
      </div>
    </>
  );
}
