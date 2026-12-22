/**
 * The model of the valley, drawn with WebGL 2 and nothing else: one block of
 * land from elevation data, coloured from OpenStreetMap, with ice, water and
 * sunlight laid over it. It draws only while something changes, lowers its own
 * resolution on slow devices, and never touches the page around it.
 *
 * World units are kilometres: x runs east, y up, z south, from the middle.
 */
import { valleyModel as model } from "@/content/valley-model";

import { between, type LabelPoint, lerp, type Projected, type SceneState, turn } from "./state";

const N = model.grid;
/** Heights are drawn a little steeper than they are, as on the site's 3D map. */
const STEEPER = 1.35;
const W = model.width / 1000;
const D = model.depth / 1000;
const FOV = 34;
const DEG = Math.PI / 180;
const FLOOR = -0.75;

const HEAD = `#version 300 es
precision highp float;
uniform mat4 u_matrix;
uniform vec3 u_eye;
uniform vec3 u_sun;
uniform vec3 u_sunColour;
uniform vec3 u_sky;
uniform vec3 u_back;
uniform float u_far;
uniform float u_tall; // height of the picture, pixels
`;

/** Air: far ground fades towards the background; ends in display colours. */
const FINISH = `
vec3 behind() { return mix(u_back * 0.62, u_back * 1.25, smoothstep(0.0, 1.0, gl_FragCoord.y / u_tall)); }
vec3 finish(vec3 c, vec3 world) {
  float d = distance(world, u_eye);
  float haze = 1.0 - exp(-pow(max(d - u_far * 0.55, 0.0) / (u_far * 1.55), 1.35));
  c = mix(c, behind() * 1.1 + u_sky * 0.05, haze * 0.72);
  c = c / (1.0 + max(max(c.r, max(c.g, c.b)) - 0.92, 0.0));
  return pow(c, vec3(1.0 / 2.2));
}`;

const NOISE = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`;

const LAND_VS = `${HEAD}
layout(location = 0) in float a_height;
uniform vec4 u_size; // width, depth, steeper, vertices a side
out vec2 v_uv;
out vec3 v_world;
out float v_height;
void main() {
  int side = int(u_size.w);
  v_uv = vec2(gl_VertexID % side, gl_VertexID / side) / (u_size.w - 1.0);
  v_height = a_height;
  v_world = vec3((v_uv.x - 0.5) * u_size.x, a_height / 1000.0 * u_size.z, (v_uv.y - 0.5) * u_size.y);
  gl_Position = u_matrix * vec4(v_world, 1.0);
}`;

const LAND_FS = `${HEAD}
in vec2 v_uv;
in vec3 v_world;
in float v_height;
uniform sampler2D u_colours;
uniform sampler2D u_shape;
uniform sampler2D u_light; // where the sun reaches
uniform sampler2D u_basin; // the seasonal lake's bed: how far inside the shore
uniform float u_contours;
uniform float u_level;
uniform float u_lake;
uniform float u_time;
uniform float u_rivers;
out vec4 o;
${FINISH}${NOISE}
void main() {
  float half_ = 0.5 / float(textureSize(u_shape, 0).y);
  float x = clamp(v_uv.x, half_, 1.0 - half_) * 0.5;
  vec2 n = vec2(texture(u_shape, vec2(x, v_uv.y)).r, texture(u_shape, vec2(x + 0.5, v_uv.y)).r) * 2.008 - 1.004;
  vec3 normal = normalize(vec3(n.x * 1.25, sqrt(max(1.0 - dot(n, n), 0.02)), n.y * 1.25));
  vec3 paint = texture(u_colours, v_uv).rgb;
  float water = smoothstep(0.16, 0.34, paint.b - paint.r);
  // Close up, some grain finer than the picture of the land can hold.
  float close = 1.0 - smoothstep(5.0, 15.0, distance(v_world, u_eye));
  if (close > 0.0) {
    // Each layer turned by its own angle, or their grids would show.
    vec2 p = mat2(0.82, 0.57, -0.57, 0.82) * v_uv * 1300.0;
    vec2 q = mat2(0.36, -0.93, 0.93, 0.36) * v_uv * 3100.0;
    float grain = (noise(p + noise(q * 0.4) * 1.4) * 0.6 + noise(q) * 0.4 - 0.5) * (1.0 - water);
    paint *= 1.0 + grain * close * 0.34;
  }
  vec3 base = pow(paint, vec3(2.2));
  float lit = texture(u_light, v_uv).r;
  float basin = texture(u_basin, v_uv).r;

  // The seasonal lake: full, it reaches its shore; drying, it draws back to the deepest part.
  float shore = 1.02 - u_lake * 0.82;
  float lake = u_lake > 0.01 ? smoothstep(shore, shore + 0.12, basin) : 0.0;
  vec3 dryBed = vec3(0.36, 0.42, 0.17);
  base = mix(base, dryBed, smoothstep(0.25, 0.6, basin) * (1.0 - lake) * 0.55);
  base = mix(base, vec3(0.03, 0.24, 0.27), lake);
  water = max(water, lake);
  normal = normalize(mix(normal, vec3(0.0, 1.0, 0.0), water));
  base = mix(base, vec3(0.05, 0.36, 0.42), water * u_rivers * 0.6);

  float direct = max(dot(normal, u_sun), 0.0) * lit;
  float open = 0.62 + 0.38 * normal.y;
  vec3 c = base * (u_sunColour * direct + u_sky * open);
  // Light thrown back by the sunlit slopes opposite.
  c += base * u_sunColour * 0.07 * (1.0 - normal.y);
  vec3 toEye = normalize(u_eye - v_world);
  float glint = pow(max(dot(reflect(-u_sun, vec3(0.0, 1.0, 0.0)), toEye), 0.0), 60.0) * lit;
  c += water * (u_sunColour * glint * 0.8 + u_sky * 0.22 * pow(1.0 - max(toEye.y, 0.0), 3.0));

  if (u_contours > 0.0) {
    float w = fwidth(v_height);
    float thin = 1.0 - smoothstep(0.0, 1.4, abs(fract(v_height / 100.0 - 0.5) - 0.5) * 100.0 / max(w, 0.01));
    float bold = 1.0 - smoothstep(0.0, 2.6, abs(v_height - u_level) / max(w, 0.01));
    float under = smoothstep(260.0, 0.0, u_level - v_height) * step(v_height, u_level);
    c = mix(c, vec3(0.92, 0.7, 0.36), thin * 0.2 * u_contours);
    c += vec3(0.85, 0.5, 0.16) * under * 0.1 * u_contours;
    c = mix(c, vec3(1.0, 0.72, 0.3), bold * u_contours);
  }
  o = vec4(finish(c, v_world), 1.0);
}`;

const WALL_VS = `${HEAD}
layout(location = 0) in vec4 a_point; // x, y, z, height of the ground above (km)
out vec3 v_world;
out float v_top;
void main() {
  v_world = a_point.xyz;
  v_top = a_point.w;
  gl_Position = u_matrix * vec4(v_world, 1.0);
}`;
const WALL_FS = `${HEAD}
in vec3 v_world;
in float v_top;
out vec4 o;
${FINISH}
void main() {
  // The cut sides: beds of limestone, fading into the dark.
  float depth = v_top - v_world.y;
  float along = v_world.x + v_world.z;
  float bed = sin((v_world.y + 0.06 * sin(along * 0.55) + along * 0.02) * 58.0) * 0.5 + 0.5;
  vec3 c = mix(vec3(0.2, 0.18, 0.145), vec3(0.32, 0.29, 0.235), bed);
  c *= u_sky * 0.9 + u_sunColour * 0.22;
  c = mix(vec3(0.5, 0.36, 0.17) * (0.3 + u_sky), c, smoothstep(0.0, 0.035, depth));
  float gone = smoothstep(0.25, 1.0, clamp((v_top - v_world.y) / (v_top + 0.72), 0.0, 1.0));
  o = vec4(pow(mix(pow(finish(c, v_world), vec3(2.2)), behind(), gone), vec3(1.0 / 2.2)), 1.0);
}`;

const ICE_VS = `${HEAD}
layout(location = 0) in float a_height;
layout(location = 1) in vec3 a_ice; // metres from the head, floor of the valley, 1 = Grbaja
uniform vec4 u_size;
uniform vec2 u_reach;
out vec3 v_world;
out vec2 v_uv;
out float v_over;
out float v_along;
void main() {
  int side = int(u_size.w);
  v_uv = vec2(gl_VertexID % side, gl_VertexID / side) / (u_size.w - 1.0);
  float reach = mix(u_reach.x, u_reach.y, a_ice.z);
  float left = reach - a_ice.x;
  // Ice on a flat bed thickens with the square root of the distance from its
  // front (about 3.4 √m at the usual strength of ice); near the head it thins out again.
  float grown = left > 0.0 ? 3.4 * sqrt(left) : left * 0.35;
  float thick = min(grown, 45.0 + a_ice.x * 0.105);
  float top = a_ice.y > 0.0 ? a_ice.y + thick : -900.0;
  v_over = top - a_height;
  v_along = a_ice.x;
  v_world = vec3((v_uv.x - 0.5) * u_size.x, max(top, a_height - 60.0) / 1000.0 * u_size.z, (v_uv.y - 0.5) * u_size.y);
  gl_Position = u_matrix * vec4(v_world, 1.0);
}`;
const ICE_FS = `${HEAD}
in vec3 v_world;
in vec2 v_uv;
in float v_over;
in float v_along;
uniform sampler2D u_light;
out vec4 o;
${FINISH}${NOISE}
void main() {
  if (v_over < 0.0) discard;
  vec3 flat_ = normalize(cross(dFdx(v_world), dFdy(v_world)));
  if (flat_.y < 0.0) flat_ = -flat_;
  vec3 normal = normalize(mix(vec3(0.0, 1.0, 0.0), flat_, 0.7));
  // Crevasses run across the flow, bent by it.
  float bend = noise(v_uv * 60.0) * 140.0;
  float crack = smoothstep(0.80, 0.98, sin((v_along + bend) * 0.036) * 0.5 + 0.5) * noise(v_uv * 190.0);
  float dirt = noise(v_uv * vec2(420.0, 420.0));
  vec3 base = mix(vec3(0.72, 0.86, 0.93), vec3(0.93, 0.97, 0.99), noise(v_uv * 130.0));
  base = mix(base, vec3(0.2, 0.5, 0.64), crack * 0.62);
  // Rock carried at the edges.
  base = mix(vec3(0.33, 0.31, 0.27), base, smoothstep(0.0, 34.0 + dirt * 30.0, v_over));
  float sun = texture(u_light, v_uv).r;
  vec3 c = base * (u_sunColour * max(dot(normal, u_sun), 0.0) * mix(0.35, 1.0, sun) * 0.8 + u_sky * 1.05);
  o = vec4(finish(c, v_world), smoothstep(0.0, 9.0, v_over));
}`;

const RIVER_VS = `${HEAD}
layout(location = 0) in vec4 a_point; // x, y, z, metres along
layout(location = 1) in vec3 a_side; // direction across, which side
uniform float u_wide;
out float v_along;
out float v_side;
out vec3 v_world;
void main() {
  v_along = a_point.w;
  v_side = a_side.z;
  float near = distance(a_point.xyz, u_eye);
  v_world = a_point.xyz + vec3(a_side.x, 0.0, a_side.y) * a_side.z * u_wide * near;
  vec4 p = u_matrix * vec4(v_world, 1.0);
  p.z -= 0.0016 * p.w; // over the ground it runs on
  gl_Position = p;
}`;
const RIVER_FS = `${HEAD}
in float v_along;
in float v_side;
in vec3 v_world;
uniform float u_rivers;
uniform float u_time;
out vec4 o;
void main() {
  float edge = 1.0 - smoothstep(0.35, 1.0, abs(v_side));
  float wave = pow(sin((v_along / 1100.0 - u_time * 0.28) * 6.2832) * 0.5 + 0.5, 5.0);
  vec3 c = mix(vec3(0.27, 0.76, 0.86), vec3(0.86, 0.98, 1.0), wave);
  o = vec4(c, edge * u_rivers * (0.62 + 0.38 * wave));
}`;

const SKY_VS = `#version 300 es
out vec2 v_at;
void main() {
  v_at = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0 - 1.0;
  gl_Position = vec4(v_at, 0.9999, 1.0);
}`;
const SKY_FS = `#version 300 es
precision highp float;
in vec2 v_at;
uniform vec3 u_back;
uniform float u_glow;
uniform vec2 u_glowAt;
uniform float u_night;
uniform float u_aspect;
out vec4 o;
void main() {
  vec3 c = mix(u_back * 0.62, u_back * 1.25, smoothstep(-1.0, 1.0, v_at.y));
  // Dawn and dusk: a band of rose along the skyline, orange where the sun is.
  vec2 d = (v_at - u_glowAt) * vec2(u_aspect * 0.55, 1.5);
  float near = exp(-dot(d, d) * 1.5);
  float wide = exp(-d.x * d.x * 0.35 - d.y * d.y * 1.2);
  c = mix(c, vec3(0.34, 0.13, 0.13), wide * u_glow * 0.62);
  c = mix(c, vec3(1.0, 0.5, 0.16), near * u_glow * 0.85);
  if (u_night > 0.0) {
    vec2 g = floor(v_at * vec2(u_aspect, 1.0) * 95.0);
    float s = fract(sin(dot(g, vec2(12.9898, 78.233))) * 43758.5453);
    c += vec3(0.8, 0.88, 1.0) * step(0.9965, s) * u_night * fract(s * 913.0) * smoothstep(-0.1, 0.6, v_at.y);
  }
  o = vec4(pow(max(c, 0.0), vec3(1.0 / 2.2)), 1.0);
}`;

type Land = { height: Float32Array; reach: Float32Array; floor: Float32Array; grbaja: Uint8Array; lake: Uint8Array };

/** Lets the page draw and answer whenever this work has kept it busy for a few milliseconds. */
type Pause = () => Promise<void>;
function pauses(gone: () => boolean): Pause {
  const page = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  let since = performance.now();
  return async () => {
    if (performance.now() - since < 5) return;
    await (page?.yield ? page.yield() : new Promise((go) => setTimeout(go, 0)));
    if (gone()) throw new DOMException("aborted", "AbortError");
    since = performance.now();
  };
}

async function loadLand(url: string, signal: AbortSignal, pause: Pause): Promise<Land> {
  const res = await fetch(url, { signal });
  if (!res.ok || !res.body) throw new Error(`land: ${res.status}`);
  const bytes = new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  const layers: Uint8Array[] = [];
  for (let l = 0; l < 5; l++) {
    const out = bytes.slice(l * N * N, (l + 1) * N * N);
    for (let i = 0; i < out.length; i++) if (i % N) out[i] += out[i - 1];
    layers.push(out);
    await pause();
  }
  const [hi, lo, along, bed, wet] = layers;
  const height = new Float32Array(N * N);
  const reach = new Float32Array(N * N);
  const floor = new Float32Array(N * N);
  const grbaja = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) {
    for (let i = y * N; i < (y + 1) * N; i++) {
      height[i] = (hi[i] * 256 + lo[i]) / 2;
      reach[i] = along[i] * model.reachStep;
      floor[i] = bed[i] ? (bed[i] - 1) * model.bedStep : -1;
      grbaja[i] = wet[i] & 1;
      wet[i] = Math.round(((wet[i] >> 1) / 126) * 255);
    }
    if (y % 32 === 31) await pause();
  }
  // Stored in steps; eased here so the ice has no terraces. Only where there was ice.
  const icy: number[] = [];
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) if (floor[y * N + x] >= 0) icy.push(y * N + x);
  const around = [0, -1, 1, -N, N];
  const ease = async (a: Float32Array, inside: Float32Array) => {
    for (let pass = 0; pass < 3; pass++) {
      const from = a.slice();
      const ice = inside === a ? from : inside;
      for (const i of icy) {
        let sum = 0;
        let n = 0;
        for (const d of around)
          if (ice[i + d] >= 0) {
            sum += from[i + d];
            n++;
          }
        a[i] = sum / n;
      }
      await pause();
    }
  };
  await ease(reach, floor);
  await ease(floor, floor);
  return { height, reach, floor, grbaja, lake: wet };
}

type Picture = ImageBitmap | HTMLImageElement;

/** Unpacked away from the page's own work where the browser can. */
async function loadPicture(url: string, signal: AbortSignal): Promise<Picture> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`picture: ${res.status}`);
  const blob = await res.blob();
  try {
    return await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  } catch {
    const img = new Image();
    const at = URL.createObjectURL(blob);
    try {
      img.src = at;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(at);
    }
  }
}

/** Column-major 4 × 4 matrices, just enough of them. */
function multiply(a: Float32Array, b: Float32Array): Float32Array {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}

/** How different two states are: under 1 nobody would see it. */
function apart(a: SceneState, b: SceneState): number {
  return Math.max(
    Math.abs(a.view.u - b.view.u) * 900,
    Math.abs(a.view.v - b.view.v) * 900,
    Math.abs(a.view.up - b.view.up) * 60,
    Math.abs(Math.log(a.view.distance / b.view.distance)) * 700,
    Math.abs(((a.view.heading - b.view.heading + 540) % 360) - 180) * 12,
    Math.abs(a.view.pitch - b.view.pitch) * 12,
    Math.abs(a.ice[0] - b.ice[0]) / 12,
    Math.abs(a.ice[1] - b.ice[1]) / 12,
    Math.abs(a.contours - b.contours) * 100,
    Math.abs(a.level - b.level) / 2,
    Math.abs(a.lake - b.lake) * 100,
    Math.abs(a.rivers - b.rivers) * 100,
    Math.abs(((a.sun.azimuth - b.sun.azimuth + 540) % 360) - 180) * 8,
    Math.abs(a.sun.altitude - b.sun.altitude) * 12,
  );
}

type Options = {
  /** Folder the model's files are in. */
  base: string;
  /** Small screens and data plans get the smaller pictures and every second height. */
  small: boolean;
  /** No gliding: every change shows at once. */
  still: boolean;
  onReady: () => void;
  onFailed: () => void;
  /** Called after each drawing, to place labels. */
  onDraw: (project: (p: LabelPoint) => Projected) => void;
};

export class ValleyScene {
  private gl: WebGL2RenderingContext;
  private programs: Record<string, { program: WebGLProgram; at: Record<string, WebGLUniformLocation | null> }> = {};
  private vaos: Record<string, { vao: WebGLVertexArrayObject; count: number }> = {};
  private textures: Record<string, WebGLTexture> = {};
  private land: Land | null = null;
  private goal: SceneState;
  private now: SceneState;
  private side: number;
  private abort = new AbortController();
  private frame = 0;
  private last = 0;
  private clock = 0;
  /** Seconds the rivers go on moving; they rest after a while, so nothing on the page moves for ever. */
  private flow = 4.5;
  private visible = true;
  private ready = false;
  private gone = false;
  private scale: number;
  private slow = 0;
  private shadowFor = "";
  private light = new Uint8Array(N * N);
  private edge = new Float32Array(N * N);
  private size = { w: 0, h: 0 };
  /** Where the point looked at sits in the picture: 0, 0 is the middle, 1 an edge. */
  private shift: [number, number] = [0, 0];
  private shiftGoal: [number, number] = [0, 0];

  constructor(
    private canvas: HTMLCanvasElement,
    start: SceneState,
    private options: Options,
  ) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: !options.small, powerPreference: "high-performance", preserveDrawingBuffer: false });
    if (!gl || typeof DecompressionStream === "undefined") throw new Error("no WebGL 2");
    this.gl = gl;
    this.goal = start;
    this.now = start;
    this.side = options.small ? N / 2 : N;
    this.scale = Math.min(window.devicePixelRatio || 1, options.small ? 1.6 : 1.75);
    canvas.addEventListener("webglcontextlost", this.lost);
    void this.load();
  }

  private lost = (e: Event) => {
    e.preventDefault();
    this.fail();
  };

  private fail() {
    if (this.gone) return;
    this.dispose();
    this.options.onFailed();
  }

  private async load() {
    const { base, small } = this.options;
    const s = small ? "-small" : "";
    try {
      const pause = pauses(() => this.gone);
      this.compile();
      const [land, colours, shape] = await Promise.all([
        loadLand(`${base}/land.bin`, this.abort.signal, pause),
        loadPicture(`${base}/colours${s}.webp`, this.abort.signal),
        loadPicture(`${base}/shape${s}.webp`, this.abort.signal),
      ]);
      if (this.gone) return;
      this.land = land;
      await this.build(colours, shape, pause);
      this.ready = true;
      this.resize();
      this.wake();
      this.options.onReady();
    } catch {
      this.fail();
    }
  }

  // ------------------------------------------------------------- setting up
  /** Hands all programs to the graphics driver at once; it works on them while the files arrive. */
  private compile() {
    const gl = this.gl;
    for (const [name, vs, fs] of [
      ["sky", SKY_VS, SKY_FS],
      ["land", LAND_VS, LAND_FS],
      ["wall", WALL_VS, WALL_FS],
      ["ice", ICE_VS, ICE_FS],
      ["river", RIVER_VS, RIVER_FS],
    ]) {
      const program = gl.createProgram();
      for (const [type, source] of [
        [gl.VERTEX_SHADER, vs],
        [gl.FRAGMENT_SHADER, fs],
      ] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      this.programs[name] = { program, at: {} };
    }
  }

  /** Waits for the driver without holding up the page, then looks up what each program takes. */
  private async compiled(pause: Pause) {
    const gl = this.gl;
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    for (const [name, { program, at }] of Object.entries(this.programs)) {
      for (let i = 0; parallel && i < 300 && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR); i++) await new Promise((go) => setTimeout(go, 16));
      if (this.gone) return;
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const logs = (gl.getAttachedShaders(program) ?? []).map((shader) => gl.getShaderInfoLog(shader));
        throw new Error(`${name}: ${[gl.getProgramInfoLog(program), ...logs].join(" ")}`);
      }
      for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
        const { name: uniform } = gl.getActiveUniform(program, i)!;
        at[uniform] = gl.getUniformLocation(program, uniform);
      }
      await pause();
    }
  }

  private mesh(name: string, attributes: [Float32Array, number][], indices: Uint32Array) {
    const gl = this.gl;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    attributes.forEach(([data, size], i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 0, 0);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.vaos[name] = { vao, count: indices.length };
  }

  private picture(name: string, image: Picture) {
    const gl = this.gl;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, this.options.small ? 2 : 4);
    this.clamp();
    this.textures[name] = texture;
    if ("close" in image) image.close();
  }

  /** A square of numbers (0–255) laid over the land. */
  private grid(name: string, side: number, values: Uint8Array) {
    const gl = this.gl;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, side, side, 0, gl.RED, gl.UNSIGNED_BYTE, values);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    this.clamp();
    this.textures[name] = texture;
  }

  private clamp() {
    const gl = this.gl;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  private async build(colours: Picture, shape: Picture, pause: Pause) {
    const land = this.land!;
    await this.compiled(pause);
    if (this.gone) return;
    this.picture("colours", colours);
    await pause();
    this.picture("shape", shape);
    await pause();
    const M = this.options.small ? N / 2 : N;
    this.grid("light", M, new Uint8Array(M * M));
    this.grid("basin", N, land.lake);

    // The land, and the part of it that was once under ice.
    const side = this.side;
    const step = (N - 1) / (side - 1);
    const heights = new Float32Array(side * side);
    const ice = new Float32Array(side * side * 3);
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) {
        const from = Math.round(y * step) * N + Math.round(x * step);
        const i = y * side + x;
        heights[i] = land.height[from];
        ice[i * 3] = land.reach[from];
        ice[i * 3 + 1] = land.floor[from];
        ice[i * 3 + 2] = land.grbaja[from];
      }
      if (y % 32 === 31) await pause();
    }
    const all = new Uint32Array((side - 1) * (side - 1) * 6);
    const icy: number[] = [];
    let k = 0;
    const wasIce = (i: number) => ice[i * 3 + 1] >= 0;
    for (let y = 0; y < side - 1; y++) {
      for (let x = 0; x < side - 1; x++) {
        const a = y * side + x;
        const c = a + side;
        all[k++] = a;
        all[k++] = c;
        all[k++] = a + 1;
        all[k++] = a + 1;
        all[k++] = c;
        all[k++] = c + 1;
        if (wasIce(a) && wasIce(a + 1) && wasIce(c) && wasIce(c + 1)) icy.push(a, c, a + 1, a + 1, c, c + 1);
      }
      if (y % 32 === 31) await pause();
    }
    this.mesh("land", [[heights, 1]], all);
    await pause();
    this.mesh("ice", [[heights, 1], [ice, 3]], Uint32Array.from(icy));
    await pause();

    // The four cut sides.
    const points: number[] = [];
    const faces: number[] = [];
    const edge = (at: (i: number) => [number, number]) => {
      for (let i = 0; i < side; i++) {
        const [x, y] = at(i);
        const top = (heights[y * side + x] / 1000) * STEEPER;
        const X = (x / (side - 1) - 0.5) * W;
        const Z = (y / (side - 1) - 0.5) * D;
        const n = points.length / 4;
        points.push(X, top, Z, top, X, FLOOR, Z, top);
        if (i) faces.push(n - 2, n - 1, n, n, n - 1, n + 1);
      }
    };
    edge((i) => [i, 0]);
    edge((i) => [i, side - 1]);
    edge((i) => [0, i]);
    edge((i) => [side - 1, i]);
    this.mesh("wall", [[Float32Array.from(points), 4]], Uint32Array.from(faces));
    await pause();

    // Rivers: a ribbon each, lying on the land.
    const centre: number[] = [];
    const across: number[] = [];
    const ribbon: number[] = [];
    for (const river of model.rivers) {
      await pause();
      // Corners rounded off, then set on the ground.
      let line = river.pts as [number, number][];
      for (let pass = 0; pass < 2; pass++)
        line = line.flatMap((p, i) => {
          const q = line[i + 1];
          return q ? [[lerp(p[0], q[0], 0.25), lerp(p[1], q[1], 0.25)] as [number, number], [lerp(p[0], q[0], 0.75), lerp(p[1], q[1], 0.75)] as [number, number]] : [p];
        });
      let along = 0;
      line.forEach((p, i) => {
        const a = line[Math.max(0, i - 1)];
        const b = line[Math.min(line.length - 1, i + 1)];
        const dx = (b[0] - a[0]) * W;
        const dz = (b[1] - a[1]) * D;
        const len = Math.hypot(dx, dz) || 1;
        if (i) along += Math.hypot((p[0] - line[i - 1][0]) * W, (p[1] - line[i - 1][1]) * D) * 1000;
        const y = ((this.ground(p[0], p[1]) + 9) / 1000) * STEEPER;
        const n = centre.length / 4;
        for (const s of [-1, 1]) {
          centre.push((p[0] - 0.5) * W, y, (p[1] - 0.5) * D, along);
          across.push(-dz / len, dx / len, s);
        }
        if (i) ribbon.push(n - 2, n - 1, n, n, n - 1, n + 1);
      });
    }
    this.mesh("river", [[Float32Array.from(centre), 4], [Float32Array.from(across), 3]], Uint32Array.from(ribbon));
  }

  /** Height of the ground (metres above the model's lowest point) at 0–1 coordinates. */
  private ground(u: number, v: number): number {
    const h = this.land!.height;
    const x = Math.min(N - 1.001, Math.max(0, u * (N - 1)));
    const y = Math.min(N - 1.001, Math.max(0, v * (N - 1)));
    const i = Math.floor(y) * N + Math.floor(x);
    const fx = x % 1;
    const fy = y % 1;
    return lerp(lerp(h[i], h[i + 1], fx), lerp(h[i + N], h[i + N + 1], fx), fy);
  }

  /**
   * Which ground the sun reaches. Walking away from the sun, the shadow's edge
   * drops at the sun's angle until the land rises out of it: one pass over the
   * grid. Phones use every second point: a quarter of the work, and the soft
   * edges hide the difference.
   */
  private shadows(sun: SceneState["sun"]) {
    const key = `${sun.azimuth.toFixed(1)}|${sun.altitude.toFixed(1)}`;
    if (key === this.shadowFor) return;
    this.shadowFor = key;
    const height = this.land!.height;
    const { light, edge } = this;
    const skip = this.options.small ? 2 : 1;
    const M = N / skip;
    const cell = (model.width / (N - 1)) * skip;
    const toX = Math.sin(sun.azimuth * DEG);
    const toY = -Math.cos(sun.azimuth * DEG);
    const steepX = Math.abs(toX) > Math.abs(toY);
    // One step towards the sun: a whole cell along the main axis, a part along the other.
    const main = steepX ? Math.sign(toX) : Math.sign(toY) || 1;
    const part = steepX ? toY / Math.abs(toX) : toX / Math.abs(toY || 1);
    const drop = Math.tan(Math.max(sun.altitude, 0.3) * DEG) * cell * Math.hypot(1, part);
    // Along the main axis and across it, in both grids.
    const [along, across] = steepX ? [1, M] : [M, 1];
    const [alongLand, acrossLand] = steepX ? [skip, N * skip] : [N * skip, skip];
    for (let n = 0; n < M; n++) {
      const a = main > 0 ? M - 1 - n : n;
      for (let b = 0; b < M; b++) {
        const i = a * along + b * across;
        const h = height[a * alongLand + b * acrossLand];
        let top = -1e4;
        if (n) {
          const c = b + part;
          const c0 = Math.floor(c);
          if (c0 >= 0 && c0 < M - 1) {
            const from = (a + main) * along + c0 * across;
            top = lerp(edge[from], edge[from + across], c - c0) - drop;
          }
        }
        const over = top - h;
        light[i] = sun.altitude <= 0 ? 0 : over > 22 ? 0 : over < -6 ? 255 : Math.round(((22 - over) / 28) * 255);
        edge[i] = Math.max(top, h);
      }
    }
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + 2);
    gl.bindTexture(gl.TEXTURE_2D, this.textures.light);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, M, M, gl.RED, gl.UNSIGNED_BYTE, light);
  }

  // ---------------------------------------------------------------- driving
  /** Where to go. The model glides there; `jump` shows it at once. */
  set(state: SceneState, jump = false) {
    if (apart(state, this.goal) > 0.4) this.flow = 4.5;
    this.goal = state;
    if (jump || this.options.still) this.now = state;
    this.wake();
  }

  /** Leaves room for text laid over the picture: the subject moves by this share of its size. */
  offset(x: number, y: number) {
    this.shiftGoal = [x, y];
    if (!this.ready || this.options.still) this.shift = [x, y];
    this.wake();
  }

  /** Draws once more where it stands, to place new labels. */
  refresh() {
    this.wake();
  }

  show(visible: boolean) {
    this.visible = visible;
    this.last = 0;
    this.wake();
  }

  resize() {
    const w = Math.max(1, Math.round(this.canvas.clientWidth * this.scale));
    const h = Math.max(1, Math.round(this.canvas.clientHeight * this.scale));
    if (w === this.size.w && h === this.size.h) return;
    this.size = { w, h };
    this.canvas.width = w;
    this.canvas.height = h;
    this.wake();
  }

  private wake() {
    if (this.frame || this.gone || !this.ready || !this.visible) return;
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (time: number) => {
    this.frame = 0;
    if (this.gone || !this.visible) return;
    const gap = this.last ? time - this.last : 16;
    this.last = time;
    const dt = Math.min(gap, 120);
    // Too slow for comfort several times running: fewer pixels rather than jerks.
    if (gap > 34 && gap < 400) this.slow++;
    else this.slow = Math.max(0, this.slow - 1);
    if (this.slow > 8 && this.scale > 0.6) {
      this.scale = Math.max(0.6, this.scale * 0.78);
      this.slow = 0;
      this.resize();
    }
    const [gx, gy] = this.shiftGoal;
    const settled = this.options.still || (apart(this.now, this.goal) < 0.4 && Math.hypot(this.shift[0] - gx, this.shift[1] - gy) < 0.002);
    const step = 1 - Math.exp(-dt / 170);
    this.now = settled ? this.goal : between(this.now, this.goal, step);
    this.shift = settled ? [gx, gy] : [lerp(this.shift[0], gx, step), lerp(this.shift[1], gy, step)];
    const flowing = this.now.rivers > 0.02 && this.flow > 0 && !this.options.still;
    if (flowing) {
      this.clock = (this.clock + dt / 1000) % 1000;
      this.flow -= dt / 1000;
    }
    this.draw();
    if (!settled || flowing) this.wake();
    else this.last = 0;
  };

  // ---------------------------------------------------------------- drawing
  private draw() {
    const gl = this.gl;
    const s = this.now;
    const { w, h } = this.size;
    const aspect = w / h;
    this.shadows(s.sun);

    // Camera. A tall, narrow picture steps back so as much of the land fits across it.
    const target = [(s.view.u - 0.5) * W, s.view.up * STEEPER, (s.view.v - 0.5) * D];
    const distance = s.view.distance * (aspect < 1.25 ? Math.min(1.9, Math.pow(1.25 / aspect, 0.62)) : 1);
    const a = s.view.heading * DEG;
    const p = s.view.pitch * DEG;
    const look = [Math.sin(a) * Math.cos(p), -Math.sin(p), -Math.cos(a) * Math.cos(p)];
    const eye = target.map((t, i) => t - look[i] * distance);
    // Never inside a mountain.
    const under = this.ground(eye[0] / W + 0.5, eye[2] / D + 0.5) / 1000;
    if (Math.abs(eye[0]) < W / 2 && Math.abs(eye[2]) < D / 2) eye[1] = Math.max(eye[1], under * STEEPER + 0.35);
    const right = [Math.cos(a), 0, Math.sin(a)];
    const up = [right[1] * look[2] - right[2] * look[1], right[2] * look[0] - right[0] * look[2], right[0] * look[1] - right[1] * look[0]];
    const dot = (x: number[], y: number[]) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
    const near = 0.1;
    const far = 90;
    const f = 1 / Math.tan((FOV * DEG) / 2);
    const projection = new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, -this.shift[0], -this.shift[1], (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
    const camera = new Float32Array([right[0], up[0], -look[0], 0, right[1], up[1], -look[1], 0, right[2], up[2], -look[2], 0, -dot(right, eye), -dot(up, eye), dot(look, eye), 1]);
    const matrix = multiply(projection, camera);

    // Light: low sun is weak and warm, high sun white; at night only the sky is left.
    const alt = s.sun.altitude;
    const day = Math.min(1, Math.max(0, (alt + 5) / 13));
    const tall = Math.min(1, Math.max(0, alt / 32));
    const sun = [Math.sin(s.sun.azimuth * DEG) * Math.cos(alt * DEG), Math.sin(Math.max(alt, 0) * DEG), -Math.cos(s.sun.azimuth * DEG) * Math.cos(alt * DEG)];
    const strength = Math.min(1, Math.max(0, alt / 5)) * lerp(1.5, 1.62, tall);
    const colour = [strength, strength * lerp(0.62, 0.95, tall), strength * lerp(0.32, 0.84, tall)];
    const sky = [lerp(0.045, 0.27, day), lerp(0.075, 0.33, day), lerp(0.15, 0.42, day)];
    const back = [lerp(0.004, 0.012, day), lerp(0.012, 0.058, day), lerp(0.026, 0.068, day)];
    const low = Math.max(0, 1 - Math.abs(alt - 3) / 12);
    const glow = low * Math.max(day, 0.2);
    const ahead = turn(s.view.heading, s.sun.azimuth, 1) - s.view.heading;

    gl.viewport(0, 0, w, h);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.bindVertexArray(null);

    const pick = (name: string) => {
      const { program, at } = this.programs[name];
      gl.useProgram(program);
      gl.uniformMatrix4fv(at.u_matrix, false, matrix);
      gl.uniform3fv(at.u_eye, eye);
      gl.uniform3fv(at.u_sun, sun);
      gl.uniform3fv(at.u_sunColour, colour);
      gl.uniform3fv(at.u_sky, sky);
      gl.uniform3fv(at.u_back, back);
      gl.uniform1f(at.u_far, distance);
      gl.uniform1f(at.u_tall, h);
      gl.uniform4f(at.u_size, W, D, STEEPER, this.side);
      gl.uniform1f(at.u_time, this.clock);
      gl.uniform1f(at.u_rivers, s.rivers);
      return at;
    };
    const texture = (at: WebGLUniformLocation | null, name: string, unit: number) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, this.textures[name]);
      gl.uniform1i(at, unit);
    };
    const mesh = (name: string) => {
      const { vao, count } = this.vaos[name];
      gl.bindVertexArray(vao);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
    };

    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    let at = pick("land");
    texture(at.u_colours, "colours", 0);
    texture(at.u_shape, "shape", 1);
    texture(at.u_light, "light", 2);
    texture(at.u_basin, "basin", 3);
    gl.uniform1f(at.u_contours, s.contours);
    gl.uniform1f(at.u_level, s.level - model.low);
    gl.uniform1f(at.u_lake, s.lake);
    mesh("land");
    pick("wall");
    mesh("wall");

    at = pick("sky");
    gl.uniform1f(at.u_glow, glow);
    gl.uniform2f(at.u_glowAt, Math.max(-1.6, Math.min(1.6, ahead / 45)), 0.42 + alt / 40);
    gl.uniform1f(at.u_night, Math.max(0, Math.min(1, (2 - alt) / 8)));
    gl.uniform1f(at.u_aspect, aspect);
    gl.bindVertexArray(null);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    if (s.ice[0] > 60 || s.ice[1] > 60) {
      at = pick("ice");
      texture(at.u_light, "light", 2);
      gl.uniform2f(at.u_reach, s.ice[0], s.ice[1]);
      mesh("ice");
    }
    if (s.rivers > 0.02) {
      at = pick("river");
      gl.uniform1f(at.u_wide, 0.0022);
      gl.depthMask(false);
      mesh("river");
      gl.depthMask(true);
    }

    this.options.onDraw((point) => {
      const x = (point.u - 0.5) * W;
      const y = ((point.h - model.low) / 1000) * STEEPER;
      const z = (point.v - 0.5) * D;
      const c = [0, 1, 2, 3].map((r) => matrix[r] * x + matrix[4 + r] * y + matrix[8 + r] * z + matrix[12 + r]);
      const sx = (c[0] / c[3]) * 0.5 + 0.5;
      const sy = 0.5 - (c[1] / c[3]) * 0.5;
      let clear = c[3] > 0 && sx > 0.02 && sx < 0.98 && sy > 0.03 && sy < 0.98;
      // Behind a ridge?
      for (let i = 1; clear && i < 40; i++) {
        const t = i / 40;
        const X = lerp(x, eye[0], t);
        const Z = lerp(z, eye[2], t);
        if (Math.abs(X) > W / 2 || Math.abs(Z) > D / 2) break;
        if ((this.ground(X / W + 0.5, Z / D + 0.5) / 1000) * STEEPER > lerp(y + 0.09, eye[1], t)) clear = false;
      }
      return { x: sx * this.canvas.clientWidth, y: sy * this.canvas.clientHeight, visible: clear };
    });
  }

  dispose() {
    if (this.gone) return;
    this.gone = true;
    cancelAnimationFrame(this.frame);
    this.abort.abort();
    this.canvas.removeEventListener("webglcontextlost", this.lost);
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
