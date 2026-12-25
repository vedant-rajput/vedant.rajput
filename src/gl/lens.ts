/*
  Hero search lens. Each scattered fragment in the hero stands for a piece of a
  document; under the cursor it gives way to the words it stands for. The particle
  shader fades the fragments inside the same radius, so the two never overlap.
  Drawn on a 2D canvas only when the pointer moves, and only the words in reach.
*/

/* Document kinds and tags from the case study. Labels, not Proton content. */
const WORDS = [
  "P&ID",
  "datasheet",
  "FEED study",
  "pre-FEED report",
  "scanned record",
  "techno-economic model",
  "vessel V-101",
  "pump P-103",
  "flow controller FIC-102",
  "heat exchanger E-105",
  "relief valve PSV-106",
  "temperature transmitter TT-104",
];

export const LENS_RADIUS = 130;
const CHAR = 0.6; // JetBrains Mono advance, as a fraction of font size

interface Word {
  x: number;
  y: number;
  size: number;
  text: string;
  w: number;
}

export class Lens {
  private ctx: CanvasRenderingContext2D | null;
  private words: Word[] = [];
  private lastKey = "";

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d");
  }

  /** Give each on-screen fragment a word of about its length. */
  layout(frags: { x: number; y: number; w: number; scale: number }[]) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(vw * dpr);
    this.canvas.height = Math.round(vh * dpr);
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.lastKey = "";

    const cell = 40;
    const grid = new Map<string, Word[]>();
    const overlaps = (b: Word) => {
      const x0 = Math.floor((b.x - b.w / 2) / cell);
      const x1 = Math.floor((b.x + b.w / 2) / cell);
      const y0 = Math.floor((b.y - b.size) / cell);
      const y1 = Math.floor((b.y + b.size) / cell);
      for (let gx = x0; gx <= x1; gx++) {
        for (let gy = y0; gy <= y1; gy++) {
          for (const o of grid.get(`${gx},${gy}`) ?? []) {
            if (Math.abs(o.x - b.x) < (o.w + b.w) / 2 + 6 && Math.abs(o.y - b.y) < (o.size + b.size) / 2 + 3) return true;
          }
        }
      }
      return false;
    };
    const add = (b: Word) => {
      const x0 = Math.floor((b.x - b.w / 2) / cell);
      const x1 = Math.floor((b.x + b.w / 2) / cell);
      const gy = Math.floor(b.y / cell);
      for (let gx = x0; gx <= x1; gx++) {
        const k = `${gx},${gy}`;
        const list = grid.get(k) ?? [];
        list.push(b);
        grid.set(k, list);
      }
    };

    this.words = [];
    frags.forEach((f, i) => {
      if (f.x < -80 || f.x > vw + 80 || f.y < -20 || f.y > vh + 20 || f.w < 14) return;
      // Any word that fits the fragment roughly, chosen by a hash so neighbours differ.
      const target = f.w / (CHAR * 12);
      const fits = WORDS.filter((wd) => wd.length <= target * 2.2 + 3);
      const pool = fits.length ? fits : WORDS.slice(0, 2);
      const pick = pool[hash(i) % pool.length];
      const size = Math.max(9, Math.min(13, f.w / (pick.length * CHAR)));
      const word: Word = { x: f.x, y: f.y, size, text: pick, w: pick.length * CHAR * size };
      if (overlaps(word)) return;
      add(word);
      this.words.push(word);
    });
  }

  draw(mx: number, my: number, strength: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const key = strength < 0.01 ? "off" : `${Math.round(mx)},${Math.round(my)},${strength.toFixed(2)}`;
    if (key === this.lastKey) return;
    this.lastKey = key;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (strength < 0.01) return;

    const R = LENS_RADIUS;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const w of this.words) {
      const d = Math.hypot(w.x - mx, w.y - my);
      if (d > R) continue;
      const a = strength * (1 - smooth(R * 0.45, R, d));
      if (a < 0.02) continue;
      ctx.font = `500 ${w.size.toFixed(1)}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.fillStyle = `rgba(20, 20, 20, ${(a * 0.88).toFixed(3)})`;
      ctx.fillText(w.text, w.x, w.y);
    }
  }
}

function hash(i: number) {
  let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

function smooth(a: number, b: number, v: number) {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
