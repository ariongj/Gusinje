"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { useI18n } from "@/i18n/client";
import { cx } from "@/lib/cx";
import { lightweight } from "@/lib/lightweight";
import ui from "@/styles/ui.module.css";

import styles from "./Seasons.module.css";

export type SeasonView = { id: string; src: string; name: string; date: string; text?: string };
export type SeasonLabel = { name: string; href: string; x: number; y: number };

/** How long "play" stays on a season and how long it takes to reach the next, in milliseconds. */
const STAY = 1500;
const TURN = 1700;

/**
 * The same view on four days, one melting into the next as the slider moves.
 * `of` names what the pictures show; `mapHref` opens the 3D map there (the season is added).
 */
export function Seasons({ seasons, labels = [], of, mapHref }: { seasons: SeasonView[]; labels?: SeasonLabel[]; of?: string; mapHref: string }) {
  const { t } = useI18n();
  const last = seasons.length - 1;
  const root = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const frame = useRef(0);
  /** The season a key or a name asked for, while the picture is on its way there. */
  const goal = useRef<number | null>(null);
  const [nearest, setNearest] = useState(0);
  const [playing, setPlaying] = useState(false);
  /** The other pictures, too: once the first is in view, or (on data saver) once somebody moves on. */
  const [all, setAll] = useState(false);
  const season = seasons[nearest];

  /** Where in the year the picture is: 0 is the first season, 1 the second, and in between a mix of both. */
  const show = (at: number) => {
    setAll(true);
    root.current?.style.setProperty("--at", String(at));
    if (slider.current) slider.current.value = String(at);
    setNearest(Math.round(at));
  };
  const stop = () => {
    cancelAnimationFrame(frame.current);
    goal.current = null;
    setPlaying(false);
  };
  /** Moves on from here to `end`, resting at each season on the way if `rest` is set. */
  const run = (end: number, rest: number) => {
    cancelAnimationFrame(frame.current);
    goal.current = rest ? null : end;
    let from = Number(slider.current?.value ?? 0);
    let to = rest ? Math.min(Math.floor(from) + 1, end) : end;
    let began = performance.now() + (rest ? 250 : 0);
    const time = rest ? TURN : 700;
    const step = (now: number) => {
      const part = Math.min(1, Math.max(0, (now - began) / time));
      show(from + (to - from) * part * part * (3 - 2 * part));
      if (part === 1) {
        if (to === end) {
          goal.current = null;
          return setPlaying(false);
        }
        from = to;
        to += 1;
        began = now + rest;
      }
      frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  useEffect(() => {
    if (all || lightweight() || !root.current) return;
    const seen = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setAll(true);
    });
    seen.observe(root.current);
    return () => seen.disconnect();
  }, [all]);

  const play = () => {
    if (playing) return stop();
    if (Number(slider.current?.value ?? 0) >= last) show(0);
    setPlaying(true);
    run(last, STAY);
  };

  return (
    <div ref={root} className={styles.year}>
      <div className={styles.panes}>
        <div className={cx(styles.window, of && styles.place)}>
          <div className={styles.view}>
            {(all ? seasons : seasons.slice(0, 1)).map((s, i) => (
              <Image key={s.id} src={s.src} alt={i === nearest ? `${of ? `${of}. ` : ""}${s.name}, ${s.date}${s.text ? `: ${s.text}` : ""}` : ""} fill sizes="(max-width: 700px) 420px, (max-width: 1280px) 100vw, 1280px" className={styles.picture} style={{ ["--n" as string]: i }} />
            ))}
            {labels.map((label) => (
              <Link key={label.href} href={label.href} className={cx(styles.label, label.x > 60 && styles.left)} style={{ left: `${label.x}%`, top: `${label.y}%` }} prefetch={false}>
                {label.name}
              </Link>
            ))}
          </div>
          {/* The picture straight from above has north at the top. */}
          {!of && (
            <p className={styles.north} aria-hidden="true">
              N
            </p>
          )}
        </div>
        <div className={styles.side}>
          <div className={styles.controls}>
            <button type="button" className={styles.play} aria-label={playing ? t.seasons.pause : t.seasons.play} title={playing ? t.seasons.pause : t.seasons.play} onClick={play}>
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                <path d={playing ? "M5 3h3.6v14H5zM11.4 3H15v14h-3.6z" : "M5 2.8v14.4a.8.8 0 0 0 1.2.7l11.4-7.2a.8.8 0 0 0 0-1.4L6.2 2.1a.8.8 0 0 0-1.2.7Z"} fill="currentColor" />
              </svg>
            </button>
            <div className={styles.scale}>
              <input
                ref={slider}
                type="range"
                className={styles.slider}
                min={0}
                max={last}
                step={0.01}
                defaultValue={0}
                aria-label={t.seasons.slider}
                aria-valuetext={`${season.name}, ${season.date}`}
                onInput={(e) => {
                  stop();
                  show(Number(e.currentTarget.value));
                }}
                onKeyDown={(e) => {
                  // One key press, one season, also while the picture is still on its way to the last one.
                  const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
                  if (!by) return;
                  e.preventDefault();
                  const next = Math.min(last, Math.max(0, (goal.current ?? nearest) + by));
                  if (next === goal.current) return;
                  stop();
                  run(next, 0);
                }}
              />
              <div className={styles.names}>
                {seasons.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    className={styles.name}
                    aria-pressed={i === nearest}
                    onClick={() => {
                      stop();
                      run(i, 0);
                    }}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <p className={cx(styles.text, season.text && styles.long)}>
            <strong>{season.date}</strong> {season.text}
          </p>
          <Link href={`${mapHref}${mapHref.includes("?") ? "&" : "?"}season=${season.id}`} className={ui.buttonSmall} prefetch={false}>
            {t.seasons.see3d}
          </Link>
        </div>
      </div>
    </div>
  );
}
