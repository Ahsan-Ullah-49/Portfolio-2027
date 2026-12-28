"use client";
import { scroller } from "./motion";

/**
 * Some parts of the page are walked in steps: one turn of the wheel goes to the next stop, however hard it was.
 * On a touch screen the browser does the same by itself, with the `.stop` marks of `Stops` and CSS scroll snap.
 */
type Stretch = () => number[];
const stretches = new Set<Stretch>();

const NEAR = 4; // px. Closer than this counts as standing on a stop.
const QUIET = 130; // ms without wheel events: the visitor let go, so the next event is a new turn.
const PATIENCE = 800; // ms. Who keeps turning after a stop gets the next step after this time.

let busyUntil = 0;
let lastEvent = 0;

/** The stop that this movement leads to, or null where the page scrolls freely. */
function nextStop(from: number, target: number, down: boolean) {
  for (const stretch of stretches) {
    const stops = stretch();
    if (!stops.length) continue;
    const first = stops[0];
    const last = stops[stops.length - 1];
    if (down) {
      if (from < first - NEAR) {
        if (target > first) return first;
      } else if (from < last - NEAR) return stops.find((y) => y > from + NEAR)!;
    } else {
      if (from > last + NEAR) {
        if (target < last) return last;
      } else if (from > first + NEAR) return stops.findLast((y) => y < from - NEAR)!;
    }
  }
  return null;
}

function walkTo(y: number) {
  const far = Math.abs(y - scrollY) / innerHeight;
  const seconds = Math.min(1.9, 1.15 + far * 0.25);
  busyUntil = performance.now() + seconds * 1000;
  scroller.lenis!.scrollTo(y, {
    duration: seconds,
    easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2),
    lock: true,
    force: true,
  });
}

const free = (target: EventTarget | null) =>
  !scroller.lenis || scroller.lenis.isStopped || !!(target as Element)?.closest?.("[data-lenis-prevent]");

function onWheel(e: WheelEvent) {
  if (free(e.target) || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  const now = performance.now();
  const sameTurn = now - lastEvent < QUIET;
  lastEvent = now;
  const swallow = () => {
    e.preventDefault();
    e.stopPropagation();
  };
  // The rest of a hard turn, or the after-run of a touchpad, must not carry the page past a stop.
  if (now < busyUntil || (busyUntil && sameTurn && now < busyUntil + PATIENCE)) return swallow();
  busyUntil = 0;
  const pixels = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
  const to = nextStop(scrollY, scroller.lenis!.targetScroll + pixels, pixels > 0);
  if (to === null) return;
  swallow();
  walkTo(to);
}

const keys: Record<string, boolean> = { ArrowDown: true, PageDown: true, ArrowUp: false, PageUp: false };

function onKey(e: KeyboardEvent) {
  const down = e.key === " " ? !e.shiftKey : keys[e.key];
  const field = (e.target as Element).closest?.("input, textarea, select, button, a, [contenteditable]");
  if (down === undefined || (field && !e.key.startsWith("Page")) || free(e.target)) return;
  if (performance.now() < busyUntil) return e.preventDefault();
  const to = nextStop(scrollY, scrollY, down);
  if (to === null) return;
  e.preventDefault();
  walkTo(to);
}

/** Adds a part of the page that is walked in steps. `stops` gives their places in px from the top of the page. */
export function walkInSteps(stops: Stretch) {
  if (!stretches.size) {
    addEventListener("wheel", onWheel, { passive: false, capture: true });
    addEventListener("keydown", onKey);
  }
  stretches.add(stops);
  return () => {
    stretches.delete(stops);
    if (stretches.size) return;
    removeEventListener("wheel", onWheel, { capture: true });
    removeEventListener("keydown", onKey);
  };
}
