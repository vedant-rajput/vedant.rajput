import { useLayoutEffect, useRef } from "react";
import { gsap } from "../lib/gsap";
import { prefersReducedMotion } from "../lib/env";
import Fn from "./Fn";

/*
  Back on paper. Three scrubbed figures, each one fact from the résumé:
  12 days to the first version and v40 in 7 weeks, €274 down to €32.43 a month,
  12 security alerts closed in 4 days.
*/

const ALERTS = Array.from({ length: 12 }, (_, i) => ({ critical: i % 2 === 0 }));

const CaseShiftOwl = () => {
  const rootRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduced = prefersReducedMotion();
    const ctx = gsap.context(() => {
      const version = root.querySelector<HTMLElement>(".so-version-n");
      const cost = root.querySelector<HTMLElement>(".so-cost-n");

      if (reduced) {
        if (version) version.textContent = "40";
        if (cost) cost.textContent = "32.43";
        gsap.set(".so-cost-bar-ours", { scaleX: 32.43 / 274 });
        gsap.set(".so-alert-done", { opacity: 1 });
        return;
      }

      /* Days fill, then the version count runs to 40 across the seven weeks. */
      const build = gsap.timeline({
        scrollTrigger: { trigger: ".so-build", start: "top 75%", end: "bottom 45%", scrub: 0.5 },
      });
      build.fromTo(".so-day", { opacity: 0.12 }, { opacity: 1, stagger: 0.08, duration: 0.1, ease: "none" }, 0);
      const v = { n: 1 };
      build.to(
        v,
        {
          n: 40,
          duration: 1,
          ease: "none",
          onUpdate: () => {
            if (version) version.textContent = String(Math.round(v.n));
          },
        },
        0.2
      );

      /* The bar shrinks to the share of the old price that is left. */
      const c = { v: 274 };
      gsap
        .timeline({
          scrollTrigger: { trigger: ".so-cost", start: "top 75%", end: "bottom 50%", scrub: 0.5 },
        })
        .fromTo(".so-cost-bar-ours", { scaleX: 1 }, { scaleX: 32.43 / 274, ease: "inOut", duration: 1 }, 0)
        .to(
          c,
          {
            v: 32.43,
            ease: "inOut",
            duration: 1,
            onUpdate: () => {
              if (cost) cost.textContent = c.v.toFixed(2);
            },
          },
          0
        )
        .fromTo(".so-cost-saving", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.2 }, 0.85);

      /* Alerts close one by one, critical first. */
      const alerts = gsap.utils.toArray<HTMLElement>(".so-alert");
      const order = [
        ...alerts.filter((a) => a.dataset.critical),
        ...alerts.filter((a) => !a.dataset.critical),
      ].map((a) => a.querySelector(".so-alert-done"));
      gsap.fromTo(
        order,
        { opacity: 0, scale: 0.96 },
        {
          opacity: 1,
          scale: 1,
          ease: "none",
          stagger: 0.1,
          duration: 0.1,
          scrollTrigger: { trigger: ".so-alerts", start: "top 75%", end: "bottom 50%", scrub: 0.5 },
        }
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="shift-owl" className="case case-shiftowl section" ref={rootRef} aria-labelledby="so-title">
      <div className="wrap">
        <div className="kicker mono">
          <span>case 02</span>
          <span className="rule" />
          <span>Shift Owl, Proton Ventures &nbsp;Sep – Nov 2026</span>
        </div>
        <h2 id="so-title" className="h2 case-title" data-reveal>
          Twelve days to replace a subscription
        </h2>
        <p className="lede so-lede" data-reveal>
          Proton was paying for a time-tracking product. As the only engineer, I built them their own
          platform for time tracking, planning and HR instead.
          <Fn n={5} />
        </p>

        <div className="so-figs">
          <figure className="so-fig so-build">
            <div className="so-days" aria-hidden="true">
              {Array.from({ length: 12 }, (_, i) => (
                <span className="so-day mono" key={i}>
                  {i + 1}
                </span>
              ))}
            </div>
            <p className="num so-big">
              v<span className="so-version-n">1</span>
            </p>
            <figcaption className="body">
              The first version took 12 days. Seven weeks later it was on version 40: a 34-model
              PostgreSQL database through Prisma, with 68 versioned migrations.
            </figcaption>
          </figure>

          <figure className="so-fig so-cost">
            <div className="so-cost-bars" aria-hidden="true">
              <div className="so-cost-row">
                <span className="mono">TimeChimp Professional</span>
                <span className="so-cost-bar so-cost-bar-theirs" />
                <span className="mono">€274.00</span>
              </div>
              <div className="so-cost-row">
                <span className="mono">Shift Owl on Azure</span>
                <span className="so-cost-track">
                  <span className="so-cost-bar so-cost-bar-ours" />
                </span>
                <span className="mono">
                  €<span className="so-cost-n">274.00</span>
                </span>
              </div>
            </div>
            <p className="num so-big so-cost-saving">88% lower</p>
            <figcaption className="body">
              Monthly cost for 15 users: €32.43 on Azure, against €274 for the subscription it
              replaced.
            </figcaption>
          </figure>

          <figure className="so-fig so-alerts">
            <div className="so-alert-grid" aria-hidden="true">
              {ALERTS.map((a, i) => (
                <span className="so-alert" data-critical={a.critical ? "1" : undefined} key={i}>
                  <span className="so-alert-done" />
                </span>
              ))}
            </div>
            <p className="num so-big">4 days</p>
            <figcaption className="body">
              Twelve security alerts, six of them critical, closed within four days. Sign-in runs
              through Microsoft Entra ID single sign-on, with four access roles and an audit log.
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
};

export default CaseShiftOwl;
