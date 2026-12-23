import { GITHUB_URL, LINKEDIN_URL, RESUME_PATH } from "./constants";

/* Every fact on the site comes from the résumé. Copy is rewritten, never pasted. */

export const REPOS = {
  compliance:
    "https://github.com/vedant-rajput/European-AI-Regulatory-Compliance-Engine-Multi-Agent-RAG",
  mlops: "https://github.com/vedant-rajput/taxi-fare-prediction",
  mri: "https://github.com/vedant-rajput/MRI-Brain-Tumor-Classification-using-Hybrid-VGG16-NADE-Model",
};

/** Footnote targets: where a reader can check each claim. */
export const SOURCES: { id: number; label: string; detail: string; href?: string }[] = [
  {
    id: 1,
    label: "My role at Proton Ventures",
    detail: "LinkedIn profile",
    href: LINKEDIN_URL,
  },
  {
    id: 2,
    label: "European AI Regulatory Compliance Engine",
    detail: "Source code on GitHub",
    href: REPOS.compliance,
  },
  {
    id: 3,
    label: "End-to-end MLOps pipeline",
    detail: "Source code on GitHub",
    href: REPOS.mlops,
  },
  {
    id: 4,
    label: "“MRI Brain Tumor Classification using a hybrid VGG16 NADE Model”",
    detail:
      "3rd International Conference on Innovations and Recent Trends in Computer Science (ICIRTCS-23-064), December 2023. ISBN 978-93-91420-60-4",
    href: REPOS.mri,
  },
  {
    id: 5,
    label: "Résumé",
    detail: "Every figure on this page, with dates (PDF)",
    href: RESUME_PATH,
  },
];

export const PIPELINE_STAGES = [
  {
    name: "ingest",
    copy: "More than twenty years of FEED studies, P&IDs, datasheets, techno-economic models and decades-old scans. OCR turns every page into text a machine can read.",
  },
  {
    name: "chunk",
    copy: "Each document is cut into passages: small enough to search, large enough to still mean something.",
  },
  {
    name: "embed",
    copy: "Every passage becomes a point in vector space. Passages about the same thing land near each other.",
  },
  {
    name: "retrieve",
    copy: "A question becomes a point too. The passages closest to it are pulled out, and nothing from outside Proton's own document store gets in.",
  },
  {
    name: "answer",
    copy: "The answer is written from those passages alone, with a citation on every claim. Engineers now spend 25% less time searching.",
  },
];

export const OCR_TAGS = [
  { tag: "V-101", kind: "vessel" },
  { tag: "FIC-102", kind: "flow controller" },
  { tag: "P-103", kind: "pump" },
  { tag: "TT-104", kind: "temperature transmitter" },
  { tag: "E-105", kind: "heat exchanger" },
  { tag: "PSV-106", kind: "relief valve" },
];

export interface Project {
  id: string;
  index: string;
  title: string;
  kind: string;
  line: string;
  stats: string[];
  dates: string;
  repo: string;
  source: number;
  details: string[];
  citation?: string;
}

export const PROJECTS: Project[] = [
  {
    id: "compliance",
    index: "01",
    title: "European AI Regulatory Compliance Engine",
    kind: "Multi-agent RAG",
    line: "Ask a question about EU AI rules and get an answer that shows exactly where it came from.",
    stats: ["280 pages indexed", "2,758 chunks", "20 of 20 on a hand-labelled pilot set"],
    dates: "Mar – Apr 2026",
    repo: REPOS.compliance,
    source: 2,
    details: [
      "Hybrid retrieval: Qdrant vector search (gemini-embedding-001, 768 dimensions, cosine) alongside BM25 keyword search, fused with Reciprocal Rank Fusion at k = 60.",
      "An LLM re-ranks the 16 strongest candidates at temperature 0 and keeps the top 8 chunks.",
      "Three agents in sequence: an internal researcher, an external fact-checker that searches DuckDuckGo through FastMCP, and a synthesizer.",
      "Every answer links back to the source PDF with the passage highlighted, aligned word by word with SequenceMatcher.",
      "Indexed 280 pages (1,045,540 characters) of the EU AI Act, GDPR and the NIST AI RMF into 2,758 chunks of 500 characters with 100 characters of overlap.",
      "Answered all 20 questions correctly on a hand-labelled pilot set.",
    ],
  },
  {
    id: "mlops",
    index: "02",
    title: "End-to-End MLOps Pipeline",
    kind: "NYC taxi fare prediction",
    line: "A fare model that checks its own data and only replaces itself when a challenger wins.",
    stats: ["Airflow 3", "Great Expectations", "MLflow", "FastAPI in Docker"],
    dates: "Feb – May 2026",
    repo: REPOS.mlops,
    source: 3,
    details: [
      "The whole lifecycle is automated: ingestion in Airflow 3, experiment tracking in MLflow, serving through FastAPI in Docker.",
      "Great Expectations enforces data contracts and checks quality before inference, so bad data fails loudly instead of silently.",
      "Every metric is logged to PostgreSQL through a custom SQLAlchemy layer.",
      "Champion–challenger promotion: Airflow DAGs retrain and evaluate a challenger, which replaces the production model only when it does better on live data.",
    ],
  },
  {
    id: "mri",
    index: "03",
    title: "MRI Brain Tumor Classification",
    kind: "Published research",
    line: "Does modelling how the data is distributed make an image classifier better? By 7 points, it turns out.",
    stats: ["97% accuracy", "+7 points over VGG16", "1,600 held-out scans"],
    dates: "Aug 2023 – Feb 2024, JNTUH",
    repo: REPOS.mri,
    source: 4,
    details: [
      "A VGG16 transfer-learning feature extractor combined with NADE (Neural Autoregressive Distribution Estimation), to test whether generative density modelling improves a CNN classifier.",
      "Trained in TensorFlow/Keras in two phases: the backbone frozen first, then VGG16's last block fine-tuned at a learning rate of 1e-5.",
      "Augmentation with rotation, shifts, shear, zoom, flips and brightness, plus early stopping and learning-rate scheduling.",
      "5,600 training scans with 15% held back for validation, and a separate test set of 1,600 scans.",
      "97% accuracy on the test set, 7 percentage points above the VGG16 baseline.",
    ],
    citation:
      "“MRI Brain Tumor Classification using a hybrid VGG16 NADE Model.” 3rd International Conference on Innovations and Recent Trends in Computer Science (ICIRTCS-23-064), December 2023. ISBN 978-93-91420-60-4.",
  },
];

export const TIMELINE = [
  { when: "2020 – 2024", what: "B.Tech, Computer Science & Engineering", where: "JNTU Hyderabad. Recognised in France as Master 1 (Bac+4)" },
  { when: "2023 – 2024", what: "Machine Learning Research Intern", where: "JNTUH, Hyderabad" },
  { when: "Dec 2023", what: "Paper published at ICIRTCS", where: "Hybrid VGG16-NADE model for MRI classification" },
  { when: "2025 – 2027", what: "MSc Data Science & Analytics", where: "EPITA, Paris" },
  { when: "Sep – Nov 2026", what: "Shift Owl, sole engineer", where: "Proton Ventures" },
  { when: "Sep 2026 – Feb 2027", what: "AI Engineer Intern", where: "Proton Ventures, Rotterdam" },
];

export const LINKS = { github: GITHUB_URL, linkedin: LINKEDIN_URL, resume: RESUME_PATH };
