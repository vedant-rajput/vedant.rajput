import { useEffect, useRef } from "react";
import { gsap } from "../lib/gsap";
import { clamp, fontsReady, hasFinePointer, prefersReducedMotion } from "../lib/env";
import { onBurst } from "../lib/intro";
import { onAsk, type AskHit } from "../lib/ask";
import { F, ParticleField } from "../gl/ParticleField";
import { samplePortrait } from "../gl/formations";
import { Lens } from "../gl/lens";
import { EMAIL } from "../data/constants";
import { PORTRAIT_URL } from "../data/media";
import { ARCHIVE_LABELS, PASSAGES, TOPIC_LABELS } from "../data/corpus";

/*
  Fixed layers behind the page: the ink layer (a circle wipe clipped to the current
  dark zone), the particle canvas and the hero lens. One ticker reads section
  positions and drives all of them, so the particles, the ink and the nav colour
  always agree.
*/

const pickCount = () => {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const weak = (navigator.hardwareConcurrency || 8) <= 4;
  return small ? 7000 : weak ? 10000 : 16000;
};

/** Hold each pipeline formation for a while before moving to the next. */
const plateau = (raw: number) => {
  const i = Math.floor(raw);
  const f = raw - i;
  const t = clamp((f - 0.15) / 0.6);
  return Math.min(5, i + t * t * (3 - 2 * t));
};

const passagesPerTopic = TOPIC_LABELS.map((_, t) => PASSAGES.filter((p) => p.topic === t).length);

/** Start work after the first paint, when the browser has a moment. */
const whenIdle = (cb: () => void) => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) {
    const id = w.requestIdleCallback(cb, { timeout: 700 });
    return () => (window as unknown as { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(id);
  }
  const id = window.setTimeout(cb, 120);
  return () => window.clearTimeout(id);
};

const Backdrop = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lensRef = useRef<HTMLCanvasElement>(null);
  const rectRef = useRef<HTMLDivElement>(null);
  const circleRef = useRef<HTMLDivElement>(null);
  const hitRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const lensCanvas = lensRef.current;
    const rectEl = rectRef.current;
    const circleEl = circleRef.current;
    const hit = hitRef.current;
    const label = labelRef.current;
    if (!canvas || !lensCanvas || !rectEl || !circleEl || !hit || !label) return;

    const reduced = prefersReducedMotion();
    const fine = hasFinePointer();
    let field: ParticleField | null = null;
    let lens: Lens | null = null;
    let disposed = false;
    let hasPortrait = false;
    const cleanups: (() => void)[] = [];

    const intro = { v: reduced ? 1 : 0 };
    const mouse = { x: -9999, y: -9999, active: false };
    let overHit = false;
    let dragging = false;
    let lastDrag = { x: 0, y: 0 };
    let lensStrength = 0;

    /* Search results light the chunks their passages live in. */
    const applyAsk = (hits: AskHit[], focus: number | null) => {
      if (!field) return;
      const byTopic = field.chunksByTopic();
      const lit = new Map<number, number>();
      const lineTo: number[] = [];
      hits.forEach((h, rank) => {
        const chunks = byTopic[h.topic];
        const n = passagesPerTopic[h.topic] || 1;
        if (!chunks.length) return;
        const own =
          chunks.length >= n ? chunks.filter((_, i) => i % n === h.index % n) : [chunks[h.index % chunks.length]];
        const v = focus === null ? 0.45 + 0.55 * h.norm : focus === rank ? 1 : 0.3;
        own.forEach((k) => lit.set(k, Math.max(lit.get(k) ?? 0, v)));
        lineTo.push(...own.slice(0, rank === 0 ? 4 : 2));
      });
      field.setSearch(lit, lineTo);
    };

    const start = () => {
      if (disposed) return;
      try {
        field = new ParticleField(canvas, pickCount(), reduced);
        document.documentElement.classList.remove("no-gl");
      } catch {
        document.documentElement.classList.add("no-gl");
        return;
      }
      if (fine) {
        lens = new Lens(lensCanvas);
      }

      fontsReady().then(() => {
        if (disposed || !field) return;
        const portrait = window.innerHeight > window.innerWidth;
        const [user, domain] = EMAIL.split("@");
        field.loadText(portrait ? [user, `@${domain}`] : [EMAIL]);
        lens?.layout(field.screenFragments());
      });

      if (PORTRAIT_URL) {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          if (disposed || !field) return;
          const pts = samplePortrait(img, field.count);
          if (pts.length) {
            field.setPortrait(pts);
            hasPortrait = true;
          }
        };
        img.src = PORTRAIT_URL;
      }

      cleanups.push(
        onBurst(() => {
          if (reduced) return;
          gsap.to(intro, { v: 1, duration: 1.8, ease: "out" });
        }),
        onAsk(applyAsk)
      );
    };
    cleanups.push(whenIdle(start));

    const onMove = (e: PointerEvent) => {
      if (!fine || e.pointerType !== "mouse") return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    };
    const onLeave = () => {
      mouse.active = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    /* The cloud can be turned by hand, and its clusters named, with a mouse. */
    const hideLabel = () => {
      label.classList.remove("is-visible");
      field?.setHoverTopic(-1);
      hit.dataset.cursor = hit.classList.contains("is-live") ? "drag to turn" : "";
    };
    const onHitDown = (e: PointerEvent) => {
      if (e.button !== 0 || !field) return;
      e.preventDefault();
      hit.setPointerCapture(e.pointerId);
      dragging = true;
      lastDrag = { x: e.clientX, y: e.clientY };
      field.beginDrag();
      hit.classList.add("is-dragging");
      hideLabel();
    };
    const onHitMove = (e: PointerEvent) => {
      overHit = true;
      if (!dragging || !field) return;
      field.drag(e.clientX - lastDrag.x, e.clientY - lastDrag.y);
      lastDrag = { x: e.clientX, y: e.clientY };
    };
    const onHitUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (hit.hasPointerCapture(e.pointerId)) hit.releasePointerCapture(e.pointerId);
      field?.endDrag();
      hit.classList.remove("is-dragging");
    };
    const onHitLeave = () => {
      overHit = false;
      hideLabel();
    };
    hit.addEventListener("pointerdown", onHitDown);
    hit.addEventListener("pointermove", onHitMove);
    hit.addEventListener("pointerup", onHitUp);
    hit.addEventListener("pointercancel", onHitUp);
    hit.addEventListener("pointerleave", onHitLeave);

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        field?.resize();
        if (field) lens?.layout(field.screenFragments());
      }, 150);
    };
    window.addEventListener("resize", onResize);

    const pipeline = document.getElementById("pipeline");
    const ask = document.getElementById("ask");
    const askSlot = document.getElementById("ask-slot");
    const contact = document.getElementById("contact");
    const slot = document.getElementById("email-slot");
    const zones = Array.from(document.querySelectorAll<HTMLElement>("[data-ink-zone]"));
    const nav = document.querySelector<HTMLElement>(".nav");
    let navTheme = "";
    let navScrolled = "-";
    let lastClip = "";
    let lastHit = "";
    let labelKey = "";

    const tick = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const portraitSlot = hasPortrait ? document.getElementById("portrait-slot") : null;

      /*
        Formations by scroll position: hero scatter, the pipeline 0→5, the search
        cloud, then the grid, the portrait in About, and the email at the end.
      */
      let from: number = F.scatter;
      let to: number = F.scatter;
      let t = 0;
      if (pipeline && ask && contact) {
        const pr = pipeline.getBoundingClientRect();
        const ar = ask.getBoundingClientRect();
        const cr = contact.getBoundingClientRect();
        const sr = portraitSlot?.getBoundingClientRect();
        const portraitW = sr
          ? clamp((vh * 0.95 - sr.top) / (vh * 0.55)) * (1 - clamp((vh * 0.35 - sr.bottom) / (vh * 0.35)))
          : 0;
        if (cr.top < vh) {
          from = F.grid;
          to = F.contact;
          t = clamp((vh - cr.top) / Math.max(1, Math.min(cr.height, vh) * 0.8));
        } else if (portraitW > 0) {
          from = F.grid;
          to = F.portrait;
          t = portraitW;
        } else if (ar.top < vh) {
          const out = clamp((vh * 0.6 - ar.bottom) / (vh * 0.5));
          if (out > 0) {
            from = F.ask;
            to = F.grid;
            t = out;
          } else {
            from = F.answer;
            to = F.ask;
            t = clamp((vh - ar.top) / (vh * 0.7));
          }
        } else if (pr.top <= 0) {
          const raw = clamp(-pr.top / Math.max(1, pr.height - vh)) * 5;
          const s = reduced ? Math.min(5, Math.round(raw)) : plateau(raw);
          from = Math.min(5, Math.floor(s));
          to = Math.min(5, from + 1);
          t = s - from;
        }
      }

      /* Ink: a circle that grows from the zone's top edge, clipped to the zone. */
      let inkRect: [number, number, number, number] = [0, 0, 0, 0];
      let inkCircle: [number, number, number] = [vw / 2, vh / 2, 0];
      for (const zone of zones) {
        const zr = zone.getBoundingClientRect();
        if (zr.top >= vh || zr.bottom <= 0) continue;
        const enter = reduced ? 1 : clamp((vh - zr.top) / (vh * 0.75));
        const eased = 1 - Math.pow(1 - enter, 3);
        const cx = vw / 2;
        const cy = zr.top + vh * 0.35;
        // Radius that covers the whole viewport from this centre, however far
        // above the screen the zone's top edge has scrolled.
        const far = Math.hypot(vw / 2, Math.max(Math.abs(cy), Math.abs(vh - cy))) + 2;
        inkRect = [0, Math.max(0, zr.top), vw, Math.min(vh, zr.bottom)];
        inkCircle = [cx, cy, eased * far];
        break;
      }
      const clip = `${inkRect.join()}|${inkCircle.join()}`;
      if (clip !== lastClip) {
        lastClip = clip;
        rectEl.style.clipPath = `inset(${inkRect[1]}px 0 ${vh - inkRect[3]}px 0)`;
        circleEl.style.clipPath = `circle(${inkCircle[2]}px at ${inkCircle[0]}px ${inkCircle[1]}px)`;
      }

      /* The nav flips colour when the ink is behind it. */
      if (nav) {
        const ny = 32;
        const onInk =
          ny >= inkRect[1] &&
          ny <= inkRect[3] &&
          Math.hypot(vw / 2 - inkCircle[0], ny - inkCircle[1]) <= inkCircle[2];
        const theme = onInk ? "ink" : "paper";
        if (theme !== navTheme) {
          navTheme = theme;
          nav.dataset.theme = theme;
        }
        const scrolled = window.scrollY > 8 ? "1" : "";
        if (scrolled !== navScrolled) {
          navScrolled = scrolled;
          nav.dataset.scrolled = scrolled;
        }
      }

      if (!field) return;

      /* Lens: only in the hero, only with a mouse, only once the intro is done. */
      const inHero = from === F.scatter && to === F.scatter;
      const lensTarget = lens && inHero && mouse.active && intro.v > 0.95 && window.scrollY < vh * 0.8 ? 1 : 0;
      lensStrength += (lensTarget - lensStrength) * 0.18;
      if (lensStrength < 0.005) lensStrength = 0;

      field.render({
        from,
        to,
        t,
        intro: intro.v,
        inkRect,
        inkCircle,
        slots: {
          contact: slot ? slot.getBoundingClientRect() : null,
          ask: askSlot ? askSlot.getBoundingClientRect() : null,
          portrait: portraitSlot ? portraitSlot.getBoundingClientRect() : null,
        },
        mouse,
        lens: lensStrength,
      });
      lens?.draw(mouse.x, mouse.y, lensStrength);

      /* Drag target over the cloud, live only while the cloud is formed. */
      const cs = field.getCloudScreen();
      const live = fine && cs.weight > 0.75 && cs.r > 40;
      const key = live ? `${Math.round(cs.x)},${Math.round(cs.y)},${Math.round(cs.r)}` : "off";
      if (key !== lastHit) {
        lastHit = key;
        hit.classList.toggle("is-live", live);
        if (live) {
          if (!labelKey) hit.dataset.cursor = "drag to turn";
          hit.style.transform = `translate(${cs.x - cs.r}px, ${cs.y - cs.r}px)`;
          hit.style.width = hit.style.height = `${cs.r * 2}px`;
        } else {
          if (dragging) {
            dragging = false;
            field.endDrag();
            hit.classList.remove("is-dragging");
          }
          overHit = false;
          hideLabel();
        }
      }

      /* Name the cluster under the pointer. */
      const pick = live && overHit && !dragging ? field.pickTopic(mouse.x, mouse.y) : null;
      if (pick) {
        field.setHoverTopic(pick.topic);
        const k = `${cs.mode}:${pick.topic}`;
        if (k !== labelKey) {
          labelKey = k;
          const name = label.querySelector(".cloud-label-name");
          const note = label.querySelector(".cloud-label-note");
          if (cs.mode === "ask") {
            if (name) name.textContent = TOPIC_LABELS[pick.topic];
            if (note) note.textContent = `${passagesPerTopic[pick.topic]} passages on this page`;
          } else {
            if (name) name.textContent = ARCHIVE_LABELS[pick.topic];
            if (note) note.textContent = "illustration";
          }
          hit.dataset.cursor = "";
        }
        label.style.transform = `translate(${pick.x}px, ${pick.y - 14}px) translate(-50%, -100%)`;
        label.classList.add("is-visible");
      } else if (labelKey) {
        labelKey = "";
        hideLabel();
      }
    };

    gsap.ticker.add(tick);
    return () => {
      disposed = true;
      gsap.ticker.remove(tick);
      cleanups.forEach((c) => c());
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      hit.removeEventListener("pointerdown", onHitDown);
      hit.removeEventListener("pointermove", onHitMove);
      hit.removeEventListener("pointerup", onHitUp);
      hit.removeEventListener("pointercancel", onHitUp);
      hit.removeEventListener("pointerleave", onHitLeave);
      window.removeEventListener("resize", onResize);
      window.clearTimeout(resizeTimer);
      field?.dispose();
    };
  }, []);

  return (
    <>
      <div className="ink-layer" ref={rectRef} aria-hidden="true">
        <div className="ink-layer-fill" ref={circleRef} />
      </div>
      <canvas className="field" ref={canvasRef} aria-hidden="true" />
      <canvas className="lens" ref={lensRef} aria-hidden="true" />
      <div className="cloud-hit" ref={hitRef} aria-hidden="true" data-cursor="" />
      <div className="cloud-label" ref={labelRef} aria-hidden="true">
        <span className="cloud-label-name" />
        <span className="cloud-label-note mono" />
      </div>
    </>
  );
};

export default Backdrop;
