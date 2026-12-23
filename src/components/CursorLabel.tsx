import { useEffect, useRef } from "react";
import { gsap } from "../lib/gsap";
import { hasFinePointer } from "../lib/env";

/*
  A small label that follows the pointer over anything marked data-cursor
  ("Open repo", "Copy to clipboard"). The native cursor stays: this adds context,
  it never replaces the pointer.
*/
const CursorLabel = () => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !hasFinePointer()) return;
    const xTo = gsap.quickTo(el, "x", { duration: 0.35, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.35, ease: "power3.out" });
    let current = "";

    const move = (e: PointerEvent) => {
      xTo(e.clientX + 18);
      yTo(e.clientY + 18);
      const target = (e.target as Element | null)?.closest?.("[data-cursor]");
      const label = target?.getAttribute("data-cursor") ?? "";
      if (label !== current) {
        current = label;
        if (label) el.textContent = label;
        el.classList.toggle("is-visible", Boolean(label));
      }
    };
    const hide = () => {
      current = "";
      el.classList.remove("is-visible");
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", hide);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", hide);
    };
  }, []);

  return <div className="cursor-label mono" ref={ref} aria-hidden="true" />;
};

export default CursorLabel;
