import { TIMELINE } from "../data/content";
import { PORTRAIT_URL } from "../data/media";
import Fn from "./Fn";

const LANGUAGES = [
  { name: "English", level: "C2" },
  { name: "French", level: "A2, improving" },
  { name: "Hindi", level: "native" },
  { name: "Marathi", level: "native" },
  { name: "Telugu", level: "native" },
];

const About = () => (
  <section id="about" className="about section" aria-labelledby="about-title">
    <div className="wrap">
      <div className="kicker mono">
        <span>about</span>
        <span className="rule" />
        <span>Hyderabad, Paris, Rotterdam</span>
      </div>
      <h2 id="about-title" className="h2" data-reveal data-skew>
        From Hyderabad to Rotterdam
      </h2>

      <div className="about-grid">
        <div className="about-bio">
          {PORTRAIT_URL && (
            <figure className="about-portrait">
              <div id="portrait-slot" className="portrait-slot">
                <img src={PORTRAIT_URL} alt="Vedant Rajput" className="portrait-img" loading="lazy" decoding="async" />
              </div>
              <figcaption className="mono muted">
                fig. 04 &nbsp;the same particles, arranged as a photo of me
              </figcaption>
            </figure>
          )}
          <p className="lede" data-reveal>
            I started with research: a hybrid image classifier for brain MRI scans, published at a
            conference in 2023.
            <Fn n={4} /> Since then the work has moved from models to systems, toward AI that a
            company can trust with its own documents.
          </p>
          <p className="body" data-reveal>
            I'm finishing an MSc in Data Science &amp; Analytics at EPITA in Paris and working as an
            AI engineer in Rotterdam. Outside work I play badminton, as an FFBAD-licensed player, and
            football, which I've played at national level and captained at college.
          </p>
        </div>

        <ol className="timeline" data-stagger>
          {TIMELINE.map((t) => (
            <li key={t.when + t.what}>
              <span className="mono muted timeline-when">{t.when}</span>
              <span className="timeline-what">{t.what}</span>
              <span className="body timeline-where">{t.where}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="about-langs">
        <h3 className="mono muted">languages</h3>
        <ul data-stagger>
          {LANGUAGES.map((l) => (
            <li key={l.name}>
              <span className="about-lang">{l.name}</span>
              <span className="mono muted">{l.level}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  </section>
);

export default About;
