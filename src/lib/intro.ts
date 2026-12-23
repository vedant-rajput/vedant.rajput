/**
 * The intro "burst" is the moment the opening query resolves and the page takes over.
 * The hero reveal and the particle field both wait for it. If the intro is skipped,
 * the burst fires straight away. Subscribers that arrive late still get called.
 */
let burst = false;
const subscribers = new Set<() => void>();

export function onBurst(cb: () => void) {
  if (burst) {
    cb();
    return () => undefined;
  }
  subscribers.add(cb);
  return () => {
    subscribers.delete(cb);
  };
}

export function fireBurst() {
  if (burst) return;
  burst = true;
  subscribers.forEach((cb) => cb());
  subscribers.clear();
}
