/*
  Skills, grouped, and the work each one was used in. A link only exists where the
  résumé says the skill was used in that project. Unlinked skills are on the résumé
  but not tied to one project here.
*/

export type ProjectKey = "proton" | "shiftowl" | "compliance" | "mlops" | "mri";

export const SKILL_PROJECTS: { key: ProjectKey; label: string }[] = [
  { key: "proton", label: "Proton RAG system" },
  { key: "shiftowl", label: "Shift Owl" },
  { key: "compliance", label: "Compliance engine" },
  { key: "mlops", label: "MLOps pipeline" },
  { key: "mri", label: "MRI research" },
];

export interface Skill {
  name: string;
  used: ProjectKey[];
}

export const SKILL_GROUPS: { name: string; skills: Skill[] }[] = [
  {
    name: "Machine learning & research",
    skills: [
      { name: "Python", used: [] },
      { name: "TensorFlow", used: ["mri"] },
      { name: "Keras", used: ["mri"] },
      { name: "CNN", used: ["mri"] },
      { name: "Computer vision", used: ["mri"] },
      { name: "Transfer learning", used: ["mri"] },
      { name: "Neural networks", used: ["mri"] },
      { name: "PyTorch", used: [] },
      { name: "Scikit-learn", used: [] },
      { name: "LSTM", used: [] },
      { name: "Matplotlib", used: [] },
      { name: "Seaborn", used: [] },
    ],
  },
  {
    name: "LLMs & retrieval",
    skills: [
      { name: "RAG", used: ["proton", "compliance"] },
      { name: "LLMs", used: ["proton", "compliance"] },
      { name: "Vector embeddings", used: ["proton", "compliance"] },
      { name: "OCR", used: ["proton"] },
      { name: "Qdrant", used: ["compliance"] },
      { name: "BM25 + RRF", used: ["compliance"] },
      { name: "Gemini", used: ["compliance"] },
      { name: "FastMCP", used: ["compliance"] },
      { name: "Prompt engineering", used: [] },
      { name: "Hugging Face", used: [] },
      { name: "Claude", used: [] },
      { name: "Claude Code", used: [] },
      { name: "n8n", used: [] },
    ],
  },
  {
    name: "Infrastructure & integration",
    skills: [
      { name: "Microsoft Azure", used: ["proton", "shiftowl"] },
      { name: "Bicep", used: ["proton"] },
      { name: "Microsoft Entra ID", used: ["shiftowl"] },
      { name: "Single sign-on", used: ["shiftowl"] },
      { name: "Role-based access", used: ["shiftowl"] },
      { name: "PostgreSQL", used: ["shiftowl", "mlops"] },
      { name: "Prisma", used: ["shiftowl"] },
      { name: "Airflow 3", used: ["mlops"] },
      { name: "MLflow", used: ["mlops"] },
      { name: "Great Expectations", used: ["mlops"] },
      { name: "FastAPI", used: ["mlops"] },
      { name: "Docker", used: ["mlops"] },
      { name: "OAuth 2.0 / OpenID", used: [] },
      { name: "Microsoft Graph API", used: [] },
      { name: "SQL", used: [] },
      { name: "AWS", used: [] },
      { name: "GitHub Actions", used: [] },
      { name: "Git", used: [] },
      { name: "Streamlit", used: [] },
    ],
  },
];
