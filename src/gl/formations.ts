/*
  Particle formations. Each returns one position per particle, in world units.
  Particle order matters: consecutive indices are consecutive "text", so fragments
  become lines on a page, lines become chunks, and each chunk becomes one point in
  the embedding cloud.
*/

export interface View {
  /** World-space width and height visible at z = 0. */
  w: number;
  h: number;
  pxPerUnit: number;
  portrait: boolean;
}

export interface Formations {
  scatter: Float32Array;
  pages: Float32Array;
  chunks: Float32Array;
  /** Relative to cloudCenter; rotated in the shader. */
  cloud: Float32Array;
  cloudCenter: [number, number, number];
  answer: Float32Array;
  grid: Float32Array;
  /** Normalised (width 1), placed every frame onto the email slot. */
  contact: Float32Array;
  /** Normalised (width 1), placed every frame onto the portrait slot. */
  portrait: Float32Array;
  rand: Float32Array;
  /** Per particle: pipeline highlight (0/1), chunk index, topic cluster. */
  meta: Float32Array;
  /** Query point and the retrieved chunk centres, relative to cloudCenter. */
  query: [number, number, number];
  neighbours: [number, number, number][];
  /** Embedding cloud, relative to its centre: one point per chunk, six topic clusters. */
  chunkCentres: [number, number, number][];
  chunkTopic: number[];
  topicCentres: [number, number, number][];
  /** Largest distance of any cloud particle from the centre. */
  cloudRadius: number;
  /** Hero text fragments: centre, depth and particle count, for the search lens. */
  fragments: { x: number; y: number; z: number; len: number }[];
}

export const TOPICS = 6;
/** Particles per chunk. */
export const CHUNK = 128;

/** Deterministic PRNG so formations are identical across resizes. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rnd: () => number) {
  const u = Math.max(rnd(), 1e-6);
  const v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Where the pipeline visual sits: right column on landscape, upper half on portrait. */
export function pipelineAnchor(view: View) {
  if (view.portrait) {
    return { x: 0, y: view.h * 0.2, size: Math.min(view.w * 0.92, view.h * 0.42) };
  }
  return { x: view.w * 0.2, y: -view.h * 0.02, size: Math.min(view.w * 0.5, view.h * 0.78) };
}

export function buildFormations(
  count: number,
  view: View,
  text: { answer: Float32Array | null; contact: Float32Array | null; portrait: Float32Array | null }
): Formations {
  const rnd = mulberry32(20261223);
  const anchor = pipelineAnchor(view);
  const A = anchor.size;

  const scatter = new Float32Array(count * 3);
  const pages = new Float32Array(count * 3);
  const chunks = new Float32Array(count * 3);
  const cloud = new Float32Array(count * 3);
  const answer = new Float32Array(count * 3);
  const grid = new Float32Array(count * 3);
  const contact = new Float32Array(count * 3);
  const portrait = new Float32Array(count * 3);
  const rand = new Float32Array(count * 4);
  const meta = new Float32Array(count * 3);
  const fragments: Formations["fragments"] = [];

  for (let i = 0; i < count * 4; i++) rand[i] = rnd();

  /* 0. Scatter: thousands of short text fragments drifting across the hero. */
  {
    let i = 0;
    const step = 0.05;
    while (i < count) {
      const len = 5 + Math.floor(rnd() * 12);
      // Denser toward the right on landscape, so the name and copy stay clear.
      const bias = view.portrait ? rnd() : Math.pow(rnd(), 0.55);
      const cx = (bias - 0.5) * view.w * 1.1;
      const cy = (rnd() - 0.5) * view.h * 1.1;
      const cz = -4 + rnd() * 4.5;
      fragments.push({ x: cx, y: cy, z: cz, len: Math.min(len, count - i) });
      for (let k = 0; k < len && i < count; k++, i++) {
        scatter[i * 3] = cx + (k - len / 2) * step;
        scatter[i * 3 + 1] = cy;
        scatter[i * 3 + 2] = cz;
      }
    }
  }

  /* 1. Pages: a fanned stack of documents, each a column of text lines. */
  const PAGES = 10;
  const perPage = Math.ceil(count / PAGES);
  {
    const pw = A * 0.42;
    const ph = pw * 1.38;
    const LINES = 26;
    const perLine = Math.ceil(perPage / LINES);
    for (let p = 0; p < PAGES; p++) {
      const off = p - (PAGES - 1) / 2;
      const ox = anchor.x + off * pw * 0.16;
      const oy = anchor.y - off * pw * 0.045;
      const oz = off * 0.06;
      const rot = off * 0.045;
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      let paragraphLeft = 4 + Math.floor(rnd() * 4);
      for (let l = 0; l < LINES; l++) {
        paragraphLeft--;
        const endOfParagraph = paragraphLeft <= 0;
        const frac = endOfParagraph ? 0.3 + rnd() * 0.3 : 0.82 + rnd() * 0.18;
        if (endOfParagraph) paragraphLeft = 4 + Math.floor(rnd() * 4);
        const ly = ph * 0.42 - (l / (LINES - 1)) * ph * 0.84;
        for (let k = 0; k < perLine; k++) {
          const i = p * perPage + l * perLine + k;
          if (i >= count || i >= (p + 1) * perPage) break;
          const lx = -pw * 0.42 + (k / (perLine - 1)) * pw * 0.84 * frac;
          pages[i * 3] = ox + lx * cos - ly * sin;
          pages[i * 3 + 1] = oy + lx * sin + ly * cos;
          pages[i * 3 + 2] = oz;
        }
      }
    }
    // Any particles past the last full page sit on the top page.
    for (let i = PAGES * perPage; i < count; i++) {
      pages[i * 3] = anchor.x;
      pages[i * 3 + 1] = anchor.y;
    }
  }

  /* 2. Chunks: the same text cut into blocks and laid out in a grid. */
  const C = CHUNK;
  const K = Math.ceil(count / C);
  {
    const cols = view.portrait ? 8 : 12;
    const rows = Math.ceil(K / cols);
    const gw = A * 1.12;
    const cell = gw / cols;
    const bw = cell * 0.82;
    const bh = bw * 0.36;
    const gh = rows * bh * 1.9;
    const LINES = 3;
    const perLine = Math.ceil(C / LINES);
    for (let k = 0; k < K; k++) {
      const col = k % cols;
      const row = Math.floor(k / cols);
      const cx = anchor.x - gw / 2 + cell * (col + 0.5);
      const cy = anchor.y + gh / 2 - row * bh * 1.9 - bh / 2;
      for (let j = 0; j < C; j++) {
        const i = k * C + j;
        if (i >= count) break;
        const line = Math.floor(j / perLine);
        const pos = j % perLine;
        const frac = line === LINES - 1 ? 0.6 : 1;
        chunks[i * 3] = cx - bw / 2 + (pos / (perLine - 1)) * bw * frac;
        chunks[i * 3 + 1] = cy + bh / 2 - (line / (LINES - 1)) * bh;
        chunks[i * 3 + 2] = 0;
      }
    }
  }

  /* 3. Cloud: each chunk collapses to one point in a clustered embedding space. */
  const topicCentres: [number, number, number][] = [];
  const R = A * 0.3;
  for (let t = 0; t < TOPICS; t++) {
    const y = 1 - ((t + 0.5) / TOPICS) * 2;
    const r = Math.sqrt(1 - y * y);
    const phi = t * 2.399963;
    topicCentres.push([Math.cos(phi) * r * R, y * R * 0.8, Math.sin(phi) * r * R]);
  }
  const chunkCentres: [number, number, number][] = [];
  const chunkTopic: number[] = [];
  for (let k = 0; k < K; k++) {
    const t = rnd() < 0.12 ? Math.floor(rnd() * TOPICS) : Math.floor((k / K) * TOPICS);
    chunkTopic.push(t);
    const c = topicCentres[t];
    const s = A * 0.065;
    chunkCentres.push([c[0] + gaussian(rnd) * s, c[1] + gaussian(rnd) * s, c[2] + gaussian(rnd) * s]);
  }
  let cloudRadius = 0;
  {
    const s = A * 0.009;
    for (let i = 0; i < count; i++) {
      const k = Math.min(K - 1, Math.floor(i / C));
      const c = chunkCentres[k];
      const x = c[0] + gaussian(rnd) * s;
      const y = c[1] + gaussian(rnd) * s;
      const z = c[2] + gaussian(rnd) * s;
      cloud[i * 3] = x;
      cloud[i * 3 + 1] = y;
      cloud[i * 3 + 2] = z;
      cloudRadius = Math.max(cloudRadius, Math.hypot(x, y, z));
      meta[i * 3 + 1] = k;
      meta[i * 3 + 2] = chunkTopic[k];
    }
  }

  /* 4. Retrieve: same positions; the chunks nearest the query light up. */
  const q = topicCentres[2];
  const query: [number, number, number] = [q[0] + A * 0.16, q[1] + A * 0.12, q[2] + A * 0.04];
  const ranked = chunkCentres
    .map((c, k) => ({ k, d: Math.hypot(c[0] - query[0], c[1] - query[1], c[2] - query[2]) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 8);
  const neighbours = ranked.map((r) => chunkCentres[r.k]);
  ranked.forEach(({ k }) => {
    for (let j = 0; j < C; j++) {
      const i = k * C + j;
      if (i < count) meta[i * 3] = 1;
    }
  });

  /* 5. Answer: the particles spell the result. */
  placeText(answer, text.answer, count, rnd, {
    cx: anchor.x,
    cy: anchor.y,
    width: A * 0.95,
  });

  /* 6. Grid: a blueprint grid of small crosses behind the rest of the page. */
  {
    const spacing = 30 / view.pxPerUnit;
    const cols = Math.ceil(view.w / spacing) + 1;
    const rows = Math.ceil(view.h / spacing) + 1;
    const cells = cols * rows;
    const arm = 3.5 / view.pxPerUnit;
    const shape: [number, number][] = [
      [0, 0], [arm, 0], [-arm, 0], [0, arm], [0, -arm],
      [arm * 2, 0], [-arm * 2, 0], [0, arm * 2], [0, -arm * 2],
    ];
    const x0 = -((cols - 1) * spacing) / 2;
    const y0 = -((rows - 1) * spacing) / 2;
    for (let i = 0; i < count; i++) {
      const cell = i % cells;
      const part = Math.floor(i / cells) % shape.length;
      const gx = x0 + (cell % cols) * spacing;
      const gy = y0 + Math.floor(cell / cols) * spacing;
      grid[i * 3] = gx + shape[part][0];
      grid[i * 3 + 1] = gy + shape[part][1];
      grid[i * 3 + 2] = 0;
    }
  }

  /* 7. Contact: normalised text, positioned on the email slot each frame. */
  placeText(contact, text.contact, count, rnd, { cx: 0, cy: 0, width: 1 });

  /* 9. Portrait: stippled photo, positioned on its slot each frame. One point each. */
  if (text.portrait && text.portrait.length >= count * 2) {
    for (let i = 0; i < count; i++) {
      portrait[i * 3] = text.portrait[i * 2];
      portrait[i * 3 + 1] = text.portrait[i * 2 + 1];
      portrait[i * 3 + 2] = (rnd() - 0.5) * 0.02;
    }
  } else {
    portrait.set(grid);
  }

  return {
    scatter,
    pages,
    chunks,
    cloud,
    cloudCenter: [anchor.x, anchor.y, 0],
    answer,
    grid,
    contact,
    portrait,
    rand,
    meta,
    query,
    neighbours,
    chunkCentres,
    chunkTopic,
    topicCentres,
    cloudRadius,
    fragments,
  };
}

/** Text points arrive normalised to width 1, centred. Scale them into place. */
function placeText(
  out: Float32Array,
  pts: Float32Array | null,
  count: number,
  rnd: () => number,
  { cx, cy, width }: { cx: number; cy: number; width: number }
) {
  if (!pts || pts.length < 2) {
    for (let i = 0; i < count; i++) {
      out[i * 3] = cx + (rnd() - 0.5) * width;
      out[i * 3 + 1] = cy + (rnd() - 0.5) * width * 0.2;
      out[i * 3 + 2] = 0;
    }
    return;
  }
  const n = pts.length / 2;
  for (let i = 0; i < count; i++) {
    const j = Math.floor(rnd() * n);
    out[i * 3] = cx + pts[j * 2] * width;
    out[i * 3 + 1] = cy + pts[j * 2 + 1] * width;
    out[i * 3 + 2] = (rnd() - 0.5) * 0.02;
  }
}

/**
 * Rasterise text on a 2D canvas and return the filled pixels as points,
 * normalised so the text block is 1 unit wide and centred on the origin.
 */
export function sampleText(lines: string[], fontFamily: string, weight = 700): Float32Array {
  const W = 1400;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return new Float32Array();

  let size = 220;
  const font = (s: number) => `${weight} ${s}px ${fontFamily}`;
  ctx.font = font(size);
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  size = Math.floor(size * Math.min(1, (W * 0.94) / widest));
  const lineH = size * 1.0;
  const H = Math.ceil(lineH * lines.length + size * 0.4);
  canvas.width = W;
  canvas.height = H;
  ctx.font = font(size);
  ctx.fillStyle = "#000";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((l, i) => ctx.fillText(l, W / 2, size * 0.2 + lineH * (i + 0.5)));

  const data = ctx.getImageData(0, 0, W, H).data;
  const step = 3;
  const raw: number[] = [];
  let minX = W;
  let maxX = 0;
  let minY = H;
  let maxY = 0;
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      if (data[(y * W + x) * 4 + 3] > 128) {
        raw.push(x, y);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const tw = Math.max(1, maxX - minX);
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;
  const out = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i += 2) {
    out[i] = (raw[i] - midX) / tw;
    out[i + 1] = -(raw[i + 1] - midY) / tw;
  }
  return out;
}

/**
 * Stipple a photo: one point per particle, placed where the image is dark, so
 * density follows tone. Normalised like sampleText (width 1, centred). The edges
 * fade out so the photo's background never draws a hard frame.
 */
export function samplePortrait(img: HTMLImageElement, count: number, seed = 7): Float32Array {
  const W = 220;
  const H = Math.max(1, Math.round((W * img.naturalHeight) / Math.max(1, img.naturalWidth)));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return new Float32Array();
  ctx.drawImage(img, 0, 0, W, H);
  const data = ctx.getImageData(0, 0, W, H).data;

  const weights = new Float32Array(W * H);
  let total = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4;
      const lum = (0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2]) / 255;
      const alpha = data[o + 3] / 255;
      // Soft oval vignette so a plain background drops away.
      const dx = (x / W - 0.5) / 0.5;
      const dy = (y / H - 0.5) / 0.5;
      const edge = 1 - smooth01(0.72, 1, Math.hypot(dx, dy * 0.92));
      // Light tones (a wall, a sky) drop out entirely; shadows carry the most points.
      const w = Math.pow(smooth01(0.12, 1, 1 - lum), 1.4) * alpha * edge;
      weights[y * W + x] = w;
      total += w;
    }
  }
  if (total <= 0) return new Float32Array();

  const cdf = new Float32Array(W * H);
  let acc = 0;
  for (let i = 0; i < cdf.length; i++) {
    acc += weights[i] / total;
    cdf[i] = acc;
  }
  const rnd = mulberry32(seed);
  const out = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const r = rnd();
    let lo = 0;
    let hi = cdf.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    const x = (lo % W) + rnd();
    const y = Math.floor(lo / W) + rnd();
    out[i * 2] = x / W - 0.5;
    out[i * 2 + 1] = -(y - H / 2) / W;
  }
  return out;
}

function smooth01(a: number, b: number, v: number) {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
