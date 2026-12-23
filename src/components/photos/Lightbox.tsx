"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";

import { PhotoCredit } from "@/components/ui/PhotoCredit";
import { useI18n } from "@/i18n/client";
import { fill } from "@/i18n/localize";
import imageLoader from "@/lib/image-loader";

import styles from "./Lightbox.module.css";
import type { WallPhoto } from "./types";

type Props = {
  photos: WallPhoto[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
};

/** A swipe this long (in pixels) turns to the next photo. */
const SWIPE = 45;

/** One photo, whole and as large as the window allows; arrows, arrow keys or a swipe go on to the next. */
export function Lightbox({ photos, index, onIndex, onClose }: Props) {
  const { t } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const from = useRef<{ x: number; y: number } | null>(null);
  const photo = photos[index];
  const many = photos.length > 1;
  const turn = (by: number) => onIndex((index + by + photos.length) % photos.length);

  useEffect(() => {
    const element = dialog.current!;
    const opener = document.activeElement as HTMLElement | null;
    element.showModal();
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = overflow;
      element.close();
      opener?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className={styles.box}
      aria-label={fill(t.explore.photoOf, { i: index + 1, n: photos.length })}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (!many) return;
        if (e.key === "ArrowRight") turn(1);
        if (e.key === "ArrowLeft") turn(-1);
      }}
    >
      <div className={styles.bar}>
        <p className={styles.count} aria-live="polite">
          {many && fill(t.explore.photoOf, { i: index + 1, n: photos.length })}
        </p>
        <button type="button" className={styles.round} aria-label={t.common.close} onClick={onClose}>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path d="m4.5 4.5 11 11m0-11-11 11" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <div
        className={styles.stage}
        onClick={(e) => {
          // Beside the picture: back to the page.
          if (e.target === e.currentTarget) onClose();
        }}
        onPointerDown={(e) => {
          from.current = e.isPrimary ? { x: e.clientX, y: e.clientY } : null;
        }}
        onPointerUp={(e) => {
          const start = from.current;
          from.current = null;
          if (!start || !many || e.pointerType === "mouse") return;
          const dx = e.clientX - start.x;
          if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(e.clientY - start.y)) turn(dx < 0 ? 1 : -1);
        }}
      >
        <div
          key={photo.src}
          className={styles.picture}
          style={{
            ["--ratio" as string]: photo.width / photo.height,
            // The small copy from the wall stands in until the large one arrives.
            backgroundImage: `url("${imageLoader({ src: photo.src, width: 640 })}")`,
          }}
        >
          <Image src={photo.src} alt={photo.alt} fill sizes="100vw" loading="eager" draggable={false} />
        </div>
        {many && (
          <>
            <button type="button" className={`${styles.round} ${styles.previous}`} aria-label={t.films.previousPhoto} onClick={() => turn(-1)}>
              <svg width="22" height="22" viewBox="0 0 18 18" aria-hidden="true">
                <path d="M11 3.5 5.5 9l5.5 5.5" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button type="button" className={`${styles.round} ${styles.next}`} aria-label={t.films.nextPhoto} onClick={() => turn(1)}>
              <svg width="22" height="22" viewBox="0 0 18 18" aria-hidden="true">
                <path d="m7 3.5 5.5 5.5L7 14.5" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </>
        )}
      </div>
      <div className={styles.words}>
        <div>
          <p className={styles.alt}>{photo.alt}</p>
          <PhotoCredit credit={photo.credit} t={t} tone="light" />
        </div>
        {photo.place && (
          <p className={styles.links}>
            <Link href={photo.place.href} prefetch={false} onClick={onClose}>
              {photo.place.name}
            </Link>
            {photo.place.mapHref && (
              <Link href={photo.place.mapHref} prefetch={false} onClick={onClose}>
                {t.common.showOnMap}
              </Link>
            )}
          </p>
        )}
      </div>
    </dialog>
  );
}
