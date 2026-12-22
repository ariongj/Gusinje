/**
 * What the model of the valley can show, and the views the story and the
 * controls ask for. Kept apart from the renderer (scene.ts), which only loads
 * when the model comes near the screen.
 */
import { valleyModel as model } from "@/content/valley-model";
import { horizonAt, localTime, sunlight, sunPosition, type Sunlight } from "@/lib/sun";

export type View = {
  /** What the camera looks at: a point on the land, 0–1 from the west and north edges. */
  u: number;
  v: number;
  /** Kilometres above the ground's lowest point. */
  up: number;
  /** Kilometres away, compass direction looked in, degrees down from level. */
  distance: number;
  heading: number;
  pitch: number;
};

export type SceneState = {
  view: View;
  /** How far down their valleys the glaciers reach, metres from the head: Ropojana, Grbaja. */
  ice: [number, number];
  /** 0–1: contour lines, and the height (metres) of the bright one. */
  contours: number;
  level: number;
  /** 0–1: how full the seasonal lake is; how strongly the rivers glow. */
  lake: number;
  rivers: number;
  sun: { azimuth: number; altitude: number };
};

export type LabelPoint = { u: number; v: number; h: number };
export type Projected = { x: number; y: number; visible: boolean };

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const turn = (a: number, b: number, t: number) => a + (((b - a + 540) % 360) - 180) * t;

/** Between two states (0 = a, 1 = b). */
export function between(a: SceneState, b: SceneState, t: number): SceneState {
  const m = (x: number, y: number) => lerp(x, y, t);
  return {
    view: {
      u: m(a.view.u, b.view.u),
      v: m(a.view.v, b.view.v),
      up: m(a.view.up, b.view.up),
      // Zooming feels even when it is the ratio that changes evenly.
      distance: Math.exp(m(Math.log(a.view.distance), Math.log(b.view.distance))),
      heading: turn(a.view.heading, b.view.heading, t),
      pitch: m(a.view.pitch, b.view.pitch),
    },
    ice: [m(a.ice[0], b.ice[0]), m(a.ice[1], b.ice[1])],
    contours: m(a.contours, b.contours),
    level: m(a.level, b.level),
    lake: m(a.lake, b.lake),
    rivers: m(a.rivers, b.rivers),
    sun: { azimuth: turn(a.sun.azimuth, b.sun.azimuth, t), altitude: m(a.sun.altitude, b.sun.altitude) },
  };
}

// ------------------------------------------------------------------- places

const place = (slug: string): LabelPoint => {
  const { u, v, h } = model.places[slug];
  return { u, v, h };
};
/** The first point down a valley's floor at or below a height. */
const onFloor = (glacier: number, height: number): LabelPoint => {
  const line = model.glaciers[glacier].line;
  const [u, v, h] = line.find((p) => p[2] <= height) ?? line[line.length - 1];
  return { u, v, h };
};

/** The published point for Grbaja lies on its slope; the valley itself is where its floor passes the mountain hut's height. */
const GRBAJA = onFloor(2, 1160);

export const points = {
  gusinje: place("gusinje"),
  vusanje: place("vusanje"),
  grbaja: GRBAJA,
  "ali-pashas-springs": place("ali-pashas-springs"),
  "oko-skakavice": place("oko-skakavice"),
  grlja: place("grlja"),
  karanfili: place("karanfili"),
  "zla-kolata": place("zla-kolata"),
  lake: { u: model.lake.u, v: model.lake.v, h: model.lake.h },
  ropojana: onFloor(0, 1180),
  "990": onFloor(0, 990),
  "1350": onFloor(0, 1350),
  "1900": onFloor(0, 1900),
} satisfies Record<string, LabelPoint>;
export type PointId = keyof typeof points;

/** Places the sun is worked out for: the horizon around each is in the model. */
export const sunPlaces = ["gusinje", "vusanje", "grbaja"] as const;
export type SunPlace = (typeof sunPlaces)[number];

// ---------------------------------------------------------------------- sun

/** The year the sun's days are worked out in; from one year to the next they shift by a minute or two. */
export const SUN_YEAR = 2026;
const MIDDLE = { lat: 42.53, lng: 19.83 };

/** Where the sun stands over the valley, `minutes` after midnight. */
export function sunAt(month: number, day: number, minutes: number, year = SUN_YEAR): SceneState["sun"] {
  return sunPosition(localTime(year, month, day, minutes), MIDDLE.lat, MIDDLE.lng);
}

/** Whether direct sun reaches a place while the sun stands there. */
export function inSun(slug: SunPlace, sun: SceneState["sun"]): boolean {
  return sun.altitude > horizonAt(model.horizons[slug], sun.azimuth);
}

export function sunDay(slug: SunPlace, month: number, day: number, year = SUN_YEAR): Sunlight {
  return sunlight(model.places[slug], model.horizons[slug], { year, month, day });
}

/** 575 → "9:35". */
export function clock(minutes: number): string {
  return `${Math.floor(minutes / 60)}:${String(Math.round(minutes) % 60).padStart(2, "0")}`;
}

// -------------------------------------------------------------------- views

const AFTERNOON = { azimuth: 258, altitude: 36 };
const plain: SceneState = {
  view: { u: 0.52, v: 0.47, up: 0.35, distance: 23, heading: 186, pitch: 33 },
  ice: [0, 0],
  contours: 0,
  level: 920,
  lake: 0.6,
  rivers: 0,
  sun: AFTERNOON,
};
type Change = Partial<Omit<SceneState, "view">> & { view?: Partial<View> };
const state = (change: Change): SceneState => ({ ...plain, ...change, view: { ...plain.view, ...change.view } });

/** The model as each topic shows it to begin with. */
export const topicViews = {
  heights: state({ view: { u: 0.6, v: 0.47, distance: 20, heading: 160, pitch: 28 }, contours: 1 }),
  ice: state({ view: { u: 0.49, v: 0.52, distance: 18, heading: 192, pitch: 33 } }),
  water: state({ view: { u: 0.49, v: 0.5, up: 1, distance: 19.5, heading: 186, pitch: 39 }, rivers: 1, lake: 1 }),
  sun: state({ view: { u: 0.53, v: 0.42, distance: 17, heading: 16, pitch: 42 } }),
} satisfies Record<string, SceneState>;

export type StoryStep = "start" | "heights" | "ice" | "melt" | "springs" | "lake" | "sun" | "end";
export const storySteps: StoryStep[] = ["start", "heights", "ice", "melt", "springs", "lake", "sun", "end"];

/** How far the ice reaches as it draws back, `t` from 0 to 1 through the stages given. */
function meltAt(t: number, stages: [number, number][]): [number, number] {
  // Rest a moment at each stage, then move on to the next.
  const x = t * (stages.length - 1);
  const i = Math.min(stages.length - 2, Math.floor(x));
  const go = Math.min(1, Math.max(0, (x - i - 0.3) / 0.7));
  return [lerp(stages[i][0], stages[i + 1][0], go), lerp(stages[i][1], stages[i + 1][1], go)];
}

/** Morning to afternoon on the shortest day. */
export const WINTER_DAY = { month: 11, day: 21, from: 8 * 60, to: 16 * 60 };

/** One chapter of the story, from its beginning (t = 0) to its end (t = 1). */
export function storyAt(step: StoryStep, t: number, stages: [number, number][]): SceneState {
  switch (step) {
    case "start":
      return state({ view: { distance: lerp(30, 26, t), heading: lerp(206, 186, t), pitch: lerp(36, 32, t) } });
    case "heights":
      return state({ view: { u: 0.68, v: 0.46, up: 0.5, distance: lerp(14.5, 13, t), heading: lerp(158, 150, t), pitch: lerp(24, 21, t) }, contours: 1, level: lerp(920, 2534, t) });
    case "ice":
      return state({ view: { u: 0.49, v: 0.53, distance: lerp(16.5, 15.5, t), heading: lerp(186, 194, t), pitch: 33 }, ice: [lerp(1500, stages[0][0], t), lerp(600, stages[0][1], t)] });
    case "melt":
      return state({ view: { u: 0.48, v: 0.56, distance: lerp(15.5, 15, t), heading: lerp(194, 176, t), pitch: lerp(33, 30, t) }, ice: meltAt(t, stages) });
    case "springs":
      return state({ view: { u: 0.53, v: 0.4, distance: lerp(9.5, 8.5, t), heading: lerp(186, 194, t), pitch: 36 }, rivers: 1 });
    case "lake":
      return state({ view: { u: 0.392, v: 0.664, up: 0.55, distance: 5.4, heading: lerp(34, 44, t), pitch: 50 }, rivers: 0.7, lake: lerp(1, 0, Math.min(1, Math.max(0, (t - 0.15) / 0.7))) });
    case "sun":
      return state({ view: { u: 0.53, v: 0.4, distance: 14.5, heading: lerp(22, 12, t), pitch: 40 }, sun: sunAt(WINTER_DAY.month, WINTER_DAY.day, lerp(WINTER_DAY.from, WINTER_DAY.to, t)) });
    case "end":
      return state({ view: { distance: lerp(24, 27, t), heading: lerp(190, 176, t), pitch: 33 } });
  }
}

const ease = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** How far a chapter has played when `x` (0–1) of it has gone by: it rests at both ends. */
export const played = (x: number) => clamp01((x - 0.2) / 0.6);

/** The model at a point in the story: 2.5 is halfway through the third step. */
export function storyState(at: number, stages: [number, number][]): SceneState {
  const last = storySteps.length - 1;
  const i = Math.min(last, Math.max(0, Math.floor(at)));
  const x = at - i;
  if (x > 0.84 && i < last) return between(storyAt(storySteps[i], 1, stages), storyAt(storySteps[i + 1], 0, stages), ease((x - 0.84) / 0.32));
  if (x < 0.16 && i > 0) return between(storyAt(storySteps[i - 1], 1, stages), storyAt(storySteps[i], 0, stages), ease(0.5 + x / 0.32));
  return storyAt(storySteps[i], played(x), stages);
}
