import { useEffect, useRef, useState } from "react";
import "./styles/WhatIDo.css";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const BOOT_PROMPT = "Click to Load the Terminal";

interface PanelData {
  host: string;
  title: string;
  subtitle: string;
  bio: string;
  tags: string[];
}

const PANELS: PanelData[] = [
  {
    host: "machine-learning",
    title: "MACHINE LEARNING",
    subtitle: "Research to Trained Models",
    bio: "Deep learning architectures measured against real baselines — CNNs that read MRI scans, Bi-LSTMs that forecast space weather.",
    tags: [
      "Python",
      "TensorFlow",
      "Keras",
      "PyTorch",
      "Scikit-Learn",
      "CNN",
      "LSTM",
      "Computer Vision",
      "NumPy",
      "Pandas",
      "Matplotlib",
      "Seaborn",
      "Streamlit",
      "SQL",
      "PostgreSQL",
    ],
  },
  {
    host: "ai-engineering",
    title: "AI ENGINEERING",
    subtitle: "Systems That Stay Honest",
    bio: "RAG retrieval, multi-agent pipelines, and the MLOps scaffolding that keeps models trustworthy in production.",
    tags: [
      "RAG",
      "LLMs",
      "Vector Embedding",
      "Hugging Face",
      "Claude",
      "Gemini",
      "n8n",
      "Airflow 3",
      "MLflow",
      "Great Expectations",
      "FastAPI",
      "Docker",
      "AWS",
      "Git",
      "GitHub Actions",
    ],
  },
];

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type TerminalPhase = "idle" | "booting" | "loaded";

const TerminalContent = ({ panel }: { panel: PanelData }) => {
  const [phase, setPhase] = useState<TerminalPhase>("idle");
  const [typed, setTyped] = useState("");
  const screenRef = useRef<HTMLDivElement | null>(null);
  const bootTimer = useRef<ReturnType<typeof setTimeout>>();

  // Type out the prompt once the screen scrolls into view.
  useEffect(() => {
    const screen = screenRef.current;
    if (!screen) return;
    if (prefersReducedMotion()) {
      setTyped(BOOT_PROMPT);
      return;
    }
    let interval: ReturnType<typeof setInterval> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        let count = 0;
        interval = setInterval(() => {
          count += 1;
          setTyped(BOOT_PROMPT.slice(0, count));
          if (count >= BOOT_PROMPT.length) clearInterval(interval);
        }, 45);
      },
      { threshold: 0.3 }
    );
    observer.observe(screen);
    return () => {
      observer.disconnect();
      clearInterval(interval);
    };
  }, []);

  useEffect(() => () => clearTimeout(bootTimer.current), []);

  const boot = () => {
    if (prefersReducedMotion()) {
      setPhase("loaded");
      return;
    }
    setPhase("booting");
    bootTimer.current = setTimeout(() => setPhase("loaded"), 950);
  };

  return (
    <div className={`terminal terminal-${phase}`}>
      <div className="terminal-bar">
        <span className="terminal-led" />
        <span className="terminal-bar-title">
          vedant@portfolio:~/{panel.host}
        </span>
      </div>
      <div className="terminal-screen" ref={screenRef}>
        {phase === "idle" && (
          <button
            type="button"
            className="terminal-boot-btn"
            onClick={boot}
            aria-label={`Load the ${panel.title} terminal`}
          >
            <span className="terminal-prompt">
              &gt;&nbsp;{typed}
              <span className="terminal-cursor" aria-hidden="true" />
            </span>
          </button>
        )}
        {phase === "booting" && (
          <div className="terminal-lines" aria-hidden="true">
            <span className="terminal-line">
              &gt; load --profile {panel.host}
            </span>
            <span className="terminal-line">initializing modules ....... ok</span>
            <span className="terminal-line">mounting skillset .......... ok</span>
          </div>
        )}
        {phase === "loaded" && (
          <div className="terminal-loaded-content">
            <h3>{panel.title}</h3>
            <h4>{panel.subtitle}</h4>
            <p>{panel.bio}</p>
            <h5>Skillset & tools</h5>
            <div className="what-content-flex">
              {panel.tags.map((tag) => (
                <div className="what-tags" key={tag}>
                  {tag}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const WhatIDo = () => {
  const containerRef = useRef<(HTMLDivElement | null)[]>([]);
  const setRef = (el: HTMLDivElement | null, index: number) => {
    containerRef.current[index] = el;
  };
  useEffect(() => {
    if (!ScrollTrigger.isTouch) return;
    const containers = containerRef.current.filter(
      (container): container is HTMLDivElement => container !== null
    );
    const cleanups = containers.map((container) => {
      const onClick = () => handleClick(container);
      container.classList.remove("what-noTouch");
      container.addEventListener("click", onClick);
      return () => container.removeEventListener("click", onClick);
    });
    return () => {
      cleanups.forEach((cleanup) => cleanup());
    };
  }, []);
  return (
    <div className="whatIDO">
      <div className="what-box">
        <h2 className="title">
          W<span className="hat-h2">HAT</span>
          <div>
            I<span className="do-h2"> DO</span>
          </div>
        </h2>
      </div>
      <div className="what-box">
        <div className="what-box-in">
          <div className="what-border2">
            <svg width="100%">
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="100%"
                stroke="white"
                strokeWidth="2"
                strokeDasharray="7,7"
              />
              <line
                x1="100%"
                y1="0"
                x2="100%"
                y2="100%"
                stroke="white"
                strokeWidth="2"
                strokeDasharray="7,7"
              />
            </svg>
          </div>
          {PANELS.map((panel, index) => (
            <div
              className="what-content what-noTouch"
              ref={(el) => setRef(el, index)}
              key={panel.host}
            >
              <div className="what-border1">
                <svg height="100%">
                  {index === 0 && (
                    <line
                      x1="0"
                      y1="0"
                      x2="100%"
                      y2="0"
                      stroke="white"
                      strokeWidth="2"
                      strokeDasharray="6,6"
                    />
                  )}
                  <line
                    x1="0"
                    y1="100%"
                    x2="100%"
                    y2="100%"
                    stroke="white"
                    strokeWidth="2"
                    strokeDasharray="6,6"
                  />
                </svg>
              </div>
              <div className="what-corner"></div>
              <div className="what-content-in">
                <TerminalContent panel={panel} />
                <div className="what-arrow"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default WhatIDo;

function handleClick(container: HTMLDivElement) {
  container.classList.toggle("what-content-active");
  container.classList.remove("what-sibling");
  if (container.parentElement) {
    const siblings = Array.from(container.parentElement.children);

    siblings.forEach((sibling) => {
      if (sibling !== container) {
        sibling.classList.remove("what-content-active");
        sibling.classList.toggle("what-sibling");
      }
    });
  }
}
