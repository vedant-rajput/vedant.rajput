/*
  The search section and the particle field live in different components. This
  is the wire between them: the section publishes its ranked passages, the field
  lights the chunks they live in.
*/
export interface AskHit {
  topic: number;
  /** Position of the passage within its topic. */
  index: number;
  /** Score relative to the best result, 0..1. */
  norm: number;
}

type Listener = (hits: AskHit[], focus: number | null) => void;

let last: { hits: AskHit[]; focus: number | null } = { hits: [], focus: null };
const listeners = new Set<Listener>();

export function publishAsk(hits: AskHit[], focus: number | null = null) {
  last = { hits, focus };
  listeners.forEach((l) => l(hits, focus));
}

export function onAsk(l: Listener) {
  listeners.add(l);
  if (last.hits.length) l(last.hits, last.focus);
  return () => {
    listeners.delete(l);
  };
}
