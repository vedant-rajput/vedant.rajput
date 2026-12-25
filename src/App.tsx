import { useEffect } from "react";
import { ScrollTrigger } from "./lib/gsap";
import { fontsReady } from "./lib/env";
import { initMagnetic, initReveals, initStaggers, initVelocitySkew } from "./lib/motion";
import { initLinkTracking } from "./lib/track";
import Backdrop from "./components/Backdrop";
import Intro from "./components/Intro";
import Nav from "./components/Nav";
import CursorLabel from "./components/CursorLabel";
import Hero from "./components/Hero";
import Pipeline from "./components/Pipeline";
import Ask from "./components/Ask";
import FnPreview from "./components/FnPreview";
import CaseProton from "./components/CaseProton";
import CaseShiftOwl from "./components/CaseShiftOwl";
import Projects from "./components/Projects";
import SkillsMap from "./components/SkillsMap";
import About from "./components/About";
import Contact from "./components/Contact";

const App = () => {
  useEffect(() => {
    const cleanups: (() => void)[] = [initLinkTracking()];
    let alive = true;
    fontsReady().then(() => {
      if (!alive) return;
      cleanups.push(initReveals(), initStaggers(), initMagnetic(), initVelocitySkew());
      ScrollTrigger.refresh();
    });
    return () => {
      alive = false;
      cleanups.forEach((c) => c());
    };
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Backdrop />
      <Intro />
      <Nav />
      <CursorLabel />
      <FnPreview />
      <main id="main">
        <Hero />
        <div className="ink-zone zone-ink" data-ink-zone>
          <Pipeline />
          <Ask />
          <CaseProton />
        </div>
        <CaseShiftOwl />
        <Projects />
        <SkillsMap />
        <About />
      </main>
      <Contact />
    </>
  );
};

export default App;
