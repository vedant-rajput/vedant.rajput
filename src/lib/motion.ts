import { gsap, ScrollTrigger, SplitText } from "./gsap";
import { trackEvent } from "./track";
import { hasFinePointer, prefersReducedMotion } from "./env";

/**
 * Line-mask reveals for anything marked data-reveal. Each fires once: re-animating
 * text the reader has already seen is an interface fighting its reader.
 * autoSplit re-splits on resize and font load, which also fixes the old bug where a
 * resize left copy invisible.
 */
export function initReveals(root: ParentNode = document) {
  if (prefersReducedMotion()) return () => undefined;
  const splits: SplitText[] = [];

  root.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
    const split = SplitText.create(el, {
      type: "lines",
      mask: "lines",
      linesClass: "line",
      autoSplit: true,
      onSplit(self) {
        if (el.dataset.revealed) return;
        return gsap.from(self.lines, {
          yPercent: 130,
          duration: 1.1,
          ease: "out",
          stagger: 0.06,
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true,
          },
          onComplete: () => {
            el.dataset.revealed = "1";
          },
        });
      },
    });
    splits.push(split);
  });

  return () => splits.forEach((s) => s.revert());
}

/** Fade-and-rise for groups marked data-stagger (children enter 60ms apart, once). */
export function initStaggers(root: ParentNode = document) {
  if (prefersReducedMotion()) return () => undefined;
  const tweens: gsap.core.Tween[] = [];
  root.querySelectorAll<HTMLElement>("[data-stagger]").forEach((group) => {
    tweens.push(
      gsap.from(group.children, {
        opacity: 0,
        y: 24,
        duration: 0.9,
        ease: "out",
        stagger: 0.06,
        scrollTrigger: { trigger: group, start: "top 85%", once: true },
      })
    );
  });
  return () => tweens.forEach((t) => t.scrollTrigger?.kill());
}

/** Magnetic buttons: a short pull toward the pointer, a soft settle on leave. */
export function initMagnetic(root: ParentNode = document) {
  if (!hasFinePointer() || prefersReducedMotion()) return () => undefined;
  const cleanups: (() => void)[] = [];

  root.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((el) => {
    const toX = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3.out" });
    const toY = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3.out" });
    const strength = Number(el.dataset.magnetic) || 0.3;

    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      toX((e.clientX - (r.left + r.width / 2)) * strength);
      toY((e.clientY - (r.top + r.height / 2)) * strength);
    };
    const leave = () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: "back.out(1.4)" });
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    cleanups.push(() => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    });
  });

  return () => cleanups.forEach((c) => c());
}

/** Elements marked data-skew lean slightly with scroll speed, then settle. */
export function initVelocitySkew(root: ParentNode = document) {
  if (prefersReducedMotion()) return () => undefined;
  const els = Array.from(root.querySelectorAll<HTMLElement>("[data-skew]"));
  if (!els.length) return () => undefined;
  const setters = els.map((el) =>
    gsap.quickTo(el, "skewY", { duration: 0.6, ease: "power3.out" })
  );
  const st = ScrollTrigger.create({
    onUpdate(self) {
      const skew = gsap.utils.clamp(-3, 3, self.getVelocity() / -400);
      setters.forEach((set) => set(skew));
    },
  });
  return () => st.kill();
}

/**
 * Variable-font proximity: each character's weight drops as the pointer nears it.
 * Characters are fixed-width boxes (measured at rest) so changing weight never
 * reflows the line.
 */
export function attachWeightField(
  container: HTMLElement,
  { rest = 720, near = 260, radius = 260 } = {}
) {
  if (!hasFinePointer() || prefersReducedMotion()) return () => undefined;
  const chars = Array.from(container.querySelectorAll<HTMLElement>("[data-char]"));
  if (!chars.length) return () => undefined;

  const lock = () => {
    chars.forEach((c) => {
      c.style.width = "";
    });
    chars.forEach((c) => {
      c.style.width = `${c.getBoundingClientRect().width}px`;
    });
  };
  lock();

  const setters = chars.map((c) =>
    gsap.quickTo(c, "--wght", { duration: 0.45, ease: "power3.out" })
  );

  let frame = 0;
  let px = 0;
  let py = 0;
  const update = () => {
    frame = 0;
    chars.forEach((c, i) => {
      const r = c.getBoundingClientRect();
      const d = Math.hypot(px - (r.left + r.width / 2), py - (r.top + r.height / 2));
      const t = Math.max(0, 1 - d / radius);
      const eased = t * t * (3 - 2 * t);
      setters[i](rest - (rest - near) * eased);
    });
  };
  const move = (e: PointerEvent) => {
    px = e.clientX;
    py = e.clientY;
    if (!frame) frame = requestAnimationFrame(update);
  };
  const leave = () => setters.forEach((set) => set(rest));
  const onResize = () => lock();

  window.addEventListener("pointermove", move, { passive: true });
  document.addEventListener("pointerleave", leave);
  window.addEventListener("resize", onResize);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("pointermove", move);
    document.removeEventListener("pointerleave", leave);
    window.removeEventListener("resize", onResize);
  };
}

/** Copy the email address and confirm on the button itself. */
export async function copyText(text: string, labelEl: HTMLElement, done = "Copied") {
  const original = labelEl.dataset.label ?? labelEl.textContent ?? "";
  labelEl.dataset.label = original;
  try {
    await navigator.clipboard.writeText(text);
    trackEvent("email_copied");
  } catch {
    window.location.href = `mailto:${text}`;
    return;
  }
  if (prefersReducedMotion()) {
    labelEl.textContent = done;
  } else {
    gsap.to(labelEl, {
      duration: 0.5,
      scrambleText: { text: done, chars: "lowerCase", speed: 0.8 },
    });
  }
  window.setTimeout(() => {
    labelEl.textContent = original;
  }, 1800);
}
