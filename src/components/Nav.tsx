import { useRef } from "react";
import { EMAIL, RESUME_PATH } from "../data/constants";
import { copyText } from "../lib/motion";

const LINKS = [
  { href: "#pipeline", label: "How it works" },
  { href: "#ask", label: "Ask" },
  { href: "#work", label: "Work" },
  { href: "#projects", label: "Projects" },
  { href: "#about", label: "About" },
  { href: "#contact", label: "Contact" },
];

/* One bar. Everything that used to sit on the four edges of the screen lives here. */
const Nav = () => {
  const copyLabel = useRef<HTMLSpanElement>(null);

  return (
    <header className="nav" data-theme="paper">
      <div className="nav-inner">
        <a className="nav-mark" href="#top" aria-label="Vedant Rajput, back to top">
          VR
        </a>
        <nav aria-label="Sections">
          <ul className="nav-links">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href}>{l.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="nav-actions">
          <button
            type="button"
            className="nav-copy"
            data-cursor="Copy to clipboard"
            onClick={() => copyLabel.current && copyText(EMAIL, copyLabel.current)}
          >
            <span ref={copyLabel}>Copy email</span>
          </button>
          <span data-magnetic="0.25">
            <a className="btn btn-solid nav-resume" href={RESUME_PATH} target="_blank" rel="noopener noreferrer">
              Résumé
            </a>
          </span>
        </div>
      </div>
    </header>
  );
};

export default Nav;
