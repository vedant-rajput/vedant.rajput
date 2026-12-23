import { useEffect, useRef } from "react";
import { gsap } from "../lib/gsap";
import { clamp, fontsReady, hasFinePointer, prefersReducedMotion } from "../lib/env";
import { onBurst } from "../lib/intro";
import { ParticleField } from "../gl/ParticleField";
import { EMAIL } from "../data/constants";

/*
  Fixed layers behind the page: the ink layer (a circle wipe clipped to the current
  dark zone) and the particle canvas. One ticker reads section positions and drives
  both, so the particles, the ink and the nav colour always agree.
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

const Backdrop = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rectRef = useRef<HTMLDivElement>(null);
  const circleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const rectEl = rectRef.current;
    const circleEl = circleRef.current;
    if (!canvas || !rectEl || !circleEl) return;

    const reduced = prefersReducedMotion();
    let field: ParticleField | null = null;
    try {
      field = new ParticleField(canvas, pickCount(), reduced);
      document.documentElement.classList.remove("no-gl");
    } catch {
      document.documentElement.classList.add("no-gl");
    }

    let disposed = false;
    fontsReady().then(() => {
      if (disposed || !field) return;
      const portrait = window.innerHeight > window.innerWidth;
      const [user, domain] = EMAIL.split("@");
      field.loadText(portrait ? [user, `@${domain}`] : [EMAIL]);
    });

    const intro = { v: reduced ? 1 : 0 };
    const offBurst = onBurst(() => {
      if (reduced) return;
      gsap.to(intro, { v: 1, duration: 1.8, ease: "out" });
    });

    const mouse = { x: -9999, y: -9999, active: false };
    const fine = hasFinePointer();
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

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => field?.resize(), 150);
    };
    window.addEventListener("resize", onResize);

    const pipeline = document.getElementById("pipeline");
    const afterPipeline = document.getElementById("work");
    const contact = document.getElementById("contact");
    const slot = document.getElementById("email-slot");
    const zones = Array.from(document.querySelectorAll<HTMLElement>("[data-ink-zone]"));
    const nav = document.querySelector<HTMLElement>(".nav");
    let navTheme = "";
    let navScrolled = "-";
    let lastClip = "";

    const tick = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      /* Stage: hero scatter, pipeline 0→5, then grid, then the email. */
      let stage = 0;
      if (pipeline && afterPipeline && contact) {
        const pr = pipeline.getBoundingClientRect();
        const ar = afterPipeline.getBoundingClientRect();
        const cr = contact.getBoundingClientRect();
        if (cr.top < vh) {
          stage = 6 + clamp((vh - cr.top) / Math.max(1, Math.min(cr.height, vh) * 0.8));
        } else if (pr.bottom <= vh + 1) {
          stage = 5 + clamp((vh - ar.top) / (vh * 0.8));
        } else if (pr.top <= 0) {
          const raw = clamp(-pr.top / Math.max(1, pr.height - vh)) * 5;
          stage = reduced ? Math.min(5, Math.round(raw)) : plateau(raw);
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

      field?.render({
        stage,
        intro: intro.v,
        inkRect,
        inkCircle,
        slot: slot ? slot.getBoundingClientRect() : null,
        mouse,
      });
    };

    gsap.ticker.add(tick);
    return () => {
      disposed = true;
      gsap.ticker.remove(tick);
      offBurst();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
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
    </>
  );
};

export default Backdrop;
