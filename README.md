# Vedant Rajput — Portfolio

My portfolio as an AI engineer. The page acts out the retrieval pipeline I build for a living:
as you scroll, up to sixteen thousand particles go from scattered document fragments to pages, to
chunks, to an embedding cloud, to the passages a question retrieves, to the answer.

**AI Engineer · Machine Learning Engineer** — AI Engineer Intern at Proton Ventures, Rotterdam ·
MSc Data Science & Analytics, EPITA. Available from March 2027.

[vedantt.rajput@gmail.com](mailto:vedantt.rajput@gmail.com) ·
[LinkedIn](https://www.linkedin.com/in/vedantt-rajput/) ·
[GitHub](https://github.com/vedant-rajput)

---

## What's on the page

- **Retrieval, drawn in particles.** One WebGL draw call. Every particle carries a position
  for each formation (scatter, pages, chunks, cloud, answer, blueprint grid, email) and the
  vertex shader blends between them as you scroll, each particle on its own slight delay.
- **Ink zones.** Dark sections arrive as a circular wipe. Particles over the ink switch to the
  paper colour pixel by pixel in the fragment shader, so they follow the wipe edge exactly.
- **Case studies with scrubbed figures.** An OCR pass over an illustrated process drawing, a
  25% counter, a cost bar that shrinks to the 12% of the old price that's left, a board of
  security alerts closing.
- **Every claim has a source.** Footnote markers point to a source list: the repositories,
  the published paper, LinkedIn and the résumé.
- **Restraint where it matters.** Reduced motion gets static formations and no intro; hover
  effects only run on a real pointer; the real email address is always in the DOM.

## Tech stack

| Area | Tools |
| --- | --- |
| Core | React 18, TypeScript 5, Vite 5 |
| Graphics | Three.js, custom GLSL shaders (`src/gl/`) |
| Motion | GSAP: ScrollTrigger, SplitText, ScrambleText, CustomEase. View Transitions for the project dialog |
| Type | Bricolage Grotesque (variable), Geist, JetBrains Mono |
| Styling | Plain CSS with design tokens (`src/styles/tokens.css`) |

## Getting started

Requires Node 18+.

```bash
git clone https://github.com/vedant-rajput/vedant.rajput.git
cd vedant.rajput
npm install
npm run dev
```

Then open <http://localhost:5173>. The dev server binds with `--host`, so it's also
reachable from other devices on your network, which helps for checking the mobile layout.

| Script | Purpose |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint |

## Deploying

A static Vite build: deploy `dist/` anywhere (Vercel, Netlify, GitHub Pages). The GSAP
plugins used here ship free with GSAP 3.13+.

CI (`.github/workflows/ci.yml`) runs lint and build on every push and pull request.

## Project structure

```text
src/
  components/   One file per section, plus the fixed layers (Backdrop, Intro, Nav, CursorLabel)
  data/         All copy and facts (content.ts), skills and where they were used (skills.ts)
  gl/           Particle field: formations, shaders, renderer
  lib/          GSAP setup, motion helpers, the intro event bus
  styles/       Tokens, base type and one stylesheet per area
```

## Credits

Earlier versions of this site were built on an open-source template by Rajesh Chityal
([@raxx21](https://github.com/raxx21)). This version is a ground-up rebuild; none of the
template's code or assets remain.

## License

See [LICENSE](LICENSE).
