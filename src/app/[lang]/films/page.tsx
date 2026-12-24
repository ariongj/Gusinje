import type { Metadata } from "next";
import Link from "next/link";

import { FilmTheatre } from "@/components/films/FilmTheatre";
import { PhotoWall } from "@/components/photos/PhotoWall";
import { Seasons } from "@/components/photos/Seasons";
import { films, filmTopics } from "@/content/films";
import { commonsPhotos } from "@/content/photos";
import { getMessages, resolveLocale } from "@/i18n";
import { href } from "@/i18n/config";
import { filmView } from "@/lib/film-data";
import { allWallPhotos } from "@/lib/photo-wall";
import { seasonLabels, seasonViews } from "@/lib/season-view";
import { pageMetadata } from "@/lib/seo";
import ui from "@/styles/ui.module.css";

import styles from "./films.module.css";

export async function generateMetadata({ params }: PageProps<"/[lang]/films">): Promise<Metadata> {
  const lang = resolveLocale((await params).lang);
  const t = getMessages(lang);
  return pageMetadata({ lang, path: "/films", title: t.films.title, description: t.films.lead, image: commonsPhotos.grbajaUpper });
}

export default async function FilmsPage({ params }: PageProps<"/[lang]/films">) {
  const lang = resolveLocale((await params).lang);
  const t = getMessages(lang);
  const photos = allWallPhotos(lang);
  const links: Record<string, { label: string; url: string }> = {
    "{privacy}": { label: t.films.privacyLink, url: `https://policies.google.com/privacy?hl=${lang === "cnr" ? "sr-Latn" : lang}` },
    "{terms}": { label: t.films.termsLink, url: "https://www.youtube.com/t/terms" },
  };

  return (
    <>
      <FilmTheatre
        films={films.map((film) => filmView(film, lang))}
        topics={filmTopics.filter((topic) => films.some((f) => f.topic === topic))}
        titleAs="h2"
        heading={
          <>
            <nav aria-label={t.common.breadcrumb} className={styles.crumbs}>
              <Link href={href(lang)} prefetch={false}>
                {t.nav.home}
              </Link>
            </nav>
            <h1 className={styles.h1}>{t.films.title}</h1>
            <p>{t.films.lead}</p>
          </>
        }
      />
      <div className={ui.wrap}>
        <p className={styles.small}>
          {t.films.owners}{" "}
          {t.films.privacy.split(/(\{privacy\}|\{terms\})/).map((part) =>
            links[part] ? (
              <a key={part} href={links[part].url} target="_blank" rel="noopener noreferrer" className={ui.textLink}>
                {links[part].label}
              </a>
            ) : (
              part
            ),
          )}
        </p>
        <section className={styles.block} aria-labelledby="year">
          <h2 id="year" className={styles.h2}>
            {t.seasons.title}
          </h2>
          <p className={styles.text}>{t.seasons.lead}</p>
          <Seasons seasons={seasonViews(lang)} labels={seasonLabels(lang)} mapHref={href(lang, "/explore")} />
          <p className={styles.small}>{t.seasons.note}</p>
        </section>
        <section className={styles.photos} aria-labelledby="photos">
          <h2 id="photos" className={styles.h2}>
            {t.films.photosHeading}
          </h2>
          <p className={styles.text}>{t.films.photosText}</p>
          <PhotoWall photos={photos} topics={filmTopics.filter((topic) => photos.some((p) => p.topic === topic))} withPlaces />
        </section>
      </div>
    </>
  );
}
