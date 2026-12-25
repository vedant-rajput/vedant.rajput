import { useEffect, useLayoutEffect, useRef, useState, type ComponentType } from "react";
import { flushSync } from "react-dom";
import { gsap } from "../lib/gsap";
import { prefersReducedMotion } from "../lib/env";
import { PROJECTS, type Project } from "../data/content";
import { clipFor } from "../data/media";
import Fn from "./Fn";

/* Diagrams drawn from what each repo does. Lines carry a flowing dash on hover. */

const Node = ({ x, y, w, label, sub }: { x: number; y: number; w: number; label: string; sub?: string }) => (
  <g className="dg-node">
    <rect x={x} y={y} width={w} height={sub ? 52 : 38} rx="6" />
    <text x={x + 12} y={y + 23} className="dg-label">
      {label}
    </text>
    {sub && (
      <text x={x + 12} y={y + 41} className="dg-sub">
        {sub}
      </text>
    )}
  </g>
);

const Flow = ({ d }: { d: string }) => <path className="dg-flow" d={d} />;

/*
  A real recording, when there is one: silent, looping, playing only while on
  screen, and never on its own under reduced motion.
*/
const Clip = ({ src, poster, label }: { src: string; poster?: string; label: string }) => {
  const ref = useRef<HTMLVideoElement>(null);
  const reduced = prefersReducedMotion();
  useEffect(() => {
    const v = ref.current;
    if (!v || reduced) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) v.play().catch(() => undefined);
        else v.pause();
      },
      { threshold: 0.35 }
    );
    io.observe(v);
    return () => io.disconnect();
  }, [reduced]);
  return (
    <video
      ref={ref}
      className="pcard-clip"
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="metadata"
      controls={reduced}
      aria-label={label}
    />
  );
};

const ComplianceDiagram = () => (
  <svg viewBox="0 0 640 300" className="dg" aria-hidden="true">
    <Node x={10} y={124} w={96} label="question" />
    <Flow d="M106 143 H150 V70 H190 M150 143 V216 H190" />
    <Node x={190} y={44} w={150} label="Qdrant" sub="768-d, cosine" />
    <Node x={190} y={190} w={150} label="BM25" sub="keyword" />
    <Flow d="M340 70 H372 V143 H400 M340 216 H372 V143" />
    <Node x={400} y={117} w={110} label="RRF k=60" sub="16 → top 8" />
    <Flow d="M510 143 H540" />
    <g className="dg-agents">
      <Node x={540} y={34} w={92} label="research" />
      <Node x={540} y={124} w={92} label="fact-check" />
      <Node x={540} y={214} w={92} label="synthesize" />
    </g>
    <Flow d="M586 72 V124 M586 162 V214" />
  </svg>
);

const MlopsDiagram = () => (
  <svg viewBox="0 0 640 300" className="dg" aria-hidden="true">
    <Node x={10} y={40} w={120} label="Airflow 3" sub="ingest" />
    <Flow d="M130 66 H170" />
    <Node x={170} y={40} w={170} label="Great Expectations" sub="data contracts" />
    <Flow d="M340 66 H380" />
    <Node x={380} y={40} w={120} label="MLflow" sub="experiments" />
    <Flow d="M440 92 V150" />
    <Node x={330} y={150} w={110} label="challenger" />
    <Node x={460} y={150} w={110} label="champion" />
    <Flow d="M440 169 H460" />
    <Flow d="M515 188 V228" />
    <Node x={440} y={228} w={150} label="FastAPI in Docker" />
    <Flow d="M440 247 H260" />
    <Node x={110} y={228} w={150} label="PostgreSQL" sub="every metric" />
  </svg>
);

const MriDiagram = () => (
  <svg viewBox="0 0 640 300" className="dg" aria-hidden="true">
    <Node x={10} y={124} w={100} label="MRI scan" />
    <Flow d="M110 143 H150" />
    <g className="dg-stack">
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={150 + i * 34} y={70 + i * 8} width="26" height={146 - i * 16} rx="4" />
      ))}
    </g>
    <text x={150} y={250} className="dg-sub">
      VGG16, last block fine-tuned
    </text>
    <Flow d="M320 143 H370" />
    <Node x={370} y={117} w={110} label="NADE" sub="density model" />
    <Flow d="M480 143 H520" />
    <Node x={520} y={117} w={110} label="class" sub="97% on test" />
  </svg>
);

const DIAGRAMS: Record<string, ComponentType> = {
  compliance: ComplianceDiagram,
  mlops: MlopsDiagram,
  mri: MriDiagram,
};

const Projects = () => {
  const rootRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<Project | null>(null);

  /* Each card settles back and dims slightly as the next one stacks over it. */
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(".pcard");
      cards.forEach((card, i) => {
        const next = cards[i + 1];
        if (!next) return;
        const st = { trigger: next, start: "top bottom", end: "top 20%", scrub: true };
        gsap.to(card.querySelector(".pcard-inner"), { scale: 0.94, ease: "none", scrollTrigger: st });
        gsap.to(card.querySelector(".pcard-shade"), { opacity: 1, ease: "none", scrollTrigger: { ...st } });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const startTransition = (fn: () => void) => {
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (doc.startViewTransition && !prefersReducedMotion()) doc.startViewTransition(fn);
    else fn();
  };

  const openProject = (p: Project) => {
    startTransition(() => {
      flushSync(() => setOpen(p));
      dialogRef.current?.showModal();
    });
  };

  const close = () => {
    startTransition(() => {
      dialogRef.current?.close();
      flushSync(() => setOpen(null));
    });
  };

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    const onCancel = (e: Event) => {
      e.preventDefault();
      close();
    };
    const onClick = (e: MouseEvent) => {
      if (e.target === d) close();
    };
    d.addEventListener("cancel", onCancel);
    d.addEventListener("click", onClick);
    return () => {
      d.removeEventListener("cancel", onCancel);
      d.removeEventListener("click", onClick);
    };
  });

  return (
    <section id="projects" className="projects section" ref={rootRef} aria-labelledby="projects-title">
      <div className="wrap">
        <div className="kicker mono">
          <span>independent work</span>
          <span className="rule" />
          <span>three repos, all public</span>
        </div>
        <h2 id="projects-title" className="h2" data-reveal>
          Built on my own time
        </h2>

        <div className="pstack">
          {PROJECTS.map((p) => {
            const Diagram = DIAGRAMS[p.id];
            const clip = clipFor(p.id);
            const isOpen = open?.id === p.id;
            return (
              <article className="pcard" key={p.id} aria-labelledby={`p-${p.id}`}>
                <div className="pcard-inner">
                  <span className="pcard-shade" aria-hidden="true" />
                  <header className="pcard-head">
                    <span className="mono pcard-index">{p.index}</span>
                    <span className="mono muted">{p.kind}</span>
                    <span className="mono muted pcard-dates">{p.dates}</span>
                  </header>
                  <div className="pcard-body">
                    <div className="pcard-text">
                      <h3
                        id={`p-${p.id}`}
                        className="h3 pcard-title"
                        style={{ viewTransitionName: isOpen ? "none" : `title-${p.id}` }}
                      >
                        {p.title}
                        <Fn n={p.source} />
                      </h3>
                      <p className="lede">{p.line}</p>
                      <ul className="pcard-stats mono">
                        {p.stats.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                      <div className="pcard-actions">
                        <button type="button" className="btn btn-solid" onClick={() => openProject(p)}>
                          Read the build
                        </button>
                        <a
                          className="btn"
                          href={p.repo}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-cursor="Open repo on GitHub"
                        >
                          Source code
                        </a>
                      </div>
                    </div>
                    <a
                      className="pcard-figure"
                      href={p.repo}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-cursor="Open repo"
                      aria-label={`${p.title} on GitHub`}
                    >
                      {clip ? <Clip {...clip} label={`Screen recording: ${p.title}`} /> : <Diagram />}
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <dialog className="pdialog" ref={dialogRef} aria-labelledby="pdialog-title">
        {open && (
          <div className="pdialog-inner">
            <header className="pdialog-head">
              <span className="mono muted">
                {open.index} &nbsp;{open.kind}
              </span>
              <button type="button" className="pdialog-close mono" onClick={close}>
                close
              </button>
            </header>
            <h3 id="pdialog-title" className="h3 pdialog-title" style={{ viewTransitionName: `title-${open.id}` }}>
              {open.title}
            </h3>
            <ol className="pdialog-list">
              {open.details.map((d, i) => (
                <li key={i}>
                  <span className="mono muted">{String(i + 1).padStart(2, "0")}</span>
                  <p className="body">{d}</p>
                </li>
              ))}
            </ol>
            {open.citation && <p className="mono muted pdialog-cite">{open.citation}</p>}
            <a className="btn btn-solid" href={open.repo} target="_blank" rel="noopener noreferrer">
              Open the repository
            </a>
          </div>
        )}
      </dialog>
    </section>
  );
};

export default Projects;
