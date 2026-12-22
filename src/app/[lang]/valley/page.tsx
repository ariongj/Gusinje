import type { Metadata } from "next";
import Link from "next/link";

import { SourceList } from "@/components/content/SourceList";
import { TranslationNotice } from "@/components/content/TranslationNotice";
import { VerificationPanel } from "@/components/content/VerificationPanel";
import { PhotoFigure } from "@/components/ui/PhotoFigure";
import { points } from "@/components/valley/state";
import { ValleyLab } from "@/components/valley/ValleyLab";
import { places, recordPath } from "@/content";
import { commonsPhotos } from "@/content/photos";
import { iceStages, sunDays, type TopicId, topics, valleyLead, valleyTranslations, valleyVerification, waterSeasons } from "@/content/valley-story";
import { getMessages, resolveLocale } from "@/i18n";
import { href } from "@/i18n/config";
import { loc } from "@/i18n/localize";
import { pageMetadata } from "@/lib/seo";
import ui from "@/styles/ui.module.css";

import styles from "./valley.module.css";

export async function generateMetadata({ params }: PageProps<"/[lang]/valley">): Promise<Metadata> {
  const lang = resolveLocale((await params).lang);
  const t = getMessages(lang);
  return pageMetadata({ lang, path: "/valley", title: t.valley.title, description: loc(valleyLead, lang), image: commonsPhotos.ropojanaUpper });
}

export default async function ValleyPage({ params }: PageProps<"/[lang]/valley">) {
  const lang = resolveLocale((await params).lang);
  const t = getMessages(lang);
  const nameOf = (slug: string) => {
    const place = places.find((p) => p.slug === slug);
    return place && loc(place.name, lang);
  };
  const names = { ...Object.fromEntries(Object.keys(points).flatMap((id) => (nameOf(id) ? [[id, nameOf(id)!]] : []))), lake: t.valley.lakeName };
  const titles = Object.fromEntries(topics.map((x) => [x.id, loc(x.title, lang)])) as Record<TopicId, string>;

  return (
    <>
      <header className={styles.top}>
        <div className={ui.wrap}>
          <nav aria-label={t.common.breadcrumb} className={styles.crumbs}>
            <ol>
              <li>
                <Link href={href(lang)} prefetch={false}>
                  {t.nav.home}
                </Link>
              </li>
              <li>
                <Link href={href(lang, "/about")} prefetch={false}>
                  {t.nav.about}
                </Link>
              </li>
            </ol>
          </nav>
          <div className={styles.titleRow}>
            <h1 className={styles.h1}>{t.valley.title}</h1>
            <p className={styles.lead}>{loc(valleyLead, lang)}</p>
          </div>
        </div>
      </header>

      {/* Links such as #ice open the model on that topic. */}
      <div className={styles.anchors}>
        {topics.map((x) => (
          <span key={x.id} id={x.id} />
        ))}
      </div>
      <ValleyLab
        titles={titles}
        names={names}
        stages={iceStages.map((s) => ({ reach: s.reach, name: loc(s.name, lang), text: loc(s.text, lang) }))}
        seasons={waterSeasons.map((s) => ({ lake: s.lake, name: loc(s.name, lang), text: loc(s.text, lang) }))}
        days={sunDays.map((d) => ({ id: d.id, date: d.date, name: loc(d.name, lang) }))}
      />

      <div className={`${ui.wrap} ${styles.long}`}>
        <TranslationNotice status={valleyTranslations} lang={lang} t={t} />
        {topics.map((topic) => {
          const photo = commonsPhotos[topic.photo];
          return (
            <section key={topic.id} className={styles.topic} aria-labelledby={`about-${topic.id}`}>
              <div className={styles.words}>
                <h2 id={`about-${topic.id}`} className={styles.h2}>
                  {loc(topic.title, lang)}
                </h2>
                {loc(topic.body, lang).map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                <div className={styles.links}>
                  <a href={`#${topic.id}`} className={ui.button}>
                    {t.valley.showOnModel}
                  </a>
                  {topic.places.map((slug) => (
                    <Link key={slug} href={href(lang, recordPath("place", slug))} className={ui.chip} prefetch={false}>
                      {nameOf(slug)}
                    </Link>
                  ))}
                </div>
              </div>
              <div className={styles.side}>
                <PhotoFigure photo={photo} lang={lang} t={t} sizes="(max-width: 860px) 100vw, 45vw" />
                <div className={styles.drawn}>
                  <h3>{t.valley.howDrawn}</h3>
                  <p>{loc(topic.drawn, lang)}</p>
                  <SourceList ids={topic.sources} lang={lang} t={t} />
                </div>
              </div>
            </section>
          );
        })}
        <VerificationPanel verification={valleyVerification} lang={lang} t={t} path="/valley" />
      </div>
    </>
  );
}
