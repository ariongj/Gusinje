"use client";

import { useState } from "react";

import { Photo } from "@/components/ui/Photo";
import type { FilmTopic } from "@/content/films";
import { useI18n } from "@/i18n/client";
import { fill } from "@/i18n/localize";
import ui from "@/styles/ui.module.css";

import { Lightbox } from "./Lightbox";
import styles from "./PhotoWall.module.css";
import type { WallPhoto } from "./types";

type Props = {
  photos: WallPhoto[];
  /** Buttons that narrow the wall; leave out for a few photos. */
  topics?: FilmTopic[];
  /** Name the place under each photo (not needed on the place's own page). */
  withPlaces?: boolean;
};

/** Rows of whole photos, each in its own shape. Pressing one opens it large. */
export function PhotoWall({ photos, topics, withPlaces = false }: Props) {
  const { t } = useI18n();
  const [topic, setTopic] = useState<FilmTopic | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const shown = topic ? photos.filter((p) => p.topic === topic) : photos;

  return (
    <div>
      {topics && (
        <div className={`${ui.chips} ${styles.topics}`} role="group" aria-label={t.films.show}>
          {[null, ...topics].map((x) => (
            <button key={x ?? "all"} type="button" className={ui.chip} aria-pressed={topic === x} onClick={() => setTopic(x)}>
              {x ? t.films.topics[x] : t.films.allTopics}
            </button>
          ))}
        </div>
      )}
      <ul className={styles.wall}>
        {shown.map((photo, i) => {
          // Very wide and very tall ones are cropped a little here, and whole when opened.
          const ratio = Math.min(2.4, Math.max(0.72, photo.width / photo.height));
          // On a phone: one across the screen, then a pair (see the styles).
          const phone = `(max-width: 700px) ${i % 3 ? 50 : 100}vw`;
          return (
            <li key={photo.src} className={styles.item} style={{ ["--ratio" as string]: ratio.toFixed(3) }}>
              <button type="button" className={styles.open} aria-label={fill(t.films.enlarge, { alt: photo.alt })} onClick={() => setOpen(i)}>
                <Photo src={photo.src} alt="" sizes={`${phone}, ${ratio > 2 ? 900 : 460}px`} position={photo.position} className={styles.photo} />
              </button>
              <p className={styles.caption}>
                {withPlaces && photo.place && <strong>{photo.place.name}</strong>}
                <span>
                  {photo.credit.author}, {photo.credit.license}
                </span>
              </p>
            </li>
          );
        })}
      </ul>
      {open !== null && <Lightbox photos={shown} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </div>
  );
}
