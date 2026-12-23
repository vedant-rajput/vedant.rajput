import { useEffect, useRef } from "react";
import { EMAIL, GITHUB_URL, LINKEDIN_URL, PHONE, PHONE_HREF, RESUME_PATH } from "../data/constants";
import { SOURCES } from "../data/content";
import { attachWeightField, copyText } from "../lib/motion";
import { fontsReady } from "../lib/env";

const Talk = ({ text }: { text: string }) => (
  <span aria-hidden="true">
    {text.split("").map((c, i) => (
      <span className="talk-char" data-char key={i}>
        {c === " " ? "\u00a0" : c}
      </span>
    ))}
  </span>
);

/*
  The last ink zone. The particles end here, gathering into the email address on
  the slot below the heading. The real address is always in the DOM beside it, so it
  can be selected, copied and read by a screen reader.
*/
const Contact = () => {
  const talkRef = useRef<HTMLHeadingElement>(null);
  const copyLabel = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let detach = () => undefined as void;
    let alive = true;
    fontsReady().then(() => {
      if (alive && talkRef.current) {
        detach = attachWeightField(talkRef.current, { rest: 720, near: 240, radius: 320 });
      }
    });
    return () => {
      alive = false;
      detach();
    };
  }, []);

  return (
    <footer id="contact" className="contact zone-ink site-footer" data-ink-zone>
      <div className="wrap">
        <p className="mono contact-avail">
          Available from March 2027, and flexible on start date.
        </p>
        <h2 className="display contact-talk" ref={talkRef}>
          <span className="sr-only">Let's talk</span>
          <Talk text="Let's talk" />
        </h2>

        <div className="contact-slot-row">
          <div id="email-slot" className="contact-slot" aria-hidden="true" />
          <a className="contact-email" href={`mailto:${EMAIL}`}>
            {EMAIL}
          </a>
        </div>

        <div className="contact-actions">
          <span data-magnetic>
            <button
              type="button"
              className="btn btn-solid"
              data-cursor="Copy to clipboard"
              onClick={() => copyLabel.current && copyText(EMAIL, copyLabel.current)}
            >
              <span ref={copyLabel}>Copy email</span>
            </button>
          </span>
          <span data-magnetic>
            <a className="btn" href={`mailto:${EMAIL}`}>
              Write an email
            </a>
          </span>
        </div>

        <div className="contact-grid">
          <ul className="contact-links">
            <li>
              <span className="mono muted">phone</span>
              <a href={PHONE_HREF}>{PHONE}</a>
            </li>
            <li>
              <span className="mono muted">based in</span>
              <span>Rotterdam, the Netherlands</span>
            </li>
            <li>
              <span className="mono muted">github</span>
              <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
                vedant-rajput
              </a>
            </li>
            <li>
              <span className="mono muted">linkedin</span>
              <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
                vedantt-rajput
              </a>
            </li>
            <li>
              <span className="mono muted">résumé</span>
              <a href={RESUME_PATH} target="_blank" rel="noopener noreferrer">
                Open the PDF
              </a>
            </li>
          </ul>

          <div className="sources">
            <h3 className="mono muted">sources</h3>
            <ol>
              {SOURCES.map((s) => (
                <li id={`source-${s.id}`} key={s.id}>
                  <span className="mono">[{s.id}]</span>
                  <span>
                    {s.href ? (
                      <a href={s.href} target="_blank" rel="noopener noreferrer">
                        {s.label}
                      </a>
                    ) : (
                      s.label
                    )}
                    <span className="sources-detail">{s.detail}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="contact-foot mono muted">
          <span>© 2026 Vedant Rajput</span>
          <a href="#top">back to top</a>
        </div>
      </div>
    </footer>
  );
};

export default Contact;
