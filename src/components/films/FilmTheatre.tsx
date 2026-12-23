"use client";

import { useId, useState, type ReactNode } from "react";

import { Photo } from "@/components/ui/Photo";
import type { FilmTopic } from "@/content/films";
import { useI18n } from "@/i18n/client";
import { cx } from "@/lib/cx";

import { FilmCaption } from "./FilmCaption";
import { FilmPlayer } from "./FilmPlayer";
import styles from "./FilmTheatre.module.css";
import { setPlaying, useIsPlaying } from "./playing";
import type { FilmView } from "./types";

type Props = {
  films: FilmView[];
  /** Buttons that narrow the programme; leave out for a short one. */
  topics?: FilmTopic[];
  heading: ReactNode;
  /** The heading level the film's title takes under `heading`. */
  titleAs?: "h2" | "h3";
};

/** One big screen and its programme: pick a film from the list and it plays on the screen. */
export function FilmTheatre({ films, topics, heading, titleAs = "h3" }: Props) {
  const { t } = useI18n();
  const player = `theatre${useId()}`;
  const playing = useIsPlaying(player);
  const [shownId, setShownId] = useState(films[0].id);
  const [topic, setTopic] = useState<FilmTopic | null>(null);
  const film = films.find((f) => f.id === shownId) ?? films[0];
  const programme = topic ? films.filter((f) => f.topic === topic) : films;

  const pick = (id: string) => {
    setShownId(id);
    // Without a connection the film only goes up on the screen; its own button says why it can't play.
    if (navigator.onLine) setPlaying(player);
  };

  return (
    <div className={styles.theatre}>
      <div className={styles.inner}>
        <div className={styles.head}>
          <div>{heading}</div>
          {topics && (
            <div className={styles.topics} role="group" aria-label={t.films.show}>
              {[null, ...topics].map((x) => (
                <button key={x ?? "all"} type="button" className={styles.topic} aria-pressed={topic === x} onClick={() => setTopic(x)}>
                  {x ? t.films.topics[x] : t.films.allTopics}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className={styles.room}>
          <div className={styles.stage}>
            <FilmPlayer film={film} player={player} sizes="(max-width: 960px) 100vw, 800px" />
          </div>
          <div className={styles.about}>
            <FilmCaption film={film} as={titleAs} />
          </div>
          <div className={styles.programme}>
            <ol className={styles.list} aria-label={t.films.programme}>
              {programme.map((f) => {
                const shown = f.id === film.id;
                return (
                  <li key={f.id}>
                    <button type="button" className={cx(styles.item, shown && styles.shown)} aria-current={shown ? "true" : undefined} onClick={() => pick(f.id)}>
                      <span className={styles.thumb}>
                        <Photo src={f.cover.src} alt="" sizes="132px" position={f.cover.position} />
                        <span className={styles.arrow} aria-hidden="true" />
                      </span>
                      <span className={styles.words}>
                        <span className={styles.name} lang={f.titleLang}>
                          {f.title}
                        </span>
                        <span className={styles.meta}>{shown && playing ? t.films.playing : [f.places[0]?.name, f.channel].filter(Boolean).join(" · ")}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
