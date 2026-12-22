"use client";

import { type PointerEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { valleyModel } from "@/content/valley-model";
import { useI18n } from "@/i18n/client";
import { fill, localizeNumbers } from "@/i18n/localize";

import { clock, inSun, type PointId, points, type SceneState, sunAt, sunDay, sunPlaces, topicViews, type View } from "./state";
import { type StageHandle, type StageLabel, ValleyStage } from "./ValleyStage";
import styles from "./ValleyLab.module.css";

type Topic = "heights" | "ice" | "water" | "sun";
const TOPICS: Topic[] = ["heights", "ice", "water", "sun"];
const STILLS = { heights: "heights", ice: "ice", water: "springs", sun: "sun" } as const;

type Props = {
  titles: Record<Topic, string>;
  names: Record<string, string>;
  stages: { reach: [number, number]; name: string; text: string }[];
  seasons: { lake: number; name: string; text: string }[];
  days: { id: string; date: [number, number]; name: string }[];
};

const LOWEST = 900;
const HIGHEST = 2600;

/**
 * The model to play with: a height line to raise, ice to bring back, a year of
 * water, and the sun on any day. Every control is an ordinary button or
 * slider, and what it shows is also said in words beside it.
 */
export function ValleyLab({ titles, names, stages, seasons, days }: Props) {
  const { lang, t } = useI18n();
  const stageRef = useRef<StageHandle>(null);
  const [topic, setTopic] = useState<Topic>("heights");
  const [view, setView] = useState<View>(topicViews.heights.view);
  const [live, setLive] = useState<boolean | null>(null);
  const [level, setLevel] = useState(1400);
  const [stage, setStage] = useState(0);
  const [season, setSeason] = useState(0);
  const [dayId, setDayId] = useState(days[0].id);
  const [today, setToday] = useState<[number, number] | null>(null);
  const [minutes, setMinutes] = useState(11 * 60);
  const [playing, setPlaying] = useState(false);

  const number = useCallback((n: number) => localizeNumbers(n.toLocaleString("en"), lang), [lang]);
  const date = (dayId === "today" ? today : days.find((d) => d.id === dayId)?.date) ?? days[0].date;
  const [month, day] = date;
  const sun = useMemo(() => sunAt(month, day, minutes), [month, day, minutes]);
  const light = useMemo(() => sunPlaces.map((slug) => ({ slug, ...sunDay(slug, month, day) })), [month, day]);

  const state = useMemo((): SceneState => {
    const base = { ...topicViews[topic], view };
    if (topic === "heights") return { ...base, level };
    if (topic === "ice") return { ...base, ice: stages[stage].reach };
    if (topic === "water") return { ...base, lake: seasons[season].lake };
    return { ...base, sun };
  }, [topic, view, level, stage, season, sun, stages, seasons]);

  useEffect(() => stageRef.current?.set(state), [state]);

  const choose = useCallback((next: Topic) => {
    setTopic(next);
    setView(topicViews[next].view);
    setPlaying(false);
  }, []);

  // The page's own links (#ice, "Show it on the model") choose what to look at; today's date is only known here.
  useEffect(() => {
    const read = () => {
      const wanted = TOPICS.find((x) => `#${x}` === window.location.hash);
      if (wanted) choose(wanted);
    };
    const now = new Date();
    const frame = requestAnimationFrame(() => {
      setToday([now.getMonth(), now.getDate()]);
      read();
    });
    window.addEventListener("hashchange", read);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", read);
    };
  }, [choose]);

  // Play: the ice melts, the year goes by, the sun crosses the sky.
  useEffect(() => {
    if (!playing) return;
    const every = { heights: 60, ice: 2600, water: 2600, sun: 90 }[topic];
    const timer = window.setInterval(() => {
      if (topic === "heights") setLevel((x) => Math.min(HIGHEST, x + 10));
      if (topic === "ice") setStage((x) => Math.min(stages.length - 1, x + 1));
      if (topic === "water") setSeason((x) => Math.min(seasons.length - 1, x + 1));
      if (topic === "sun") setMinutes((x) => Math.min(21 * 60, x + 5));
    }, every);
    return () => window.clearInterval(timer);
  }, [playing, topic, stages.length, seasons.length]);

  const atEnd = { heights: level >= HIGHEST, ice: stage === stages.length - 1, water: season === seasons.length - 1, sun: minutes >= 21 * 60 }[topic];
  const running = playing && !atEnd;
  const togglePlay = () => {
    if (running) return setPlaying(false);
    if (atEnd) {
      // From the beginning again.
      if (topic === "heights") setLevel(LOWEST);
      if (topic === "ice") setStage(0);
      if (topic === "water") setSeason(0);
      if (topic === "sun") setMinutes(4 * 60);
    }
    setPlaying(true);
  };

  // ------------------------------------------------------------- the camera
  const move = (heading: number, distance = 1, pitch = 0) =>
    setView((v) => ({ ...v, heading: (v.heading + heading + 360) % 360, distance: Math.min(34, Math.max(7, v.distance * distance)), pitch: Math.min(72, Math.max(14, v.pitch + pitch)) }));
  const dragRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    dragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const from = dragRef.current;
    if (!from || from.id !== e.pointerId) return;
    const dx = e.clientX - from.x;
    // Up and down belongs to the page on a touch screen; a mouse tilts the view as well.
    const dy = e.pointerType === "mouse" ? e.clientY - from.y : 0;
    dragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    if (dx || dy) move(-dx * 0.32, 1, dy * 0.16);
  };
  const onPointerEnd = () => {
    dragRef.current = null;
  };

  const labels = useMemo((): StageLabel[] => {
    const at = (id: PointId, note?: string, kind?: StageLabel["kind"]): StageLabel => ({ id, ...points[id], text: names[id], note, kind });
    if (topic === "heights") return [at("zla-kolata", `${number(2534)} m`), at("karanfili", `${number(2490)} m`), at("gusinje", "920 m"), at("vusanje"), at("grbaja")];
    if (topic === "ice") return [at("vusanje"), at("gusinje"), { ...at("ropojana", undefined, "ice"), h: points.ropojana.h + (stage < 2 ? 330 : 0) }, { ...at("grbaja", undefined, "ice"), h: points.grbaja.h + (stage < 1 ? 170 : 0) }];
    if (topic === "water") return [{ ...at("lake", seasons[season].lake > 0.1 ? undefined : t.valley.dry, "water"), h: points.lake.h + 60 }, at("oko-skakavice", undefined, "water"), at("grlja", undefined, "water"), at("ali-pashas-springs", undefined, "water"), at("gusinje")];
    return sunPlaces.map((slug) => (inSun(slug, sun) ? at(slug, t.valley.inSun, "sun") : at(slug, t.valley.inShade, "shade")));
  }, [topic, names, number, stage, season, seasons, sun, t]);

  // The list has a value every 50 m; in between it falls evenly.
  const place = Math.max(0, (level - valleyModel.low) / 50 - 1);
  const before = valleyModel.above[Math.floor(place)] ?? 0;
  const share = before + ((valleyModel.above[Math.floor(place) + 1] ?? 0) - before) * (place % 1);
  const hm = (total: number) => (total ? fill(t.valley.hoursValue, { h: Math.floor(total / 60), m: total % 60 }).replace(/ 0 min$/, "") : t.valley.noSun);

  const choice = <T extends string | number>(name: string, legend: string, options: { value: T; label: string }[], value: T, onPick: (v: T) => void): ReactNode => (
    <fieldset className={styles.choice}>
      <legend>{legend}</legend>
      <div>
        {options.map((o) => (
          <label key={o.value} className={styles.option}>
            <input
              type="radio"
              name={name}
              checked={o.value === value}
              onChange={() => {
                setPlaying(false);
                onPick(o.value);
              }}
            />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );

  const playButton = (
    <button type="button" className={styles.play} onClick={togglePlay}>
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        {running ? <path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor" /> : <path d="M4 2.5v11l9-5.5z" fill="currentColor" />}
      </svg>
      {running ? t.valley.pause : t.valley.play}
    </button>
  );

  return (
    <section className={styles.lab} id="model" aria-label={t.valley.title} data-topic={topic}>
      <div className={styles.screen}>
        <ValleyStage ref={stageRef} className={styles.stage} start={state} labels={labels} alt={t.valley.alt} still={STILLS[topic]} shift={{ wide: [0.26, -0.1], tall: [0, 0] }} onLive={setLive}>
          {live && <div className={styles.grab} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd} aria-hidden="true" />}
        </ValleyStage>
        {live && (
          <div className={styles.camera}>
            <button type="button" onClick={() => move(-30)} aria-label={t.valley.turnLeft} title={t.valley.turnLeft}>
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M5.2 7.2A6 6 0 1 1 4 10.8M5 3v4.4h4.4" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button type="button" onClick={() => move(30)} aria-label={t.valley.turnRight} title={t.valley.turnRight}>
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M14.8 7.2A6 6 0 1 0 16 10.8M15 3v4.4h-4.4" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button type="button" onClick={() => move(0, 0.78)} aria-label={t.valley.closer} title={t.valley.closer}>
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
            <button type="button" onClick={() => move(0, 1.28)} aria-label={t.valley.further} title={t.valley.further}>
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M4 10h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
            <button type="button" onClick={() => setView(topicViews[topic].view)} aria-label={t.valley.reset} title={t.valley.reset}>
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M3.5 9.5 10 4l6.5 5.5M5.5 8.5V16h9V8.5" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        )}
        {live && <p className={styles.hint}>{t.valley.dragHint}</p>}
      </div>

      <div className={styles.panel}>
        {live === false && <p className={styles.stillNote}>{t.valley.stillNote}</p>}
        <div className={styles.tabs} role="group" aria-label={t.valley.tabs}>
          {TOPICS.map((x) => (
            <button key={x} type="button" aria-pressed={x === topic} onClick={() => choose(x)}>
              {titles[x]}
            </button>
          ))}
        </div>

        {topic === "heights" && (
          <div className={styles.controls}>
            <div className={styles.figureRow}>
              <p className={styles.figure}>{`${number(level)} m`}</p>
              {playButton}
            </div>
            <label className={styles.slider}>
              <span>{t.valley.line}</span>
              <input
                type="range"
                min={LOWEST}
                max={HIGHEST}
                step={10}
                value={level}
                aria-valuetext={`${number(level)} m`}
                onChange={(e) => {
                  setPlaying(false);
                  setLevel(Number(e.target.value));
                }}
              />
            </label>
            <p className={styles.say}>{fill(t.valley.aboveLine, { n: localizeNumbers(share < 1 && share > 0 ? "<1" : String(Math.round(share)), lang) })}</p>
            <div className={styles.row}>
              <span className={styles.jump}>{t.valley.jumpTo}</span>
              {(
                [
                  ["gusinje", 920],
                  ["grbaja", 1160],
                  ["zla-kolata", 2534],
                ] as const
              ).map(([slug, h]) => (
                <button
                  key={slug}
                  type="button"
                  className={styles.chip}
                  onClick={() => {
                    setPlaying(false);
                    setLevel(h);
                  }}
                >
                  {names[slug]}
                </button>
              ))}
            </div>
          </div>
        )}

        {topic === "ice" && (
          <div className={styles.controls}>
            {choice(
              "ice-stage",
              t.valley.stage,
              stages.map((s, i) => ({ value: i, label: s.name })),
              stage,
              setStage,
            )}
            <p className={styles.say} aria-live="polite">
              {stages[stage].text}
            </p>
            <div className={styles.row}>{playButton}</div>
          </div>
        )}

        {topic === "water" && (
          <div className={styles.controls}>
            {choice(
              "season",
              t.valley.season,
              seasons.map((s, i) => ({ value: i, label: s.name })),
              season,
              setSeason,
            )}
            <p className={styles.say} aria-live="polite">
              {seasons[season].text}
            </p>
            <div className={styles.row}>{playButton}</div>
          </div>
        )}

        {topic === "sun" && (
          <div className={styles.controls}>
            <div className={styles.figureRow}>
              <p className={styles.figure}>{clock(minutes)}</p>
              {playButton}
            </div>
            <label className={styles.slider}>
              <span>{t.valley.time}</span>
              <input
                type="range"
                min={4 * 60}
                max={21 * 60}
                step={5}
                value={minutes}
                aria-valuetext={clock(minutes)}
                onChange={(e) => {
                  setPlaying(false);
                  setMinutes(Number(e.target.value));
                }}
              />
            </label>
            {choice("sun-day", t.valley.day, [...(today ? [{ value: "today", label: t.valley.today }] : []), ...days.map((d) => ({ value: d.id, label: d.name }))], dayId, setDayId)}
            <table className={styles.table}>
              <caption>{t.valley.sunTable}</caption>
              <thead>
                <tr>
                  <td />
                  <th scope="col">{t.valley.firstSun}</th>
                  <th scope="col">{t.valley.lastSun}</th>
                  <th scope="col">{t.valley.hours}</th>
                </tr>
              </thead>
              <tbody>
                {light.map((row) => (
                  <tr key={row.slug} data-lit={inSun(row.slug, sun) ? "" : undefined}>
                    <th scope="row">{names[row.slug]}</th>
                    <td>{row.first === null ? "–" : clock(row.first)}</td>
                    <td>{row.last === null ? "–" : clock(row.last)}</td>
                    <td>{hm(row.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
