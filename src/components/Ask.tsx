import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { PASSAGES, SUGGESTIONS, TOPIC_LABELS, type Passage } from "../data/corpus";
import { BM25, markTerms, type Hit } from "../lib/search";
import { publishAsk } from "../lib/ask";
import { trackEvent } from "../lib/track";
import Fn from "./Fn";

/*
  The pipeline, at the size of this site. A visitor's question is ranked against
  the page's own passages with BM25, in the browser. The particle cloud beside it
  is the same set of passages: the clusters a result comes from light up.
*/

const topicIndex = new Map<string, number>();
TOPIC_LABELS.forEach((_, t) => PASSAGES.filter((p) => p.topic === t).forEach((p, i) => topicIndex.set(p.id, i)));

const Snippet = ({ text, terms }: { text: string; terms: string[] }) => (
  <>
    {markTerms(text, terms).map((w, i) => (w.hit ? <mark key={i}>{w.part}</mark> : w.part))}
  </>
);

const Ask = () => {
  const index = useMemo(() => new BM25(PASSAGES), []);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit<Passage>[]>([]);
  const [searched, setSearched] = useState("");
  const timer = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const run = (q: string) => {
    const h = q.trim() ? index.search(q, 3) : [];
    setHits(h);
    setSearched(q.trim());
    const top = h[0]?.score || 1;
    publishAsk(
      h.map((x) => ({ topic: x.doc.topic, index: topicIndex.get(x.doc.id) ?? 0, norm: x.score / top }))
    );
    return h;
  };

  const focusHit = (rank: number | null) => {
    const top = hits[0]?.score || 1;
    publishAsk(
      hits.map((x) => ({ topic: x.doc.topic, index: topicIndex.get(x.doc.id) ?? 0, norm: x.score / top })),
      rank
    );
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onChange = (v: string) => {
    setQuery(v);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => run(v), 90);
  };

  const submit = (q: string) => {
    window.clearTimeout(timer.current);
    const h = run(q);
    if (q.trim()) trackEvent("ask_searched", { results: h.length, top: h[0]?.doc.id ?? "none" });
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit(query);
  };

  const pick = (s: string) => {
    setQuery(s);
    submit(s);
    inputRef.current?.focus({ preventScroll: true });
  };

  const top = hits[0]?.score || 1;
  const status = !searched
    ? ""
    : hits.length
      ? `${hits.length} passage${hits.length > 1 ? "s" : ""} found for “${searched}”`
      : `Nothing on this page matches “${searched}”`;

  const chips = (
    <ul className="ask-chips">
      {SUGGESTIONS.map((s) => (
        <li key={s}>
          <button type="button" className="ask-chip" onClick={() => pick(s)}>
            {s}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <section id="ask" className="ask zone-ink" aria-labelledby="ask-title">
      <div className="wrap ask-grid">
        <div className="ask-text">
          <div className="kicker mono">
            <span>try it</span>
            <span className="rule" />
            <span>{PASSAGES.length} passages from this page</span>
          </div>
          <h2 id="ask-title" className="h2" data-reveal>
            Now ask it something
          </h2>
          <p className="body ask-sub">
            The retrieval step above, at the size of this site. Your question is ranked against the
            page's own passages with BM25, in your browser. Nothing is generated, and nothing you type
            leaves this tab.
          </p>

          <form className="ask-form" role="search" onSubmit={onSubmit}>
            <label htmlFor="ask-input" className="sr-only">
              Ask a question about Vedant's work
            </label>
            <input
              id="ask-input"
              ref={inputRef}
              className="ask-input"
              type="search"
              autoComplete="off"
              spellCheck={false}
              placeholder="What did you build at Proton?"
              value={query}
              onChange={(e) => onChange(e.target.value)}
            />
            <button type="submit" className="btn btn-solid ask-go">
              Search
            </button>
          </form>

          <p className="sr-only" aria-live="polite">
            {status}
          </p>

          {!searched && (
            <div className="ask-empty">
              <p className="mono muted">try</p>
              {chips}
            </div>
          )}

          {searched && !hits.length && (
            <div className="ask-empty">
              <p className="body">
                Nothing on this page matches that. It only knows what's written here, so try one of these:
              </p>
              {chips}
            </div>
          )}

          {hits.length > 0 && (
            <ol className="ask-results" onPointerLeave={() => focusHit(null)}>
              {hits.map((h, i) => (
                <li
                  key={h.doc.id}
                  className="ask-hit"
                  onPointerEnter={() => focusHit(i)}
                  onFocus={() => focusHit(i)}
                  onBlur={() => focusHit(null)}
                >
                  <div className="ask-hit-head mono">
                    <span className="ask-hit-rank">[{i + 1}]</span>
                    <span className="ask-hit-topic">{TOPIC_LABELS[h.doc.topic]}</span>
                    <span
                      className="ask-hit-score"
                      aria-label={`relevance ${Math.round((h.score / top) * 100)}% of the best match`}
                    >
                      <span style={{ transform: `scaleX(${(h.score / top).toFixed(3)})` }} />
                    </span>
                  </div>
                  <p className="ask-hit-title">
                    {h.doc.title}
                    {h.doc.source && <Fn n={h.doc.source} />}
                  </p>
                  <p className="body ask-hit-text">
                    <Snippet text={h.doc.text} terms={h.terms} />
                  </p>
                  <a className="ask-hit-link mono" href={h.doc.href}>
                    read it in context
                  </a>
                </li>
              ))}
            </ol>
          )}
        </div>

        <figure className="ask-figure" aria-hidden="true">
          <div id="ask-slot" className="ask-slot">
            <span className="ask-corner" />
            <span className="ask-corner" />
            <span className="ask-corner" />
            <span className="ask-corner" />
          </div>
          <figcaption className="mono muted">
            fig. 02 &nbsp;this page's passages as points. Positions are illustrative; the ranking is real.
          </figcaption>
        </figure>
      </div>
    </section>
  );
};

export default Ask;
