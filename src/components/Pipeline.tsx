import { useLayoutEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "../lib/gsap";
import { prefersReducedMotion } from "../lib/env";
import { PIPELINE_STAGES } from "../data/content";
import { trackEvent } from "../lib/track";
import Fn from "./Fn";

/*
  Sticky for four and a half screens. The particle field behind it (Backdrop) reads
  the same scroll progress, so the stage named here is the formation on screen.
  Each stage name is a button that scrolls straight to it.
*/

/** Scroll position at which stage i is fully formed (see plateau in Backdrop). */
const stageTop = (root: HTMLElement, i: number) => {
  const top = root.getBoundingClientRect().top + window.scrollY;
  return top + ((i + 0.85) / 5) * (root.offsetHeight - window.innerHeight);
};

const jumpTo = (i: number) => {
  const root = document.getElementById("pipeline");
  if (!root) return;
  window.scrollTo({ top: stageTop(root, i), behavior: prefersReducedMotion() ? "auto" : "smooth" });
};
const Pipeline = () => {
  const rootRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const bar = barRef.current;
    if (!root || !bar) return;
    const reduced = prefersReducedMotion();
    const stages = Array.from(root.querySelectorAll<HTMLElement>(".stage"));
    const copies = Array.from(root.querySelectorAll<HTMLElement>(".stage-copy > p"));
    let active = -1;

    const setActive = (i: number) => {
      if (i === active) return;
      active = i;
      stages.forEach((el, k) => el.classList.toggle("is-active", k === i));
      copies.forEach((el, k) => el.classList.toggle("is-active", k === i));
      const label = stages[i]?.querySelector<HTMLElement>(".stage-name");
      if (label && !reduced) {
        gsap.to(label, {
          duration: 0.6,
          scrambleText: { text: PIPELINE_STAGES[i].name, chars: "lowerCase", speed: 0.6 },
        });
      }
    };
    setActive(0);

    const st = ScrollTrigger.create({
      trigger: root,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        setActive(Math.min(4, Math.floor(self.progress * 5)));
        if (self.progress > 0.97) trackEvent("pipeline_completed", undefined, true);
      },
    });
    const progress = gsap.fromTo(
      bar,
      { scaleX: 0 },
      {
        scaleX: 1,
        ease: "none",
        scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub: true },
      }
    );

    return () => {
      st.kill();
      progress.scrollTrigger?.kill();
      progress.kill();
    };
  }, []);

  return (
    <section id="pipeline" className="pipeline" ref={rootRef} aria-labelledby="pipeline-title">
      <div className="pipeline-sticky">
        <div className="wrap pipeline-grid">
          <div className="pipeline-text">
            <h2 id="pipeline-title" className="h2" data-reveal>
              How a question gets answered
            </h2>
            <p className="body pipeline-sub">
              The retrieval pipeline behind Proton Ventures' first AI system, which I built.
              <Fn n={1} /> Drawn as an illustration, not with Proton data.
            </p>
            <ol className="stages">
              {PIPELINE_STAGES.map((s, i) => (
                <li className="stage" key={s.name}>
                  <button type="button" className="stage-btn" onClick={() => jumpTo(i)} aria-label={`Go to stage ${i + 1}, ${s.name}`}>
                    <span className="stage-n mono">{String(i + 1).padStart(2, "0")}</span>
                    <span className="stage-name mono">{s.name}</span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="stage-copy">
              {PIPELINE_STAGES.map((s) => (
                <p className="lede" key={s.name}>
                  {s.copy}
                </p>
              ))}
            </div>
          </div>
        </div>
        <div className="wrap pipeline-progress-wrap" aria-hidden="true">
          <div className="pipeline-progress">
            <span ref={barRef} />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Pipeline;
