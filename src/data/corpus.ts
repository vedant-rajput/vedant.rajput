import { PIPELINE_STAGES, PROJECTS, TIMELINE } from "./content";
import { SKILL_GROUPS } from "./skills";

/*
  The passages "Ask this page" searches: the site's own copy, nothing else. Each
  passage belongs to one topic, and each topic is one cluster in the particle cloud,
  so a result lights the part of the cloud it lives in.
*/

export interface Passage {
  id: string;
  topic: number;
  title: string;
  text: string;
  /** Where on the page the passage is. */
  href: string;
  /** Footnote that backs it, if any. */
  source?: number;
}

export const TOPIC_LABELS = [
  "Proton Ventures",
  "Shift Owl",
  "Compliance engine",
  "MLOps pipeline",
  "MRI research",
  "Background",
];

/** The pipeline cloud is an illustration of Proton's archive: label it that way. */
export const ARCHIVE_LABELS = [
  "FEED studies",
  "pre-FEED reports",
  "P&IDs",
  "datasheets",
  "techno-economic models",
  "scanned records",
];

const proton: Omit<Passage, "id" | "topic">[] = [
  {
    title: "The problem at Proton",
    text: "Proton's engineers kept more than twenty years of chemical engineering studies: FEED and pre-FEED reports, P&IDs, datasheets, techno-economic models, and scanned records going back decades. The answer to most questions was already in there. Finding it was the slow part.",
    href: "#work",
  },
  {
    title: "What I built at Proton",
    text: "A retrieval-augmented generation system on Microsoft Azure. OCR and vector-search pipelines read the whole archive. When someone asks a question, the answer is drawn only from Proton's internal document store and cites the passages it used, so anyone can open the source and check it.",
    href: "#work",
    source: 1,
  },
  {
    title: "The result",
    text: "Engineers spend 25% less time searching for information since the system went in.",
    href: "#work",
    source: 1,
  },
  {
    title: "What I owned: architecture and infrastructure",
    text: "The system design, from ingestion to the cited answer. Every Azure resource, written as code in Bicep.",
    href: "#work",
  },
  {
    title: "What I owned: security and the business case",
    text: "The security model for a store of confidential engineering work. The business case for building it, written for the CEO.",
    href: "#work",
  },
  {
    title: "Regulation",
    text: "I classified the system under the EU AI Act, Regulation (EU) 2024/1689 as amended by Regulation (EU) 2026/1744, and documented its compliance position for legal review.",
    href: "#work",
  },
  {
    title: "Role at Proton Ventures",
    text: "AI Engineer Intern at Proton Ventures in Rotterdam, September 2026 to February 2027. As its sole technical owner, I built a chemical engineering firm's first AI system.",
    href: "#work",
    source: 1,
  },
  ...PIPELINE_STAGES.map((s) => ({
    title: `Pipeline: ${s.name}`,
    text: s.copy,
    href: "#pipeline",
  })),
];

const shiftOwl: Omit<Passage, "id" | "topic">[] = [
  {
    title: "Shift Owl",
    text: "Proton was paying for a time-tracking product. As the only engineer, I built them their own platform for time tracking, planning and HR instead, between September and November 2026.",
    href: "#shift-owl",
    source: 5,
  },
  {
    title: "Shift Owl: twelve days to version 1",
    text: "The first version took 12 days. Seven weeks later it was on version 40: a 34-model PostgreSQL database through Prisma, with 68 versioned migrations.",
    href: "#shift-owl",
    source: 5,
  },
  {
    title: "Shift Owl: 88% lower cost",
    text: "Monthly cost for 15 users: €32.43 on Azure, against €274 for the TimeChimp Professional subscription it replaced. 88% lower.",
    href: "#shift-owl",
    source: 5,
  },
  {
    title: "Shift Owl: security",
    text: "Twelve security alerts, six of them critical, closed within four days. Sign-in runs through Microsoft Entra ID single sign-on, with four access roles and an audit log.",
    href: "#shift-owl",
    source: 5,
  },
];

const projectPassages = (id: string): Omit<Passage, "id" | "topic">[] => {
  const p = PROJECTS.find((x) => x.id === id);
  if (!p) return [];
  const base = { href: "#projects", source: p.source };
  return [
    { ...base, title: p.title, text: `${p.line} ${p.kind}, ${p.dates}.` },
    ...p.details.map((d) => ({ ...base, title: p.title, text: d })),
    ...(p.citation ? [{ ...base, title: `${p.title}: the paper`, text: p.citation }] : []),
  ];
};

const background: Omit<Passage, "id" | "topic">[] = [
  {
    title: "From research to systems",
    text: "I started with research: a hybrid image classifier for brain MRI scans, published at a conference in 2023. Since then the work has moved from models to systems, toward AI that a company can trust with its own documents.",
    href: "#about",
    source: 4,
  },
  {
    title: "Studies, work and sport",
    text: "I'm finishing an MSc in Data Science & Analytics at EPITA in Paris and working as an AI engineer in Rotterdam. Outside work I play badminton, as an FFBAD-licensed player, and football, which I've played at national level and captained at college.",
    href: "#about",
  },
  ...TIMELINE.map((t) => ({
    title: `${t.what} (${t.when})`,
    text: `${t.what}, ${t.where}, ${t.when}.`,
    href: "#about",
  })),
  {
    title: "Languages",
    text: "English at C2. French at A2, and improving. Hindi, Marathi and Telugu are native languages.",
    href: "#about",
  },
  {
    title: "Availability",
    text: "AI engineer in Rotterdam, available from March 2027. Email, LinkedIn and the résumé are at the bottom of the page.",
    href: "#contact",
    source: 5,
  },
  ...SKILL_GROUPS.map((g) => ({
    title: `Skills: ${g.name}`,
    text: `${g.skills.map((s) => s.name).join(", ")}.`,
    href: "#skills",
  })),
];

const groups = [
  proton,
  shiftOwl,
  projectPassages("compliance"),
  projectPassages("mlops"),
  projectPassages("mri"),
  background,
];

export const PASSAGES: Passage[] = groups.flatMap((g, topic) =>
  g.map((p, i) => ({ ...p, id: `${topic}-${i}`, topic }))
);

export const SUGGESTIONS = [
  "What did you build at Proton?",
  "How much did Shift Owl save?",
  "Have you published research?",
  "Which languages do you speak?",
  "How is retrieval done in the compliance engine?",
];
