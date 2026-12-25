import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { SOURCES } from "../data/content";

/*
  One preview card for every footnote on the page. It listens at the document, so it
  works inside text that SplitText has re-wrapped, and it is fixed to the viewport,
  so the line masks around a footnote never clip it.
*/

type Source = (typeof SOURCES)[number];

const where = (href?: string) => {
  if (!href) return "";
  if (href.startsWith("/")) return "PDF on this site";
  try {
    return new URL(href).host.replace(/^www\./, "");
  } catch {
    return "";
  }
};

const FnPreview = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<Source | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer = 0;
    let current: HTMLElement | null = null;

    const place = (a: HTMLElement) => {
      const r = a.getBoundingClientRect();
      const cw = el.offsetWidth;
      const ch = el.offsetHeight;
      const x = Math.max(12, Math.min(window.innerWidth - cw - 12, r.left + r.width / 2 - cw / 2));
      const above = r.top - ch - 10 > 12;
      const y = above ? r.top - ch - 10 : r.bottom + 10;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.transformOrigin = `${r.left + r.width / 2 - x}px ${above ? "100%" : "0%"}`;
    };

    const open = (a: HTMLElement, delay: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const n = Number(a.dataset.fn);
        const s = SOURCES.find((x) => x.id === n) ?? null;
        if (!s) return;
        current = a;
        flushSync(() => setSrc(s));
        place(a);
        el.dataset.open = "1";
      }, delay);
    };
    const close = () => {
      window.clearTimeout(timer);
      current = null;
      el.dataset.open = "";
    };

    const fnOf = (t: EventTarget | null) =>
      (t instanceof Element ? t.closest("a[data-fn]") : null) as HTMLElement | null;

    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const a = fnOf(e.target);
      // The first card waits a beat; moving between footnotes is instant.
      if (a && a !== current) open(a, current ? 0 : 140);
    };
    const onOut = (e: PointerEvent) => {
      const a = fnOf(e.target);
      if (a && !(e.relatedTarget instanceof Node && a.contains(e.relatedTarget))) close();
    };
    const onFocusIn = (e: FocusEvent) => {
      const a = fnOf(e.target);
      if (a && a.matches(":focus-visible")) open(a, 0);
    };
    const onFocusOut = (e: FocusEvent) => {
      if (fnOf(e.target)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };

    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerout", onOut);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, { passive: true });
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onOut);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close);
    };
  }, []);

  return (
    <div className="fn-card" ref={ref} aria-hidden="true">
      {src && (
        <>
          <span className="fn-card-n mono">source {src.id}</span>
          <span className="fn-card-label">{src.label}</span>
          <span className="fn-card-detail">{src.detail}</span>
          {src.href && <span className="fn-card-where mono">{where(src.href)}</span>}
        </>
      )}
    </div>
  );
};

export default FnPreview;
