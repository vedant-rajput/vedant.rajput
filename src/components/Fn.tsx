import { SOURCES } from "../data/content";

/*
  Footnote marker: points a claim at the source list in the footer. FnPreview shows
  the source on hover or keyboard focus; screen readers get it from the label.
*/
const Fn = ({ n }: { n: number }) => {
  const src = SOURCES.find((s) => s.id === n);
  return (
    <sup className="fn">
      <a href={`#source-${n}`} data-fn={n} aria-label={src ? `Source ${n}: ${src.label.replace(/[“”]/g, "")}` : `Source ${n}`}>
        [{n}]
      </a>
    </sup>
  );
};

export default Fn;
