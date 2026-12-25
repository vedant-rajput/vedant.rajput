import { useLayoutEffect, useRef } from "react";
import { gsap } from "../lib/gsap";
import { fontsReady, prefersReducedMotion } from "../lib/env";
import { onBurst } from "../lib/intro";
import { attachWeightField } from "../lib/motion";
import { RESUME_PATH } from "../data/constants";

const Word = ({ text }: { text: string }) => (
  <span className="hero-line" aria-hidden="true">
    {text.split("").map((c, i) => (
      <span className="hero-char" data-char key={i}>
        {c}
      </span>
    ))}
  </span>
);

const Hero = () => {
  const rootRef = useRef<HTMLElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const name = nameRef.current;
    if (!root || !name) return;
    const reduced = prefersReducedMotion();
    const chars = name.querySelectorAll<HTMLElement>("[data-char]");
    const rest = root.querySelectorAll<HTMLElement>("[data-hero-in]");

    const ctx = gsap.context(() => {
      if (!reduced) {
        gsap.set(chars, { yPercent: 115 });
        gsap.set(rest, { opacity: 0, y: 18 });
      }
    }, root);

    let detach = () => undefined as void;
    const offBurst = onBurst(() => {
      fontsReady().then(() => {
        detach = attachWeightField(name, { rest: 720, near: 240, radius: 300 });
        if (reduced) return;
        ctx.add(() => {
          gsap.to(chars, { yPercent: 0, duration: 1.2, ease: "out", stagger: 0.045, delay: 0.1 });
          gsap.to(rest, { opacity: 1, y: 0, duration: 1, ease: "out", stagger: 0.06, delay: 0.3 });
        });
      });
    });

    return () => {
      offBurst();
      detach();
      ctx.revert();
    };
  }, []);

  return (
    <section className="hero" id="top" ref={rootRef}>
      <div className="wrap hero-inner">
        <h1 className="hero-name display" ref={nameRef}>
          <span className="sr-only">Vedant Rajput</span>
          <Word text="Vedant" />
          <Word text="Rajput" />
        </h1>
        <div className="hero-copy">
          <p className="lede hero-lede" data-hero-in>
            I build AI that people can check.
          </p>
          <p className="body" data-hero-in>
            AI engineer in Rotterdam. As its sole technical owner, I built a chemical engineering
            firm's first AI system. Available from March 2027.
          </p>
          <div className="hero-ctas" data-hero-in>
            <span data-magnetic>
              <a className="btn btn-solid" href="#pipeline">
                Watch it answer a question
              </a>
            </span>
            <span data-magnetic>
              <a className="btn" href={RESUME_PATH} target="_blank" rel="noopener noreferrer">
                Résumé (PDF)
              </a>
            </span>
          </div>
        </div>
        <div className="hero-foot mono muted" data-hero-in>
          <span>
            fig. 01 &nbsp;fragments of documents, waiting for a question
            <span className="fine-only">. Move the cursor over them to read them.</span>
          </span>
          <span className="hero-foot-end">
            <a className="hero-skip" href="#work">
              skip to the work
            </a>
            <span className="hero-scroll" aria-hidden="true">
              scroll <span className="hero-scroll-line" />
            </span>
          </span>
        </div>
      </div>
    </section>
  );
};

export default Hero;
