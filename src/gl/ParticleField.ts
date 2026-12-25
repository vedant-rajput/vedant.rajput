import { buildFormations, sampleText, type Formations, type View } from "./formations";
import { fragmentShader, lineFragmentShader, lineVertexShader, vertexShader } from "./shaders";
import { LENS_RADIUS } from "./lens";

/*
  The particle field, drawn with plain WebGL2: one points draw call plus two small
  line sets. It used three.js before; the field only ever needed points and lines,
  so the library was 116 KB (gzip) of code that never ran.
*/

/** Formation indices, shared with the shader. */
export const F = {
  scatter: 0,
  pages: 1,
  chunks: 2,
  cloud: 3,
  retrieve: 4,
  answer: 5,
  grid: 6,
  contact: 7,
  ask: 8,
  portrait: 9,
} as const;

/* Colours as raw sRGB triples: the shader writes them straight to the screen. */
const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/* Per-formation look, blended between the two formations on screen. */
const LOOK = {
  //      scatter pages chunks cloud retrieve answer grid contact ask portrait
  alpha: [0.32, 0.92, 0.92, 0.95, 0.95, 0.95, 0.3, 0.95, 0.95, 0.9],
  size: [2.1, 1.6, 1.8, 2.6, 2.6, 2.2, 1.5, 2.0, 2.3, 1.55],
  round: [0, 0, 0, 1, 1, 1, 1, 1, 1, 1],
  drift: [1, 0.04, 0.04, 0.25, 0.15, 0.04, 0, 0.04, 0.12, 0.02],
  mouse: [1, 0.25, 0.25, 0.4, 0.25, 0.5, 0.7, 0.6, 0.2, 0.3],
};

export interface FieldState {
  /** The two formations on screen and how far along the move between them is. */
  from: number;
  to: number;
  t: number;
  intro: number;
  /** CSS px, top-left origin. */
  inkRect: [number, number, number, number];
  inkCircle: [number, number, number];
  /** Screen rects of the elements formations sit on. */
  slots: { contact: DOMRect | null; ask: DOMRect | null; portrait: DOMRect | null };
  mouse: { x: number; y: number; active: boolean };
  /** 0..1: the hero search lens. */
  lens: number;
}

export interface CloudScreen {
  x: number;
  y: number;
  r: number;
  /** 0..1: how formed the cloud is on screen. */
  weight: number;
  mode: "pipeline" | "ask";
}

const CAMERA_Z = 12;
const FOV = 35;

const ATTRS: { name: string; key: keyof Formations; size: number }[] = [
  { name: "aScatter", key: "scatter", size: 3 },
  { name: "aPages", key: "pages", size: 3 },
  { name: "aChunks", key: "chunks", size: 3 },
  { name: "aCloud", key: "cloud", size: 3 },
  { name: "aAnswer", key: "answer", size: 3 },
  { name: "aGrid", key: "grid", size: 3 },
  { name: "aContact", key: "contact", size: 3 },
  { name: "aPortrait", key: "portrait", size: 3 },
  { name: "aRand", key: "rand", size: 4 },
  { name: "aMeta", key: "meta", size: 3 },
];

export class ParticleField {
  private gl: WebGL2RenderingContext;
  private prog!: WebGLProgram;
  private lineProg!: WebGLProgram;
  private vao!: WebGLVertexArrayObject;
  private buffers: WebGLBuffer[] = [];
  private pipeLines!: { vao: WebGLVertexArrayObject; buf: WebGLBuffer; n: number };
  private askLines!: { vao: WebGLVertexArrayObject; buf: WebGLBuffer; n: number };
  private scoreTex!: WebGLTexture;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private lu: Record<string, WebGLUniformLocation | null> = {};
  private lost = false;

  private view!: View;
  private proj = new Float32Array(16);
  private f!: Formations;
  private text: { answer: Float32Array | null; contact: Float32Array | null; portrait: Float32Array | null } = {
    answer: null,
    contact: null,
    portrait: null,
  };
  private contactAspect = 0.2;
  private portraitAspect = 1.25;
  private lastWidth = 0;
  private lastAspect = 0;
  private lastTime = performance.now();
  private time = 0;

  /* Cloud rotation: a slow automatic turn plus the visitor's drag, with inertia. */
  private yaw = 0;
  private pitch = 0.18;
  private dragYaw = 0;
  private dragPitch = 0;
  private velYaw = 0;
  private dragging = false;
  private rot = new Float32Array(9);

  /* Search scores per chunk, eased toward their targets. */
  private scores = new Float32Array(0);
  private scoreTargets = new Float32Array(0);
  private scoreBytes = new Uint8Array(0);
  private hasQuery = false;
  private askHi = 0;
  private askQuery: [number, number, number] = [0, 0, 0];
  private askNeighbours: [number, number, number][] = [];

  private hoverTopic = -1;
  private hover = 0;
  private mouseForce = 0;
  private cloudScreen: CloudScreen = { x: 0, y: 0, r: 0, weight: 0, mode: "pipeline" };

  constructor(
    private canvas: HTMLCanvasElement,
    readonly count: number,
    private reduced: boolean
  ) {
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
    if (!gl) throw new Error("WebGL2 unavailable");
    this.gl = gl;
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.onRestored);
    this.initGL();
    this.resize(true);
  }

  /* ---------- Setup ---------- */

  private onLost = (e: Event) => {
    e.preventDefault();
    this.lost = true;
  };

  private onRestored = () => {
    this.lost = false;
    this.initGL();
    this.rebuild();
  };

  private initGL() {
    const gl = this.gl;
    this.prog = program(gl, vertexShader, fragmentShader);
    this.lineProg = program(gl, lineVertexShader, lineFragmentShader);
    this.u = uniforms(gl, this.prog, [
      "uProj", "uFrom", "uTo", "uT", "uTime", "uIntro", "uIntroOrigin", "uCloudRot",
      "uCloudCenter", "uAsk", "uSlot", "uPortraitSlot", "uPixelRatio", "uSize", "uDrift",
      "uAlpha", "uPipeHi", "uAskHi", "uScores", "uHoverTopic", "uHover", "uMouse",
      "uMouseForce", "uAspect", "uLens", "uLensR", "uInk", "uPaper", "uAccent",
      "uInkRect", "uInkCircle", "uRound",
    ]);
    this.lu = uniforms(gl, this.lineProg, ["uProj", "uRot", "uModel", "uColor"]);

    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    this.buffers = ATTRS.map((a) => {
      const buf = gl.createBuffer()!;
      const loc = gl.getAttribLocation(this.prog, a.name);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      if (loc >= 0) {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, a.size, gl.FLOAT, false, 0, 0);
      }
      return buf;
    });
    gl.bindVertexArray(null);

    const lineSet = () => {
      const vao = gl.createVertexArray()!;
      const buf = gl.createBuffer()!;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      const loc = gl.getAttribLocation(this.lineProg, "aPos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      return { vao, buf, n: 0 };
    };
    this.pipeLines = lineSet();
    this.askLines = lineSet();

    this.scoreTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.scoreTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    gl.useProgram(this.prog);
    gl.uniform3fv(this.u.uInk, rgb("#141414"));
    gl.uniform3fv(this.u.uPaper, rgb("#f1eee7"));
    gl.uniform3fv(this.u.uAccent, rgb("#ff4f00"));
    gl.uniform1i(this.u.uScores, 0);

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
  }

  /** Text formations need the display font; build them once it has loaded. */
  loadText(contactLines: string[]) {
    const family = '"Bricolage Grotesque Variable", sans-serif';
    this.text.answer = sampleText(["−25%"], family, 760);
    const contact = sampleText(contactLines, family, 620);
    this.text.contact = contact;
    this.contactAspect = extentY(contact) || 0.2;
    this.rebuild();
  }

  /** A stippled photo for the About section. */
  setPortrait(points: Float32Array) {
    this.text.portrait = points;
    this.portraitAspect = extentY(points) || 1.25;
    this.rebuild();
  }

  resize(force = false) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(w * pr);
    this.canvas.height = Math.round(h * pr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    perspective(this.proj, FOV, w / h, 0.1, 100);

    const worldH = 2 * CAMERA_Z * Math.tan(((FOV / 2) * Math.PI) / 180);
    this.view = { w: worldH * (w / h), h: worldH, pxPerUnit: h / worldH, portrait: h > w };

    // Mobile browsers resize the viewport as the address bar moves. Only rebuild
    // the formations when the shape of the screen really changed.
    const aspect = w / h;
    if (force || w !== this.lastWidth || Math.abs(aspect - this.lastAspect) / this.lastAspect > 0.15) {
      this.lastWidth = w;
      this.lastAspect = aspect;
      this.rebuild();
    }
  }

  private rebuild() {
    if (this.lost) return;
    const gl = this.gl;
    const f = buildFormations(this.count, this.view, this.text);
    this.f = f;
    ATTRS.forEach((a, i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers[i]);
      gl.bufferData(gl.ARRAY_BUFFER, f[a.key] as Float32Array, gl.STATIC_DRAW);
    });

    // Pipeline query marker and the lines to its retrieved chunks.
    const verts = queryLines(f.query, f.neighbours, 0.2);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.pipeLines.buf);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    this.pipeLines.n = verts.length / 3;

    const K = f.chunkCentres.length;
    if (this.scores.length !== K) {
      this.scores = new Float32Array(K);
      this.scoreTargets = new Float32Array(K);
      this.scoreBytes = new Uint8Array(K);
      this.hasQuery = false;
    }
    gl.bindTexture(gl.TEXTURE_2D, this.scoreTex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, K, 1, 0, gl.RED, gl.UNSIGNED_BYTE, this.scoreBytes);
  }

  /* ---------- The cloud, for search and for the visitor's hand ---------- */

  /** Chunks in each topic cluster, so search results can light real points. */
  chunksByTopic(): number[][] {
    const out: number[][] = Array.from({ length: 6 }, () => []);
    this.f?.chunkTopic.forEach((t, k) => out[t].push(k));
    return out;
  }

  /**
   * Light chunks by search score (0..1 each). Lines run from a query point to the
   * chunks of the strongest results.
   */
  setSearch(chunkScores: Map<number, number>, lineTo: number[]) {
    if (!this.f) return;
    this.scoreTargets.fill(0);
    chunkScores.forEach((v, k) => {
      if (k < this.scoreTargets.length) this.scoreTargets[k] = Math.max(0, Math.min(1, v));
    });
    this.hasQuery = chunkScores.size > 0;

    // Query point: just off the weighted centre of what it retrieved.
    const c = this.f.chunkCentres;
    let sx = 0, sy = 0, sz = 0, sw = 0;
    lineTo.forEach((k) => {
      const w = this.scoreTargets[k] || 0.5;
      sx += c[k][0] * w; sy += c[k][1] * w; sz += c[k][2] * w; sw += w;
    });
    if (sw > 0) {
      const r = this.f.cloudRadius;
      this.askQuery = [sx / sw + r * 0.22, sy / sw + r * 0.18, sz / sw + r * 0.1];
      this.askNeighbours = lineTo.map((k) => c[k]);
    } else {
      this.askNeighbours = [];
    }
    const verts = this.askNeighbours.length
      ? queryLines(this.askQuery, this.askNeighbours, this.f.cloudRadius * 0.07)
      : new Float32Array(0);
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.askLines.buf);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.DYNAMIC_DRAW);
    this.askLines.n = verts.length / 3;
  }

  /** Where the cloud is on screen and how formed it is. */
  getCloudScreen(): CloudScreen {
    return this.cloudScreen;
  }

  beginDrag() {
    this.dragging = true;
    this.velYaw = 0;
  }

  drag(dxPx: number, dyPx: number) {
    const k = 0.008;
    this.dragYaw += dxPx * k;
    this.velYaw = dxPx * k;
    this.dragPitch = Math.max(-0.7, Math.min(0.7, this.dragPitch + dyPx * k));
  }

  endDrag() {
    this.dragging = false;
  }

  /** Nearest topic cluster to a screen point, within reach, or -1. */
  pickTopic(x: number, y: number): { topic: number; x: number; y: number; count: number } | null {
    if (!this.f || this.cloudScreen.weight < 0.6) return null;
    const { centre, scale } = this.cloudPlacement(this.cloudScreen.mode);
    let best = -1;
    let bestD = Infinity;
    let bx = 0;
    let by = 0;
    this.f.topicCentres.forEach((c, i) => {
      const s = this.project(this.rotate(c, scale), centre);
      const d = Math.hypot(s[0] - x, s[1] - y);
      if (d < bestD) {
        bestD = d;
        best = i;
        bx = s[0];
        by = s[1];
      }
    });
    const reach = Math.max(36, this.cloudScreen.r * 0.32);
    if (best < 0 || bestD > reach) return null;
    const count = this.f.chunkTopic.filter((t) => t === best).length;
    return { topic: best, x: bx, y: by, count };
  }

  setHoverTopic(topic: number) {
    this.hoverTopic = topic;
  }

  /** Hero fragments in screen px, with their on-screen length, for the lens. */
  screenFragments(): { x: number; y: number; w: number; scale: number }[] {
    if (!this.f) return [];
    const ppu = this.view.pxPerUnit;
    return this.f.fragments.map((fr) => {
      const [x, y] = this.project([fr.x, fr.y, fr.z], [0, 0, 0]);
      const scale = CAMERA_Z / (CAMERA_Z - fr.z);
      return { x, y, w: fr.len * 0.05 * ppu * scale, scale };
    });
  }

  /* ---------- Frame ---------- */

  private look(key: keyof typeof LOOK, from: number, to: number, t: number) {
    const arr = LOOK[key];
    const e = t < 0.15 ? 0 : t > 0.85 ? 1 : (t - 0.15) / 0.7;
    return arr[from] + (arr[to] - arr[from]) * e;
  }

  /** Weight of a formation on screen, 0..1. */
  private weight(i: number, from: number, to: number, t: number) {
    return (from === i ? 1 - t : 0) + (to === i ? t : 0);
  }

  private cloudPlacement(mode: "pipeline" | "ask") {
    if (mode === "ask" && this.askSlot) return this.askSlot;
    const c = this.f?.cloudCenter ?? [0, 0, 0];
    return { centre: [c[0], c[1], c[2]] as [number, number, number], scale: 1 };
  }

  private askSlot: { centre: [number, number, number]; scale: number } | null = null;

  render(state: FieldState) {
    if (this.lost || !this.f) return;
    const gl = this.gl;
    const u = this.u;
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;
    const { from, to } = state;
    const t = Math.min(1, Math.max(0, state.t));
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const { w, h, pxPerUnit } = this.view;

    if (!this.reduced) this.time += dt;

    // Pipeline stage as one number, for the highlight and the query marker.
    const chain = from <= F.answer && (to === from + 1 || to === from);
    const s = chain ? from + t : from === F.answer && to === F.ask ? F.answer : -1;
    let pipeHi = s >= 0 ? smooth(3.05, 3.7, s) : 0;
    if (from === F.answer && to === F.ask) pipeHi *= 1 - smooth(0.05, 0.6, t);
    const pipeLineAlpha = s >= 0 ? smooth(3.2, 3.8, s) * (1 - smooth(4.15, 4.55, s)) * 0.9 : 0;

    const askW = this.weight(F.ask, from, to, t);
    const pipeCloudW = chain ? smooth(2.3, 3, s) * (1 - smooth(4.4, 5, s)) : 0;
    const cloudW = Math.max(askW, pipeCloudW);

    // Rotation: auto-turn while the cloud is up, plus drag with a little inertia.
    if (!this.reduced) this.yaw += dt * (askW > pipeCloudW ? 0.08 : 0.16) * Math.max(cloudW, 0.0001);
    if (!this.dragging) {
      this.dragYaw += this.velYaw;
      this.velYaw *= Math.pow(0.04, dt);
    }
    rotation(this.rot, this.yaw + this.dragYaw, this.pitch * cloudW + this.dragPitch);

    // Ask slot: centre and scale of the cloud when it sits in the search section.
    const ask = state.slots.ask;
    if (ask) {
      const centre: [number, number, number] = [
        (ask.left + ask.width / 2) / pxPerUnit - w / 2,
        h / 2 - (ask.top + ask.height / 2) / pxPerUnit,
        0,
      ];
      const fit = (Math.min(ask.width, ask.height) * 0.46) / pxPerUnit;
      this.askSlot = { centre, scale: fit / Math.max(0.001, this.f.cloudRadius) };
    }

    // Search highlight eases toward its targets.
    let changed = false;
    const ease = Math.min(1, dt * 7);
    for (let k = 0; k < this.scores.length; k++) {
      const d = this.scoreTargets[k] - this.scores[k];
      if (Math.abs(d) > 0.002) {
        this.scores[k] += d * ease;
        changed = true;
      } else if (d !== 0) {
        this.scores[k] = this.scoreTargets[k];
        changed = true;
      }
      this.scoreBytes[k] = Math.round(this.scores[k] * 255);
    }
    if (changed) {
      gl.bindTexture(gl.TEXTURE_2D, this.scoreTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.scores.length, 1, gl.RED, gl.UNSIGNED_BYTE, this.scoreBytes);
    }
    const askHiTarget = this.hasQuery ? smooth(0.5, 0.95, askW) : 0;
    this.askHi += (askHiTarget - this.askHi) * Math.min(1, dt * 6);

    const hoverTarget = this.hoverTopic >= 0 && cloudW > 0.6 ? 1 : 0;
    this.hover += (hoverTarget - this.hover) * Math.min(1, dt * 10);

    // Cloud on screen, for the drag target and topic labels.
    const mode = askW >= pipeCloudW ? "ask" : "pipeline";
    const place = this.cloudPlacement(mode);
    const [cx, cy] = this.project(place.centre, [0, 0, 0]);
    this.cloudScreen = {
      x: cx,
      y: cy,
      r: this.f.cloudRadius * place.scale * pxPerUnit * 1.05,
      weight: cloudW,
      mode,
    };

    /* Uniforms */
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.prog);
    gl.uniformMatrix4fv(u.uProj, false, this.proj);
    gl.uniform1f(u.uFrom, from);
    gl.uniform1f(u.uTo, to);
    gl.uniform1f(u.uT, t);
    gl.uniform1f(u.uTime, this.time);
    gl.uniform1f(u.uIntro, this.reduced ? 1 : state.intro);
    gl.uniform3f(u.uIntroOrigin, 0, 0, 0);
    gl.uniformMatrix3fv(u.uCloudRot, false, this.rot);
    gl.uniform3fv(u.uCloudCenter, this.f.cloudCenter);
    const a = this.askSlot ?? { centre: [0, 0, 0], scale: 1 };
    gl.uniform4f(u.uAsk, a.centre[0], a.centre[1], a.centre[2], a.scale);

    // Small screens pack the same fragments tighter: fade the hero scatter to match.
    const density = Math.min(1, Math.sqrt((vw * vh) / (1280 * 800)));
    const heroW = this.weight(F.scatter, from, to, t);
    const scatterFade = 1 - (1 - density) * heroW;
    gl.uniform1f(u.uAlpha, this.look("alpha", from, to, t) * scatterFade);
    gl.uniform1f(u.uSize, this.look("size", from, to, t));
    gl.uniform1f(u.uRound, this.look("round", from, to, t));
    gl.uniform1f(u.uDrift, this.reduced ? 0 : this.look("drift", from, to, t));
    gl.uniform1f(u.uPixelRatio, Math.min(window.devicePixelRatio || 1, 2));
    gl.uniform1f(u.uAspect, vw / vh);
    gl.uniform1f(u.uPipeHi, pipeHi);
    gl.uniform1f(u.uAskHi, this.askHi);
    gl.uniform1f(u.uHoverTopic, this.hoverTopic);
    gl.uniform1f(u.uHover, this.hover);
    gl.uniform1f(u.uLens, state.lens);
    gl.uniform1f(u.uLensR, (LENS_RADIUS * 2) / vh);

    // Pointer: NDC, with the push easing in and out.
    const target = !this.reduced && state.mouse.active && !this.dragging ? this.look("mouse", from, to, t) : 0;
    this.mouseForce += (target - this.mouseForce) * Math.min(1, dt * 4);
    gl.uniform1f(u.uMouseForce, this.mouseForce);
    gl.uniform2f(u.uMouse, (state.mouse.x / vw) * 2 - 1, 1 - (state.mouse.y / vh) * 2);

    // Ink layer, converted to device pixels with a bottom-left origin.
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    const [x0, y0, x1, y1] = state.inkRect;
    gl.uniform4f(u.uInkRect, x0 * pr, (vh - y1) * pr, x1 * pr, (vh - y0) * pr);
    const [icx, icy, ir] = state.inkCircle;
    gl.uniform3f(u.uInkCircle, icx * pr, (vh - icy) * pr, ir * pr);

    // Slot formations ride on their elements as the page scrolls.
    const slotUniform = (rect: DOMRect | null, aspect: number, loc: WebGLUniformLocation | null) => {
      if (!rect) return;
      const widthPx = Math.min(rect.width * 0.96, (rect.height * 0.94) / Math.max(aspect, 0.05));
      gl.uniform3f(
        loc,
        (rect.left + rect.width / 2) / pxPerUnit - w / 2,
        h / 2 - (rect.top + rect.height / 2) / pxPerUnit,
        widthPx / pxPerUnit
      );
    };
    slotUniform(state.slots.contact, this.contactAspect, u.uSlot);
    slotUniform(state.slots.portrait, this.portraitAspect, u.uPortraitSlot);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.scoreTex);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.POINTS, 0, this.count);

    /* Lines: the pipeline's query, and the real one in the search section. */
    const drawLines = (
      set: { vao: WebGLVertexArrayObject; n: number },
      centre: ArrayLike<number>,
      scale: number,
      alpha: number
    ) => {
      if (alpha < 0.01 || set.n === 0) return;
      gl.useProgram(this.lineProg);
      gl.uniformMatrix4fv(this.lu.uProj, false, this.proj);
      gl.uniformMatrix3fv(this.lu.uRot, false, this.rot);
      gl.uniform4f(this.lu.uModel, centre[0], centre[1], centre[2], scale);
      gl.uniform4f(this.lu.uColor, 1, 79 / 255, 0, alpha);
      gl.bindVertexArray(set.vao);
      gl.drawArrays(gl.LINES, 0, set.n);
    };
    drawLines(this.pipeLines, this.f.cloudCenter, 1, pipeLineAlpha);
    if (this.askSlot) drawLines(this.askLines, this.askSlot.centre, this.askSlot.scale, this.askHi * 0.85);
    gl.bindVertexArray(null);
  }

  /* ---------- Math ---------- */

  private rotate(p: [number, number, number], scale: number): [number, number, number] {
    const r = this.rot;
    const x = p[0] * scale;
    const y = p[1] * scale;
    const z = p[2] * scale;
    return [r[0] * x + r[3] * y + r[6] * z, r[1] * x + r[4] * y + r[7] * z, r[2] * x + r[5] * y + r[8] * z];
  }

  /** World point (plus offset) to CSS px. */
  private project(p: ArrayLike<number>, offset: ArrayLike<number>): [number, number] {
    const x = p[0] + offset[0];
    const y = p[1] + offset[1];
    const z = p[2] + offset[2] - CAMERA_Z;
    const m = this.proj;
    const cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    const ndcX = (m[0] * x + m[4] * y + m[8] * z + m[12]) / cw;
    const ndcY = (m[1] * x + m[5] * y + m[9] * z + m[13]) / cw;
    return [((ndcX + 1) / 2) * window.innerWidth, ((1 - ndcY) / 2) * window.innerHeight];
  }

  dispose() {
    const gl = this.gl;
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onRestored);
    this.buffers.forEach((b) => gl.deleteBuffer(b));
    gl.deleteBuffer(this.pipeLines.buf);
    gl.deleteBuffer(this.askLines.buf);
    gl.deleteVertexArray(this.vao);
    gl.deleteVertexArray(this.pipeLines.vao);
    gl.deleteVertexArray(this.askLines.vao);
    gl.deleteTexture(this.scoreTex);
    gl.deleteProgram(this.prog);
    gl.deleteProgram(this.lineProg);
  }
}

/* ---------- Helpers ---------- */

function smooth(a: number, b: number, v: number) {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function extentY(pts: Float32Array) {
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 1; i < pts.length; i += 2) {
    minY = Math.min(minY, pts[i]);
    maxY = Math.max(maxY, pts[i]);
  }
  return Number.isFinite(maxY - minY) ? maxY - minY : 0;
}

function queryLines(q: [number, number, number], to: [number, number, number][], m: number) {
  const [qx, qy, qz] = q;
  const verts: number[] = [];
  to.forEach((n) => verts.push(qx, qy, qz, n[0], n[1], n[2]));
  verts.push(qx - m, qy, qz, qx + m, qy, qz, qx, qy - m, qz, qx, qy + m, qz, qx, qy, qz - m, qx, qy, qz + m);
  return new Float32Array(verts);
}

function perspective(out: Float32Array, fovDeg: number, aspect: number, near: number, far: number) {
  const f = 1 / Math.tan(((fovDeg / 2) * Math.PI) / 180);
  out.fill(0);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near) / (near - far);
  out[11] = -1;
  out[14] = (2 * far * near) / (near - far);
}

/** Column-major mat3: turn around Y, then tilt around X. */
function rotation(out: Float32Array, yaw: number, pitch: number) {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  // Ry: x' = cy x + sy z, z' = -sy x + cy z. Then Rx: y'' = cp y - sp z', z'' = sp y + cp z'.
  out[0] = cy;
  out[1] = sp * sy;
  out[2] = -cp * sy;
  out[3] = 0;
  out[4] = cp;
  out[5] = sp;
  out[6] = sy;
  out[7] = -sp * cy;
  out[8] = cp * cy;
}

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) {
    throw new Error(gl.getShaderInfoLog(sh) ?? "shader compile failed");
  }
  return sh;
}

function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!;
  const v = compile(gl, gl.VERTEX_SHADER, vs);
  const f = compile(gl, gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  gl.deleteShader(v);
  gl.deleteShader(f);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
    throw new Error(gl.getProgramInfoLog(p) ?? "program link failed");
  }
  return p;
}

function uniforms(gl: WebGL2RenderingContext, p: WebGLProgram, names: string[]) {
  const out: Record<string, WebGLUniformLocation | null> = {};
  names.forEach((n) => (out[n] = gl.getUniformLocation(p, n)));
  return out;
}
