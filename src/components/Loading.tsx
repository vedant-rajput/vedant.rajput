import { useEffect, useRef, useState } from "react";
import "./styles/Loading.css";
import { useLoading } from "../context/loadingContext";

import Marquee from "react-fast-marquee";

const SPINNER_FRAMES = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
const GLYPHS_PER_HALF = 22;

// U+2800 is the blank cell and would punch holes in the stream, so the
// random range starts one past it.
const randomGlyph = () =>
  String.fromCharCode(0x2800 + 1 + Math.floor(Math.random() * 255));

const BrailleStream = () => {
  const headRef = useRef<HTMLSpanElement>(null);
  const tailRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const head = headRef.current;
    const tail = tailRef.current;
    if (!head || !tail) return;

    const deal = (half: HTMLElement) => {
      for (const cell of Array.from(half.children)) {
        cell.textContent = randomGlyph();
      }
    };
    deal(head);
    deal(tail);

    // The track loops by translating exactly one half-width, so the frame
    // after the reset has to match the frame before it: promote the tail
    // into the head, then deal the tail a fresh hand while it sits
    // off-screen. That keeps the seam invisible while never repeating.
    const onIteration = () => {
      const headCells = Array.from(head.children);
      const tailCells = Array.from(tail.children);
      headCells.forEach((cell, index) => {
        cell.textContent = tailCells[index].textContent;
      });
      deal(tail);
    };

    const track = head.parentElement;
    track?.addEventListener("animationiteration", onIteration);
    return () => track?.removeEventListener("animationiteration", onIteration);
  }, []);

  return (
    <>
      <span className="braille-spinner">
        <span className="braille-spinner-reel">
          {SPINNER_FRAMES.map((frame, index) => (
            <span key={index}>{frame}</span>
          ))}
        </span>
      </span>
      <span className="braille-stream">
        <span className="braille-track">
          <span className="braille-half" ref={headRef}>
            {Array.from({ length: GLYPHS_PER_HALF }, (_, index) => (
              <span key={index} />
            ))}
          </span>
          <span className="braille-half" ref={tailRef}>
            {Array.from({ length: GLYPHS_PER_HALF }, (_, index) => (
              <span key={index} />
            ))}
          </span>
        </span>
      </span>
    </>
  );
};

const Loading = ({ percent }: { percent: number }) => {
  const { setIsLoading } = useLoading();
  const [loaded, setLoaded] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [clicked, setClicked] = useState(false);
  const completedRef = useRef(false);

  // Latch on the first time percent hits 100: once the reveal is scheduled,
  // a stray lower write to the loading state must not cancel it, so no
  // cleanup is returned on purpose.
  useEffect(() => {
    if (percent < 100 || completedRef.current) return;
    completedRef.current = true;
    setTimeout(() => setLoaded(true), 600);
    setTimeout(() => setIsLoaded(true), 1600);
  }, [percent]);

  useEffect(() => {
    if (!isLoaded) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    import("./utils/initialFX").then((module) => {
      setClicked(true);
      timer = setTimeout(() => {
        module.initialFX();
        setIsLoading(false);
      }, 900);
    });
    return () => clearTimeout(timer);
  }, [isLoaded, setIsLoading]);

  function handleMouseMove(e: React.MouseEvent<HTMLElement>) {
    const { currentTarget: target } = e;
    const rect = target.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    target.style.setProperty("--mouse-x", `${x}px`);
    target.style.setProperty("--mouse-y", `${y}px`);
  }

  return (
    <>
      <div className="loading-header">
        <a href="/#" className="loader-title" data-cursor="disable">
          VR
        </a>
        <div className={`loaderGame ${clicked && "loader-out"}`}>
          <div className="loaderGame-container" aria-hidden="true">
            <BrailleStream />
          </div>
        </div>
      </div>
      <div className="loading-screen">
        <div className="loading-marquee">
          <Marquee>
            <span> AI &amp; Machine Learning Engineer</span>{" "}
            <span>Data Science &amp; Analytics</span>
            <span> AI &amp; Machine Learning Engineer</span>{" "}
            <span>Data Science &amp; Analytics</span>
          </Marquee>
        </div>
        <div
          className={`loading-wrap ${clicked && "loading-clicked"}`}
          onMouseMove={(e) => handleMouseMove(e)}
        >
          <div className="loading-hover"></div>
          <div className={`loading-button ${loaded && "loading-complete"}`}>
            <div className="loading-container">
              <div className="loading-content">
                <div className="loading-content-in">
                  Loading <span>{percent}%</span>
                </div>
              </div>
              <div className="loading-box"></div>
            </div>
            <div className="loading-content2">
              <span>Welcome</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Loading;
