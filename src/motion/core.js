// Shared motion language for the whole site.
// One set of curves and one place that knows about reduced motion and the intro.

export const EASE = {
  out: [0.16, 1, 0.3, 1], // settles softly — reveals, hovers
  inOut: [0.76, 0, 0.24, 1], // curtains and section transitions
};

export const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const finePointer = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(hover: hover) and (pointer: fine)").matches;

// --- Intro hand-off -------------------------------------------------------
// The site used to open on a branded loading screen, and the first screen
// waited for it. That screen has been removed so the page shows at once: the
// hand-off is now complete from the start, and anything that waits on it
// (reveals marked `after: "intro"`) simply plays straight away.
const listeners = new Set();
let revealed = true;

export const introRevealed = () => revealed;

export const markIntroRevealed = () => {
  if (revealed) return;
  revealed = true;
  document.documentElement.classList.add("intro-revealed");
  listeners.forEach((fn) => fn());
  listeners.clear();
};

export const onIntroReveal = (fn) => {
  if (revealed) {
    fn();
    return () => {};
  }
  listeners.add(fn);
  return () => listeners.delete(fn);
};

// Fired when the intro has fully left the screen.
const doneListeners = new Set();
let done = true;

export const markIntroDone = () => {
  if (done) return;
  done = true;
  doneListeners.forEach((fn) => fn());
  doneListeners.clear();
};

export const onIntroDone = (fn) => {
  if (done) {
    fn();
    return () => {};
  }
  doneListeners.add(fn);
  return () => doneListeners.delete(fn);
};
