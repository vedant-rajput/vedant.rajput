/*
  BM25 over a few dozen passages, in the browser. No model, no network: the
  question is split into terms, and each passage is scored on how often it uses
  them, weighted by how rare each term is across all passages.
*/

const STOP = new Set(
  (
    "a an and are as at be been but by can could did do does for from had has have he her his how i if in into is it its " +
    "me my of on or our she so than that the their them then there these they this to was we were what when where which " +
    "who why will with would you your about any tell show give much many him hers"
  ).split(" ")
);

/** Light stemming: enough to match "engineers" with "engineering", not a linguist. */
export function stem(w: string) {
  let s = w;
  if (s.length > 4 && s.endsWith("ies")) s = s.slice(0, -3) + "y";
  else if (s.length > 3 && s.endsWith("s") && !s.endsWith("ss") && !s.endsWith("us") && !s.endsWith("is")) s = s.slice(0, -1);
  if (s.length > 6 && s.endsWith("ing")) s = s.slice(0, -3);
  else if (s.length > 5 && s.endsWith("ed")) s = s.slice(0, -2);
  if (s.length > 4 && s.endsWith("e")) s = s.slice(0, -1);
  return s;
}

const normalise = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[&'’]/g, "")
    .replace(/€/g, " eur ")
    .replace(/%/g, " percent ");

/** Words, stemmed. Stop words go unless asked for: they still steer aliases. */
export function tokenize(s: string, keepStop = false) {
  return normalise(s)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((t) => ({ t, s: stem(t) }))
    .filter(({ t, s }) => keepStop || !(STOP.has(t) || STOP.has(s)))
    .map(({ s }) => s);
}

/* A visitor's words are not the page's words. A small map closes the gap. */
const ALIASES: Record<string, string[]> = {
  build: ["built"],
  made: ["built"],
  creat: ["built"],
  paper: ["publish", "conferenc", "icirtc"],
  publication: ["publish", "conferenc", "paper"],
  publish: ["paper", "conferenc"],
  languag: ["english", "french", "hindi", "nativ"],
  speak: ["languag", "english", "french", "nativ"],
  save: ["cost", "lower", "eur"],
  saving: ["cost", "lower", "eur"],
  cheap: ["cost", "lower"],
  pric: ["cost", "eur"],
  money: ["cost", "eur"],
  job: ["role", "intern", "engineer"],
  experienc: ["role", "intern", "engineer", "built"],
  school: ["msc", "tech", "epita", "jntu"],
  degre: ["msc", "tech", "epita", "jntu"],
  education: ["msc", "tech", "epita", "jntu"],
  university: ["msc", "tech", "epita", "jntu"],
  study: ["msc", "epita", "research"],
  sport: ["badminton", "football"],
  hobby: ["badminton", "football"],
  rag: ["retrieval", "vector", "augment"],
  llm: ["retrieval", "agent", "answer"],
  hire: ["availabl", "march"],
  start: ["availabl", "march"],
  availabl: ["march"],
  wher: ["rotterdam", "paris", "hyderabad"],
  live: ["rotterdam", "paris"],
  based: ["rotterdam"],
  law: ["regulation", "act", "complianc"],
  legal: ["regulation", "act", "complianc"],
  gdpr: ["regulation", "complianc"],
  accurat: ["accuracy", "percent"],
  cloud: ["azur"],
  deploy: ["docker", "azur", "serv"],
};

export interface Hit<T> {
  doc: T;
  score: number;
  /** Query terms the passage matched, stemmed. */
  terms: string[];
}

export class BM25<T extends { title: string; text: string }> {
  private docs: { doc: T; tf: Map<string, number>; len: number }[];
  private df = new Map<string, number>();
  private avgLen: number;
  private k1 = 1.2;
  private b = 0.75;

  constructor(docs: T[]) {
    this.docs = docs.map((doc) => {
      // The title counts twice: it says what the passage is about.
      const toks = [...tokenize(doc.title), ...tokenize(doc.title), ...tokenize(doc.text)];
      const tf = new Map<string, number>();
      toks.forEach((t) => tf.set(t, (tf.get(t) ?? 0) + 1));
      tf.forEach((_, t) => this.df.set(t, (this.df.get(t) ?? 0) + 1));
      return { doc, tf, len: toks.length };
    });
    this.avgLen = this.docs.reduce((a, d) => a + d.len, 0) / Math.max(1, this.docs.length);
  }

  search(query: string, limit = 3): Hit<T>[] {
    const base = tokenize(query);
    const weights = new Map<string, number>();
    base.forEach((t) => weights.set(t, 1));
    tokenize(query, true).forEach((t) =>
      (ALIASES[t] ?? []).forEach((a) => {
        if (!weights.has(a)) weights.set(a, 0.6);
      })
    );
    if (!weights.size) return [];

    const N = this.docs.length;
    const hits: Hit<T>[] = [];
    for (const d of this.docs) {
      let score = 0;
      const terms: string[] = [];
      weights.forEach((w, t) => {
        const f = d.tf.get(t);
        if (!f) return;
        const df = this.df.get(t) ?? 0;
        const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
        score += w * idf * ((f * (this.k1 + 1)) / (f + this.k1 * (1 - this.b + (this.b * d.len) / this.avgLen)));
        terms.push(t);
      });
      if (score > 0) hits.push({ doc: d.doc, score, terms });
    }
    hits.sort((a, b) => b.score - a.score);
    return hits.slice(0, limit);
  }
}

/** Split text into words and the gaps between them, marking words that matched. */
export function markTerms(text: string, terms: string[]) {
  const set = new Set(terms);
  return text.split(/(\s+)/).map((part) => {
    const t = tokenize(part);
    return { part, hit: t.length > 0 && t.some((x) => set.has(x)) };
  });
}
