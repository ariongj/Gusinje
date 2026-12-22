"use client";

import { type CSSProperties, type ReactNode, type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";

import { brand } from "@/config/brand";
import { cx } from "@/lib/cx";
import { lightweight } from "@/lib/lightweight";

import type { ValleyScene } from "./scene";
import { type LabelPoint, type SceneState } from "./state";
import styles from "./ValleyStage.module.css";

export type StageLabel = LabelPoint & { id: string; text: string; note?: string; kind?: "ice" | "water" | "sun" | "shade" };

export type StageHandle = {
  /** Where the model should go; `jump` shows it at once. */
  set: (state: SceneState, jump?: boolean) => void;
};

type Props = {
  ref?: Ref<StageHandle>;
  start: SceneState;
  labels: StageLabel[];
  /** Says what the picture shows, for people who can't see it. */
  alt: string;
  /** Name of the picture in public/valley/stills shown before the model is drawn, and instead of it where it can't be. */
  still: string;
  /** Moves the subject out from under text: shares of the picture's half size, [right, up]; one pair for wide screens, one for tall. */
  shift?: { wide: [number, number]; tall: [number, number] };
  className?: string;
  onLive?: (live: boolean) => void;
  children?: ReactNode;
};

const STILLS = `${brand.basePath}/valley/stills`;
const NONE = { wide: [0, 0], tall: [0, 0] } as { wide: [number, number]; tall: [number, number] };

/**
 * The model of the valley on a page: a still picture first, then the real
 * thing once it is near the screen. Where it can't be drawn (no WebGL 2, data
 * saver, a lost connection) the pictures stay and change with the text.
 */
export function ValleyStage({ ref, start, labels, alt, still, shift = NONE, className, onLive, children }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<ValleyScene | null>(null);
  const goalRef = useRef(start);
  const pointsRef = useRef(labels);
  const fitRef = useRef<() => void>(() => {});
  const shiftRef = useRef(shift);
  const [wideX, wideY] = shift.wide;
  const [tallX, tallY] = shift.tall;
  const onLiveRef = useRef(onLive);
  const [status, setStatus] = useState<"waiting" | "live" | "still">("waiting");
  // The first picture stays under the model; only where the pictures have to do its work are the others fetched.
  const [first] = useState(still);
  const picture = status === "still" ? still : first;

  useEffect(() => {
    pointsRef.current = labels;
    onLiveRef.current = onLive;
    // New labels have no place yet: draw again where the model already stands.
    sceneRef.current?.refresh();
  }, [labels, onLive]);

  useEffect(() => {
    shiftRef.current = { wide: [wideX, wideY], tall: [tallX, tallY] };
    fitRef.current();
  }, [wideX, wideY, tallX, tallY]);

  useImperativeHandle(
    ref,
    () => ({
      set(state, jump) {
        goalRef.current = state;
        sceneRef.current?.set(state, jump);
      },
    }),
    [],
  );

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;
    let gone = false;
    let near = false;
    let started = false;

    const giveUp = () => {
      sceneRef.current = null;
      if (gone) return;
      setStatus("still");
      onLiveRef.current?.(false);
    };

    const placeLabels = (project: (p: LabelPoint) => { x: number; y: number; visible: boolean }) => {
      const host = labelsRef.current;
      if (!host) return;
      const taken: [number, number, number][] = [];
      // Measure everything first, then move everything: mixing the two makes the browser lay out the page again for each name.
      const room = host.clientWidth;
      const names = pointsRef.current.map((_, i) => host.children[i] as HTMLElement | undefined);
      const halves = names.map((el) => (el ? el.offsetWidth / 2 : 0));
      pointsRef.current.forEach((label, i) => {
        const el = names[i];
        if (!el) return;
        const { x, y, visible } = project(label);
        // Two names never sit on top of each other: the first in the list wins.
        const w = halves[i];
        const free = visible && x - w > 4 && x + w < room - 4 && taken.every(([tx, ty, tw]) => Math.abs(tx - x) > tw + w + 6 || Math.abs(ty - y) > 34);
        if (free) taken.push([x, y, w]);
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
        const on = free ? "" : "no";
        if (el.dataset.on !== on) el.dataset.on = on;
      });
    };

    const fit = () => {
      const scene = sceneRef.current;
      if (!scene) return;
      const { clientWidth: w, clientHeight: h } = box;
      scene.offset(...(w < 860 || w < h ? shiftRef.current.tall : shiftRef.current.wide));
      scene.resize();
    };

    fitRef.current = fit;

    const begin = async () => {
      if (started) return;
      started = true;
      if (lightweight() || typeof WebGL2RenderingContext === "undefined") return giveUp();
      try {
        const { ValleyScene: Scene } = await import("./scene");
        if (gone) return;
        sceneRef.current = new Scene(canvas, goalRef.current, {
          base: `${brand.basePath}/valley`,
          small: window.matchMedia("(max-width: 860px)").matches,
          still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          onReady: () => {
            if (gone) return;
            setStatus("live");
            onLiveRef.current?.(true);
          },
          onFailed: giveUp,
          onDraw: placeLabels,
        });
        sceneRef.current.show(near);
        fit();
      } catch {
        giveUp();
      }
    };

    const seen = new IntersectionObserver(
      (entries) => {
        near = entries[entries.length - 1].isIntersecting;
        if (near) void begin();
        sceneRef.current?.show(near);
      },
      // Close enough that the first scroll starts it, far enough that opening the home page does not.
      { rootMargin: "200px 0px" },
    );
    seen.observe(box);
    const sized = new ResizeObserver(fit);
    sized.observe(box);
    return () => {
      gone = true;
      seen.disconnect();
      sized.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  return (
    <div ref={boxRef} className={cx(styles.stage, className)} data-status={status}>
      <picture key={picture}>
        <source media="(max-width: 860px)" srcSet={`${STILLS}/${picture}-tall.webp`} />
        <img className={styles.still} src={`${STILLS}/${picture}.webp`} alt={status === "live" ? "" : alt} loading="lazy" decoding="async" />
      </picture>
      <canvas ref={canvasRef} className={styles.canvas} {...(status === "live" ? { role: "img", "aria-label": alt } : { "aria-hidden": true })} />
      <div ref={labelsRef} className={styles.labels} aria-hidden="true">
        {labels.map((label) => (
          <span key={label.id} className={styles.label} data-kind={label.kind} data-on="no" style={{ transform: "translate(-999px, 0)" } as CSSProperties}>
            <b>{label.text}</b>
            {label.note && <span>{label.note}</span>}
          </span>
        ))}
      </div>
      {children}
    </div>
  );
}
