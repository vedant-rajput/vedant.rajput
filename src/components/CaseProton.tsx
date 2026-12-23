import { useLayoutEffect, useRef } from "react";
import { gsap } from "../lib/gsap";
import { prefersReducedMotion } from "../lib/env";
import { OCR_TAGS } from "../data/content";
import Fn from "./Fn";

/*
  The ink zone continues from the pipeline. A drawing gets read as you scroll:
  the scan line passes, each tag is boxed and lifted out as text.
  The drawing is an illustration, not a Proton document.
*/

/* Tag positions on the illustration (viewBox 600 × 400). */
const TAG_BOXES = [
  { x: 70, y: 96, w: 64, h: 22 },
  { x: 250, y: 46, w: 80, h: 22 },
  { x: 120, y: 300, w: 58, h: 22 },
  { x: 384, y: 98, w: 70, h: 22 },
  { x: 430, y: 270, w: 62, h: 22 },
  { x: 268, y: 196, w: 80, h: 22 },
];

/* The scan runs top to bottom, so the list fills in that order. */
const READ_ORDER = TAG_BOXES.map((_, i) => i).sort((a, b) => TAG_BOXES[a].y - TAG_BOXES[b].y);

const OcrDrawing = () => (
  <svg className="ocr-svg" viewBox="0 0 600 400" role="img" aria-labelledby="ocr-title">
    <title id="ocr-title">
      Illustration of a process drawing being read: six equipment tags are found and turned into text.
    </title>
    <g className="ocr-drawing" fill="none" stroke="currentColor" strokeWidth="1.5">
      {/* vessel */}
      <rect x="64" y="128" width="76" height="140" rx="38" />
      {/* lines */}
      <path d="M140 170 H250 V140 H330" />
      <path d="M330 140 H384 V200 H420" />
      <path d="M102 268 V330 H210" />
      <path d="M210 330 H300 V260 H420" />
      <path d="M470 200 V250" />
      {/* exchanger */}
      <circle cx="470" cy="200" r="34" />
      <path d="M440 186 L500 214 M440 214 L500 186" />
      {/* pump */}
      <circle cx="232" cy="330" r="20" />
      <path d="M232 310 L248 330 L232 350" />
      {/* controller */}
      <circle cx="290" cy="100" r="18" />
      <path d="M290 118 V140" strokeDasharray="4 4" />
      {/* relief valve */}
      <path d="M300 248 l-12 -18 h24 z M300 248 l-12 18 h24 z" />
      {/* transmitter */}
      <circle cx="420" cy="140" r="14" />
    </g>
    <g className="ocr-labels mono" fontSize="13" fill="currentColor">
      {OCR_TAGS.map((t, i) => (
        <text key={t.tag} x={TAG_BOXES[i].x + 6} y={TAG_BOXES[i].y + 15}>
          {t.tag}
        </text>
      ))}
    </g>
    <g className="ocr-boxes" fill="none" strokeWidth="1.5">
      {TAG_BOXES.map((b, i) => (
        <rect key={i} className="ocr-box" x={b.x} y={b.y} width={b.w} height={b.h} />
      ))}
    </g>
    <line className="ocr-scan" x1="0" x2="600" y1="0" y2="0" />
  </svg>
);

const CaseProton = () => {
  const rootRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduced = prefersReducedMotion();
    const ctx = gsap.context(() => {
      const boxes = gsap.utils.toArray<SVGRectElement>(".ocr-box");
      const rows = TAG_BOXES.map((_, i) => root.querySelector<HTMLElement>(`.ocr-row[data-i="${i}"]`));
      const counter = root.querySelector<HTMLElement>(".proton-counter-n");

      if (reduced) {
        gsap.set(".ocr-scan", { opacity: 0 });
        if (counter) counter.textContent = "25";
        return;
      }

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: ".ocr-figure",
          start: "top 70%",
          end: "bottom 35%",
          scrub: 0.6,
        },
      });
      tl.fromTo(".ocr-scan", { attr: { y1: 0, y2: 0 } }, { attr: { y1: 400, y2: 400 }, ease: "none", duration: 1 }, 0);
      TAG_BOXES.forEach((b, i) => {
        const at = (b.y + b.h / 2) / 400;
        tl.fromTo(
          boxes[i],
          { opacity: 0, scale: 1.25, transformOrigin: "50% 50%" },
          { opacity: 1, scale: 1, duration: 0.06, ease: "out" },
          at * 0.95
        );
        tl.fromTo(rows[i], { opacity: 0, x: -12 }, { opacity: 1, x: 0, duration: 0.08, ease: "out" }, at * 0.95 + 0.02);
      });

      if (counter) {
        const n = { v: 0 };
        gsap.to(n, {
          v: 25,
          ease: "none",
          scrollTrigger: {
            trigger: ".proton-counter",
            start: "top 85%",
            end: "top 45%",
            scrub: 0.4,
          },
          onUpdate: () => {
            counter.textContent = String(Math.round(n.v));
          },
        });
      }
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="work" className="case case-proton zone-ink" ref={rootRef} aria-labelledby="proton-title">
      <div className="wrap">
        <div className="kicker mono">
          <span>case 01</span>
          <span className="rule" />
          <span>Proton Ventures, Rotterdam &nbsp;Sep 2026 – Feb 2027</span>
        </div>

        <h2 id="proton-title" className="h2 case-title" data-reveal>
          A firm's first AI system, built and owned end to end
        </h2>

        <div className="case-grid">
          <div className="case-col">
            <h3 className="h3">The problem</h3>
            <p className="body" data-reveal>
              Proton's engineers kept more than twenty years of chemical engineering studies: FEED and
              pre-FEED reports, P&amp;IDs, datasheets, techno-economic models, and scanned records going
              back decades. The answer to most questions was already in there. Finding it was the slow
              part.
            </p>
          </div>
          <div className="case-col">
            <h3 className="h3">What I built</h3>
            <p className="body" data-reveal>
              A retrieval-augmented generation system on Microsoft Azure. OCR and vector-search
              pipelines read the whole archive. When someone asks a question, the answer is drawn
              only from Proton's internal document store and cites the passages it used, so anyone
              can open the source and check it.
            </p>
          </div>
        </div>

        <figure className="ocr-figure">
          <div className="ocr-stage">
            <OcrDrawing />
            <ol className="ocr-out mono" aria-label="Tags read from the drawing">
              {READ_ORDER.map((i) => (
                <li className="ocr-row" data-i={i} key={OCR_TAGS[i].tag}>
                  <span className="ocr-tag">{OCR_TAGS[i].tag}</span>
                  <span className="ocr-kind">{OCR_TAGS[i].kind}</span>
                </li>
              ))}
            </ol>
          </div>
          <figcaption className="mono muted">
            fig. 02 &nbsp;illustration of the OCR step, not a Proton drawing
          </figcaption>
        </figure>

        <div className="case-grid case-grid-tight">
          <div className="proton-counter">
            <p className="num proton-counter-num" aria-label="25 percent">
              <span className="sign">−</span>
              <span className="proton-counter-n">0</span>
              <span className="pct">%</span>
            </p>
            <p className="body">
              Time engineers spend searching for information, after the system went in.
              <Fn n={1} />
            </p>
          </div>
          <div className="case-col">
            <h3 className="h3">What I owned</h3>
            <ul className="owned" data-stagger>
              <li>
                <span className="mono">architecture</span> The system design, from ingestion to the
                cited answer.
              </li>
              <li>
                <span className="mono">infrastructure</span> Every Azure resource, written as code in
                Bicep.
              </li>
              <li>
                <span className="mono">security</span> The security model for a store of confidential
                engineering work.
              </li>
              <li>
                <span className="mono">business case</span> The business case for building it, written
                for the CEO.
              </li>
            </ul>
          </div>
        </div>

        <aside className="compliance">
          <p className="mono compliance-label">regulation</p>
          <p className="lede">
            I classified the system under the EU AI Act, Regulation (EU) 2024/1689 as amended by
            Regulation (EU) 2026/1744, and documented its compliance position for legal review.
          </p>
        </aside>
      </div>
    </section>
  );
};

export default CaseProton;
