import { useEffect, useRef, useState } from "react";
import { gsap } from "../lib/gsap";
import { prefersReducedMotion } from "../lib/env";
import { fireBurst } from "../lib/intro";

/*
  First visit only, under two seconds, never blocking: the page is already rendered
  underneath. A query types itself, then the overlay closes into the point where the
  particles burst out. Any key, click, scroll or touch skips it.
*/

const QUERY = "who is vedant rajput?";

const shouldPlay = () => {
  if (prefersReducedMotion()) return false;
  try {
    return !sessionStorage.getItem("intro-seen");
  } catch {
    return false;
  }
};

const Intro = () => {
  const [show, setShow] = useState(shouldPlay);
  const rootRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!show) {
      fireBurst();
      return;
    }
    const root = rootRef.current;
    const text = textRef.current;
    if (!root || !text) return;
    try {
      sessionStorage.setItem("intro-seen", "1");
    } catch {
      /* private mode: the intro just plays again next time */
    }

    const typed = { n: 0 };
    const tl = gsap.timeline({
      onComplete: () => setShow(false),
    });
    tl.to(typed, {
      n: QUERY.length,
      duration: QUERY.length * 0.04,
      ease: "none",
      delay: 0.2,
      onUpdate: () => {
        text.textContent = QUERY.slice(0, Math.round(typed.n));
      },
    })
      .to({}, { duration: 0.25 })
      .call(fireBurst)
      .to(root, { clipPath: "circle(0% at 50% 50%)", duration: 0.8, ease: "inOut" }, "<");

    const skip = () => {
      fireBurst();
      tl.progress(1);
    };
    const events = ["keydown", "pointerdown", "wheel", "touchstart"] as const;
    events.forEach((ev) => window.addEventListener(ev, skip, { passive: true, once: true }));

    return () => {
      tl.kill();
      events.forEach((ev) => window.removeEventListener(ev, skip));
    };
  }, [show]);

  if (!show) return null;

  return (
    <div className="intro" ref={rootRef} aria-hidden="true">
      <div className="intro-box">
        <span className="intro-prompt mono">search</span>
        <span className="intro-query">
          <span ref={textRef} />
          <span className="intro-caret" />
        </span>
      </div>
      <p className="intro-skip mono">press any key to skip</p>
    </div>
  );
};

export default Intro;
