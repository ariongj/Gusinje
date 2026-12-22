"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Photo } from "@/components/ui/Photo";
import { useI18n } from "@/i18n/client";
import { href } from "@/i18n/config";
import { fill, localizeNumbers } from "@/i18n/localize";
import { cx } from "@/lib/cx";

import { clock, inSun, lerp, played, points, storyAt, storySteps, storyState, type StoryStep, sunAt, sunPlaces, WINTER_DAY } from "./state";
import { type StageHandle, type StageLabel, ValleyStage } from "./ValleyStage";
import styles from "./ValleyStory.module.css";

export type StoryChapter = {
  id: Exclude<StoryStep, "start" | "end">;
  title: string;
  text: string;
  photo?: { src: string; alt: string; position?: string };
  /** The place the chapter is about: name and address. */
  place?: { name: string; href: string };
};

type Props = {
  chapters: StoryChapter[];
  /** How far the ice reached at each stage, metres. */
  stages: [number, number][];
  /** Names of the places marked on the model. */
  names: Record<string, string>;
};

/** The moment that explains each chapter best: shown before the scripts run, and to visitors who switched movement off. */
const BEST: Record<StoryStep, number> = { start: 1, heights: 1, ice: 1, melt: 0.33, springs: 1, lake: 0, sun: 0.5, end: 1 };

/** What the big figure on each card says at one moment. */
type Readout = { value: string; sun?: string };

/**
 * The home page's story: ordinary cards scroll past while the model behind
 * them stands still and changes with the reader's position. The page scrolls
 * as any other; nothing is held back or taken over.
 */
export function ValleyStory({ chapters, stages, names }: Props) {
  const { lang, t } = useI18n();
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<StageHandle>(null);
  const stepsRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<StoryStep>("start");
  const [lit, setLit] = useState("");

  const metres = useCallback((n: number) => `${localizeNumbers(Math.round(n).toLocaleString("en"), lang)} m`, [lang]);

  const readoutAt = useCallback(
    (step: StoryStep, k: number): Readout => {
      const state = storyAt(step, k, stages);
      switch (step) {
        case "heights":
          return { value: metres(Math.round(state.level / 10) * 10) };
        case "ice":
          return { value: `${localizeNumbers((state.ice[0] / 1000).toFixed(1), lang)} km` };
        case "melt": {
          const i = Math.min(stages.length - 1, Math.floor(k * (stages.length - 1) + 0.35));
          return { value: ["≈ 990 m", "≈ 1,350 m", "≈ 1,900 m"].map((x) => localizeNumbers(x, lang))[i] ?? t.valley.today };
        }
        case "springs":
          return { value: localizeNumbers("5.6–6.6 °C", lang) };
        case "lake":
          return { value: state.lake > 0.85 ? t.valley.full : state.lake > 0.1 ? t.valley.shrinking : t.valley.dry };
        case "sun": {
          const minutes = Math.round(lerp(WINTER_DAY.from, WINTER_DAY.to, k) / 5) * 5;
          const sun = sunAt(WINTER_DAY.month, WINTER_DAY.day, minutes);
          return { value: clock(minutes), sun: sunPlaces.filter((slug) => inSun(slug, sun)).join(" ") };
        }
        default:
          return { value: "" };
      }
    },
    [lang, metres, stages, t],
  );

  useEffect(() => {
    const steps = stepsRef.current;
    const root = rootRef.current;
    if (!steps || !root) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const read = () => {
      frame = 0;
      const middle = window.innerHeight / 2;
      const boxes = Array.from(steps.children, (el) => el.getBoundingClientRect());
      if (boxes[0].top > window.innerHeight * 1.5 || boxes[boxes.length - 1].bottom < -200) return;
      let i = boxes.findIndex((b) => b.bottom > middle);
      if (i < 0) i = boxes.length - 1;
      const x = Math.min(0.999, Math.max(0, (middle - boxes[i].top) / boxes[i].height));
      const step = storySteps[i];
      const best = BEST[step];
      stageRef.current?.set(still ? storyAt(step, best, stages) : storyState(i + x, stages));
      const { value, sun } = readoutAt(step, still ? best : played(x));
      const figure = steps.children[i].querySelector("[data-figure]");
      if (figure && figure.textContent !== value) figure.textContent = value;
      setActive(step);
      setLit(sun ?? "");
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    root.dataset.running = "";
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [readoutAt, stages]);

  const labels = useMemo((): StageLabel[] => {
    const at = (id: keyof typeof points, note?: string, kind?: StageLabel["kind"], text = names[id]): StageLabel => ({ id, ...points[id], text, note, kind });
    switch (active) {
      case "heights":
        return [at("zla-kolata", metres(2534)), at("gusinje", metres(920)), at("vusanje")];
      case "ice":
        return [at("vusanje"), { id: "ropojana-ice", ...points.ropojana, h: points.ropojana.h + 330, text: names.ropojana, kind: "ice" }, { id: "grbaja-ice", ...points.grbaja, h: points.grbaja.h + 170, text: names.grbaja, kind: "ice" }, at("gusinje")];
      case "melt":
        return [at("990", undefined, "ice", localizeNumbers("≈ 990 m", lang)), at("1350", undefined, "ice", localizeNumbers("≈ 1,350 m", lang)), at("1900", undefined, "ice", localizeNumbers("≈ 1,900 m", lang)), at("gusinje")];
      case "springs":
        return [at("ali-pashas-springs", undefined, "water"), at("oko-skakavice", undefined, "water"), at("grlja", undefined, "water"), at("gusinje")];
      case "lake":
        // The name stands clear of the water it belongs to.
        return [{ ...at("lake", undefined, "water"), h: points.lake.h + 90 }, at("oko-skakavice", undefined, "water"), at("vusanje")];
      case "sun":
        return sunPlaces.map((slug) => {
          const on = lit.split(" ").includes(slug);
          return at(slug, on ? t.valley.inSun : t.valley.inShade, on ? "sun" : "shade");
        });
      case "end":
        return [at("gusinje"), at("vusanje")];
      default:
        return [at("gusinje"), at("vusanje"), at("zla-kolata"), at("karanfili")];
    }
  }, [active, lang, lit, metres, names, t]);

  const titles = chapters.map((c) => [c.id, c.title] as const);

  return (
    <section ref={rootRef} className={styles.story} aria-labelledby="story">
      <div className={styles.hold}>
        <ValleyStage
          ref={stageRef}
          className={styles.stage}
          start={storyAt("start", 0, stages)}
          labels={labels}
          alt={t.valley.alt}
          still={active === "end" ? "start" : active}
          shift={active === "start" || active === "end" ? { wide: [0, -0.5], tall: [0, -0.28] } : { wide: [0.3, 0], tall: [0, 0.34] }}
        />
        <nav className={styles.rail} aria-label={t.valley.chapters} data-on={active === "start" || active === "end" ? "no" : undefined}>
          <ol>
            {titles.map(([id, title]) => (
              <li key={id}>
                <a href={`#story-${id}`} aria-current={active === id ? "step" : undefined} title={title}>
                  <span className={styles.dot} aria-hidden="true" />
                  <span className={styles.railText}>{title}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>

      <div ref={stepsRef} className={styles.steps}>
        <div className={cx(styles.step, styles.opening)}>
          <div className={styles.openingText}>
            <h2 id="story" className={styles.bigTitle}>
              {t.valley.storyTitle}
            </h2>
            <p>{t.valley.storyText}</p>
            <a href="#after-story" className={styles.skip}>
              {t.valley.skip}
            </a>
          </div>
        </div>

        {chapters.map((chapter) => (
          <div key={chapter.id} id={`story-${chapter.id}`} className={styles.step} data-active={active === chapter.id ? "" : undefined}>
            <article className={styles.card}>
              {chapter.photo && (
                <div className={styles.photo}>
                  <Photo src={chapter.photo.src} alt={chapter.photo.alt} position={chapter.photo.position} sizes="(max-width: 860px) 96px, 400px" />
                </div>
              )}
              <div className={styles.body}>
                {/* It changes with every scroll; the text below says the same in words. */}
                <p className={styles.figure} aria-hidden="true">
                  <b data-figure>{readoutAt(chapter.id, BEST[chapter.id]).value}</b>
                  <span>{t.valley.readout[chapter.id]}</span>
                </p>
                <h3 className={styles.title}>{chapter.title}</h3>
                <p className={styles.text}>{chapter.text}</p>
                {chapter.place && (
                  <Link href={chapter.place.href} className={styles.link} prefetch={false}>
                    {fill(t.valley.see, { name: chapter.place.name })}
                  </Link>
                )}
              </div>
            </article>
          </div>
        ))}

        <div className={cx(styles.step, styles.closing)}>
          <div className={styles.openingText}>
            <h3 className={styles.bigTitle}>{t.valley.endTitle}</h3>
            <p>{t.valley.endText}</p>
            <div className={styles.actions}>
              <Link href={href(lang, "/valley")} className={styles.primary}>
                {t.valley.open}
              </Link>
              <Link href={href(lang, "/explore")} className={styles.secondary}>
                {t.home.openMap}
              </Link>
            </div>
          </div>
        </div>
      </div>
      <span id="after-story" className={styles.after} tabIndex={-1} />
    </section>
  );
}
