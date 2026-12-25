<div align="center">

<img src=".github/assets/banner.svg" width="100%" alt="A search box types “who is vedant rajput?”, then about fifteen hundred particles fly in and assemble the name Vedant Rajput, a few clusters lit orange like retrieved passages. Below: AI engineer in Rotterdam. I build AI that people can check.">

<br>

[![Available from March 2027](https://img.shields.io/badge/available-march_2027-ff4f00?style=flat-square&labelColor=141414)](#lets-talk)
[![Résumé PDF](https://img.shields.io/badge/r%C3%A9sum%C3%A9-pdf-f1eee7?style=flat-square&labelColor=141414)](public/Vedant_Rajput_Resume.pdf)
[![LinkedIn](https://img.shields.io/badge/linkedin-connect-f1eee7?style=flat-square&labelColor=141414)](https://www.linkedin.com/in/vedantt-rajput/)
[![Email](https://img.shields.io/badge/email-say_hello-f1eee7?style=flat-square&labelColor=141414)](mailto:vedantt.rajput@gmail.com)
[![Based in Rotterdam](https://img.shields.io/badge/based_in-rotterdam%2C_nl-f1eee7?style=flat-square&labelColor=141414)](#lets-talk)

</div>

<br>

> **Q: who is vedant rajput?**
>
> An AI engineer who builds systems people can trust with their own documents.
>
> At Proton Ventures, a chemical engineering firm in Rotterdam, I was the sole technical owner of the company's **first AI system**: retrieval-augmented generation on Azure over more than twenty years of engineering studies. It answers only from the company's own documents, cites every source, and cut the time engineers spend searching by **25%**. [[1]](#sources)
>
> As the only engineer on it, I also built **Shift Owl**, the firm's own platform for time tracking, planning and HR. It launched in **12 days** and runs at **88% lower cost** than the commercial tool it replaced. [[5]](#sources) Before all of that came published research: a hybrid classifier for brain MRI scans, **97% accurate**. [[4]](#sources)
>
> Finishing an MSc in Data Science & Analytics at EPITA, Paris. **Available from March 2027**, and flexible on start date.

<br>

## See it move

<img src=".github/assets/site-in-motion.gif" width="100%" alt="Screen recording of the portfolio. The query “who is vedant rajput?” types itself; the hero shows the name in large type, which thins under the cursor as it passes. Scrolling turns the page dark and sixteen thousand particles act out retrieval: fanned pages of text, a grid of chunks, a rotating embedding cloud, the nearest chunks lit orange around a query point, then “−25%” spelled in particles, before the Proton Ventures case study begins over a blueprint grid.">

<sub>Recorded from the production build. A query types itself, the name reacts to the cursor, then the page acts out the retrieval pipeline I build for a living: <b>pages → chunks → embeddings → the passages a question retrieves → the answer</b>. Every particle is the same particle the whole way through.</sub>

<br><br>

## The numbers

<img src=".github/assets/figures.png" width="100%" alt="Six figures. −25%: time engineers spend searching their own documents after my RAG system went in, Proton Ventures. 88%: lower running cost than the commercial tool it replaced, €32.43 vs €274 a month, Shift Owl. 97%: test accuracy, 7 points above the VGG16 baseline, on 1,600 held-out MRI scans, ICIRTCS 2023. 12 days: to build and launch an HR platform, then version 40 seven weeks later, Shift Owl. 20/20: questions answered correctly on a hand-labelled pilot set of EU regulation, EU AI compliance engine. 4 days: to close 12 security alerts, 6 of them critical, Shift Owl.">

<br>

## Work

### Proton Ventures &nbsp;<sub>AI Engineer Intern, Rotterdam &nbsp;|&nbsp; Sep 2026 – Feb 2027</sub>

The firm had more than twenty years of FEED and pre-FEED studies, P&IDs, datasheets, techno-economic models and scanned records going back decades. The answer to most questions was already in there. Finding it was the slow part. [[1]](#sources)

- **Owned it end to end.** Architecture, Azure infrastructure as code in Bicep, the security model, and the business case for the CEO.
- **Made the archive readable.** OCR and vector-search pipelines that ingest and structure highly mixed technical documents, scans included.
- **Answers you can check.** Retrieval-augmented generation that draws only on Proton's internal document store and cites its sources. Engineers' search time: **down 25%**.
- **Ready for legal review.** Classified the system under the EU AI Act (Regulation 2024/1689, as amended by 2026/1744) and documented its compliance position.

### Shift Owl &nbsp;<sub>Sole engineer, Proton Ventures &nbsp;|&nbsp; Sep – Nov 2026</sub>

Proton's in-house time tracking, planning and HR platform, built to replace a subscription. [[5]](#sources)

- Built and launched in **12 days**, then iterated to **version 40** in seven weeks.
- A **34-model PostgreSQL** schema in Prisma, evolved through **68 versioned migrations**, on Azure with Microsoft Entra ID.
- Microsoft single sign-on, four access roles and an audit log.
- **€32.43 a month** for 15 users on the company's own Azure, against €274 on TimeChimp Professional: **88% lower**.
- All **12 security alerts, 6 of them critical, closed within 4 days** of being reported.

### Independent work

<table>
<tr>
<td width="34%" valign="top">

**[European AI Regulatory Compliance Engine](https://github.com/vedant-rajput/European-AI-Regulatory-Compliance-Engine-Multi-Agent-RAG)**<br>
<sub>Multi-agent RAG &nbsp;|&nbsp; Mar – Apr 2026</sub>

Ask about EU AI rules, get an answer that shows exactly where it came from.

Qdrant vector search and BM25, fused with Reciprocal Rank Fusion. An LLM re-ranks 16 candidates down to 8. Three agents research, fact-check on the open web through FastMCP, and synthesise. Every answer links to its passage, highlighted in the source PDF.

`280 pages` `2,758 chunks` `20/20 on a hand-labelled pilot`

</td>
<td width="33%" valign="top">

**[End-to-End MLOps Pipeline](https://github.com/vedant-rajput/taxi-fare-prediction)**<br>
<sub>NYC taxi fares &nbsp;|&nbsp; Feb – May 2026</sub>

A model that checks its own data and only replaces itself when a challenger wins.

Airflow 3 runs ingestion and retraining. Great Expectations enforces data contracts before inference, so bad data fails loudly. MLflow tracks experiments; FastAPI in Docker serves; every metric lands in PostgreSQL. Champion–challenger retraining keeps the production model accurate against live data.

`Airflow 3` `MLflow` `Great Expectations` `FastAPI`

</td>
<td width="33%" valign="top">

**[MRI Brain Tumor Classification](https://github.com/vedant-rajput/MRI-Brain-Tumor-Classification-using-Hybrid-VGG16-NADE-Model)**<br>
<sub>Published research, JNTUH &nbsp;|&nbsp; 2023 – 24</sub>

Does modelling how the data is distributed make an image classifier better? By 7 points, it turns out.

VGG16 transfer learning combined with NADE, a neural density estimator. Two-phase training: backbone frozen, then the last block fine-tuned at 1e-5. Published at ICIRTCS 2023. [[4]](#sources)

`97% accuracy` `+7 pts vs VGG16` `1,600 test scans`

</td>
</tr>
</table>

<br>

## Toolbox

<table>
<tr>
<th align="left" width="33%">Machine learning & research</th>
<th align="left" width="33%">LLMs & retrieval</th>
<th align="left" width="34%">Infrastructure & integration</th>
</tr>
<tr>
<td valign="top">Python, TensorFlow, Keras, PyTorch, Scikit-learn, CNNs, LSTMs, computer vision, transfer learning, Matplotlib, Seaborn</td>
<td valign="top">RAG, LLMs, vector embeddings, OCR, Qdrant, BM25 + RRF, Hugging Face, Gemini, Claude, Claude Code, FastMCP, prompt engineering, n8n</td>
<td valign="top">Microsoft Azure, Bicep, Entra ID, SSO, OAuth 2.0 / OpenID, RBAC, Microsoft Graph API, PostgreSQL, SQL, Docker, Airflow 3, MLflow, Great Expectations, FastAPI, GitHub Actions, AWS, Git, Streamlit</td>
</tr>
</table>

<br>

## Background

| | |
| --- | --- |
| **MSc Data Science & Analytics** | EPITA, Paris &nbsp;\|&nbsp; Oct 2025 – Mar 2027 |
| **B.Tech, Computer Science & Engineering** | JNTU Hyderabad &nbsp;\|&nbsp; 2020 – 2024 &nbsp;(recognised in France as Master 1, Bac+4) |
| **Publication** | “MRI Brain Tumor Classification using a hybrid VGG16 NADE Model”, 3rd ICIRTCS (ICIRTCS-23-064), December 2023, ISBN 978-93-91420-60-4 |
| **Languages** | English C2 &nbsp;\|&nbsp; French A2, improving &nbsp;\|&nbsp; Hindi, Marathi and Telugu, native |
| **Off the keyboard** | FFBAD-licensed badminton player. National-level footballer and former college football captain. |

<br>

## How this site works

<sub>For the engineers reading. The whole page is one idea: <b>scroll is the clock, and retrieval is the story.</b></sub>

```mermaid
%%{init: {"theme": "base", "themeVariables": {"fontFamily": "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", "fontSize": "14px", "lineColor": "#ff4f00", "primaryColor": "#141414", "primaryTextColor": "#f1eee7", "primaryBorderColor": "#141414"}}}%%
flowchart LR
  S["scatter<br/>hero"] --> P["pages<br/>ingest"] --> C["chunks<br/>chunk"] --> E["cloud<br/>embed"] --> R["top 8 lit<br/>retrieve"] --> A["−25%<br/>answer"] --> Q["your question<br/>ask"] --> G["grid<br/>case study"] --> M["email<br/>contact"]
  classDef ink fill:#141414,stroke:#141414,color:#f1eee7
  classDef lit fill:#ff4f00,stroke:#ff4f00,color:#141414
  class S,P,C,E,G,M ink
  class R,A,Q lit
```

- **One draw call, ten formations, no 3D library.** Every particle stores a position for each formation as a vertex attribute. `uFrom` and `uTo` pick two, and the vertex shader blends between them with a per-particle delay, so shapes dissolve and re-form rather than cross-fade. It is plain WebGL2: the field only ever needed points and lines, so three.js went, and with it 116 KB of gzipped JavaScript. [`src/gl/ParticleField.ts`](src/gl/ParticleField.ts), [`src/gl/shaders.ts`](src/gl/shaders.ts)
- **Generated, not loaded.** Pages, chunks and a clustered embedding cloud come from a seeded PRNG. “−25%” and the email address are sampled from canvas-rendered text once the fonts have loaded. [`src/gl/formations.ts`](src/gl/formations.ts)
- **Retrieval is real geometry.** The query is a point in the cloud. The eight nearest chunk centres light up, with lines drawn to them. Drag the cloud to turn it; hover a cluster to name it.
- **Then you ask it.** Right after the pipeline, a search box ranks your question against the page's own 48 passages with BM25, in the browser: no model, no network, no API key. Each passage lives in one cluster of the cloud, so the clusters your answer came from light up. [`src/lib/search.ts`](src/lib/search.ts), [`src/data/corpus.ts`](src/data/corpus.ts)
- **Particles respect the ink.** Dark sections arrive as a circular `clip-path` wipe. The same circle is passed to the fragment shader, which repaints particles paper-coloured, pixel by pixel, wherever they cross onto ink. [`src/components/Backdrop.tsx`](src/components/Backdrop.tsx)
- **Native scroll, no hijacking.** Stage is read from section positions on every GSAP tick, with plateaus so each formation holds before the next. Sticky CSS does the pinning.
- **Built to degrade.** Reduced motion: no intro, no reveals, formations snap into place. No WebGL: a CSS dot grid, and the email set in type. Phones: about 7,000 particles, capped pixel ratio, and formations rebuilt only when the screen's shape really changes.

<details>
<summary><b>The motion rules</b></summary>
<br>

| Rule | Value |
| --- | --- |
| Entrances and exits | `cubic-bezier(0.23, 1, 0.32, 1)` |
| Movement on screen | `cubic-bezier(0.77, 0, 0.175, 1)` |
| Button press | `scale(0.97)` over 160 ms |
| Interface transitions | under 300 ms, named properties only, never `transition: all` |
| Stagger | 30 to 80 ms |
| Scroll reveals | once, never replayed |
| Hover effects | only on a real pointer: `(hover: hover) and (pointer: fine)` |
| Reduced motion | gentler, not nothing |

</details>

<details>
<summary><b>Stack and project structure</b></summary>
<br>

| Area | Tools |
| --- | --- |
| Core | React 18, TypeScript 5, Vite 5 |
| Graphics | Plain WebGL2 and GLSL, no 3D library |
| Motion | GSAP: ScrollTrigger, SplitText, ScrambleText, CustomEase. View Transitions for the project dialog |
| Type | Bricolage Grotesque (variable), Geist, JetBrains Mono, self-hosted through Fontsource |
| Search | BM25, written for this site, running in the browser |
| Analytics | Vercel Web Analytics, with five custom events and nothing a visitor types |
| Styling | Plain CSS on design tokens ([`src/styles/tokens.css`](src/styles/tokens.css)) |

```text
src/
  assets/       optional: portrait.jpg turns on the particle portrait, clips/ holds project recordings
  components/   one file per section, plus the fixed layers (Backdrop, Intro, Nav, CursorLabel, FnPreview)
  data/         every word and figure on the site (content.ts), skills (skills.ts), the search corpus (corpus.ts)
  gl/           the particle field: formations, shaders, renderer, hero lens
  lib/          GSAP setup, motion helpers, search, analytics, the event buses
  styles/       tokens, base type, one stylesheet per area
.github/
  assets/       this README's banner, recording, figures and footer
```

</details>

<br>

## Run it locally

```bash
git clone https://github.com/vedant-rajput/vedant.rajput.git
cd vedant.rajput
npm install
npm run dev        # http://localhost:5173, also on your local network for phone testing
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | ESLint |

A static Vite build: deploy `dist/` anywhere. CI runs lint and build on every push and pull request.

<br>

## Sources

1. **My role at Proton Ventures**: [LinkedIn](https://www.linkedin.com/in/vedantt-rajput/)
2. **European AI Regulatory Compliance Engine**: [source code](https://github.com/vedant-rajput/European-AI-Regulatory-Compliance-Engine-Multi-Agent-RAG)
3. **End-to-End MLOps Pipeline**: [source code](https://github.com/vedant-rajput/taxi-fare-prediction)
4. **“MRI Brain Tumor Classification using a hybrid VGG16 NADE Model”**, 3rd International Conference on Innovations and Recent Trends in Computer Science (ICIRTCS-23-064), December 2023, ISBN 978-93-91420-60-4: [source code](https://github.com/vedant-rajput/MRI-Brain-Tumor-Classification-using-Hybrid-VGG16-NADE-Model)
5. **Résumé**, with every figure and date above: [PDF](public/Vedant_Rajput_Resume.pdf)

<br>

## Let's talk

<a href="mailto:vedantt.rajput@gmail.com"><img src=".github/assets/footer.svg" width="100%" alt="Let's talk, in dotted letters. Available from March 2027, flexible on start date. vedantt.rajput@gmail.com. Rotterdam, the Netherlands."></a>

<div align="center">

**[vedantt.rajput@gmail.com](mailto:vedantt.rajput@gmail.com)** &nbsp;|&nbsp; [LinkedIn](https://www.linkedin.com/in/vedantt-rajput/) &nbsp;|&nbsp; [GitHub](https://github.com/vedant-rajput) &nbsp;|&nbsp; [Résumé](public/Vedant_Rajput_Resume.pdf)

<sub>Earlier versions of this site were built on an open-source template by Rajesh Chityal ([@raxx21](https://github.com/raxx21)). This version is a ground-up rebuild; none of the template's code or assets remain. See [LICENSE](LICENSE).</sub>

</div>
