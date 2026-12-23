"use client";

import { useEffect, useRef, useState } from "react";

import { Photo } from "@/components/ui/Photo";
import { useI18n } from "@/i18n/client";
import { fill } from "@/i18n/localize";
import { cx } from "@/lib/cx";

import styles from "./FilmPlayer.module.css";
import { setPlaying, stopPlaying, useIsPlaying } from "./playing";
import type { FilmView } from "./types";

type Props = {
  film: FilmView;
  /** Unique on the page; two players of the same film are two players. */
  player: string;
  sizes: string;
  eager?: boolean;
  className?: string;
};

/** YouTube's own names for the languages of its player. */
const playerLanguage = { en: "en", sq: "sq", cnr: "sr-Latn" } as const;

/**
 * A film behind its cover. Pressing play puts YouTube's player (its
 * no-cookie address) in the cover's place; before that, nothing is asked of
 * YouTube.
 */
export function FilmPlayer({ film, player, sizes, eager, className }: Props) {
  const { lang, t } = useI18n();
  const playing = useIsPlaying(player);
  const [offline, setOffline] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => () => stopPlaying(player), [player]);
  // The button is gone once the film starts: whoever pressed it lands on the player.
  useEffect(() => {
    if (playing) frame.current?.focus({ preventScroll: true });
  }, [playing, film.id]);

  const play = () => {
    const connected = navigator.onLine;
    setOffline(!connected);
    if (connected) setPlaying(player);
  };

  if (playing) {
    const options = new URLSearchParams({ autoplay: "1", playsinline: "1", rel: "0", hl: playerLanguage[lang] });
    return (
      <div className={cx(styles.screen, className)}>
        <iframe
          ref={frame}
          key={film.id}
          className={styles.frame}
          src={`https://www.youtube-nocookie.com/embed/${film.id}?${options}`}
          title={film.title}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          // YouTube refuses to play for a page that doesn't say which site it is.
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  }

  return (
    <div className={cx(styles.screen, className)}>
      <button type="button" className={styles.play} aria-label={fill(t.films.play, { title: film.title, channel: film.channel })} onClick={play}>
        <Photo key={film.cover.src} src={film.cover.src} alt="" sizes={sizes} eager={eager} position={film.cover.position} className={styles.cover} />
        <span className={styles.shade} aria-hidden="true" />
        <span className={styles.symbol} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="38%" height="38%">
            <path d="M8 4.8v14.4a.9.9 0 0 0 1.4.75l11-7.2a.9.9 0 0 0 0-1.5l-11-7.2A.9.9 0 0 0 8 4.8Z" fill="currentColor" />
          </svg>
        </span>
        <span className={styles.from} aria-hidden="true">
          {t.films.from}
        </span>
      </button>
      {offline && (
        <p className={styles.offline} role="status">
          {t.films.offline}
        </p>
      )}
    </div>
  );
}
