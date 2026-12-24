import Link from "next/link";
import type { ReactNode } from "react";

import { MAP_ICONS, type MapIcon } from "@/components/map/icons";
import { ArtTile, type ArtTone } from "@/components/ui/ArtTile";
import { Photo } from "@/components/ui/Photo";
import { photoAlt } from "@/components/ui/PhotoFigure";
import type { Photo as PhotoType } from "@/content/types";
import type { Locale } from "@/i18n/config";
import { cx } from "@/lib/cx";

import styles from "./RecordCard.module.css";

type Props = {
  href: string;
  title: string;
  kicker?: string;
  text?: string;
  photo?: PhotoType;
  lang: Locale;
  /** Badges under the title. */
  badges?: ReactNode;
  /** Actions below the card body (outside the main link). */
  footer?: ReactNode;
  /** Without a photo: the record's icon over the skyline, with this short label (on a view from the air, a small tag). */
  art?: { icon: MapIcon; tone: ArtTone; label?: string };
  /** What the picture is, when it isn't a photo of the record itself. */
  shows?: string;
  /** Shown instead of a photo when there is no art either. */
  placeholder?: string;
  /** A small mark over the picture's corner (e.g. "found"). */
  corner?: ReactNode;
  headingLevel?: 2 | 3;
  className?: string;
};

/**
 * A card linking to a record. The whole card is clickable through its title
 * link (stretched); footer actions stay separate buttons.
 */
export function RecordCard({ href, title, kicker, text, photo, lang, badges, footer, art, shows, placeholder, corner, headingLevel = 3, className }: Props) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <article className={cx(styles.card, className)} data-reveal="up">
      <div className={styles.media}>
        {photo ? (
          <Photo src={photo.src} alt={photoAlt(photo, lang)} sizes="(max-width: 700px) 100vw, 380px" position={photo.position} />
        ) : art ? (
          <ArtTile icon={art.icon} tone={art.tone} label={art.label} id={href} />
        ) : (
          <div className={styles.placeholder} aria-hidden={!placeholder}>
            {placeholder && <span>{placeholder}</span>}
          </div>
        )}
        {photo?.credit.kind === "aerial" && art?.label && (
          <span className={styles.tag}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={MAP_ICONS[art.icon]} />
            </svg>
            {art.label}
          </span>
        )}
        {photo && shows && <p className={styles.shows}>{shows}</p>}
        {corner && <div className={styles.corner}>{corner}</div>}
      </div>
      <div className={styles.body}>
        {kicker && <p className={styles.kicker}>{kicker}</p>}
        <Heading className={styles.title}>
          <Link href={href} className={styles.link} prefetch={false}>
            {title}
          </Link>
        </Heading>
        {badges && <div className={styles.badges}>{badges}</div>}
        {text && <p className={styles.text}>{text}</p>}
      </div>
      {footer && <div className={styles.footer}>{footer}</div>}
    </article>
  );
}
