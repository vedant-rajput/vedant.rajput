/** Footnote marker: points a claim at the source list in the footer. */
const Fn = ({ n }: { n: number }) => (
  <sup className="fn">
    <a href={`#source-${n}`} aria-label={`Source ${n}`}>
      [{n}]
    </a>
  </sup>
);

export default Fn;
