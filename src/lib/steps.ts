"use client";
import { scroller } from "./motion";

/**
 * A part of the page that is walked in steps. However hard the wheel is turned, the page goes to the next stop, stays until
 * the visitor has seen what is there, and only then goes on. On a touch screen CSS scroll snap does the same, see `Stops`.
 */
type Walk = {
  /** The places of the stops, in px from the top of the page. */
  stops: () => number[];
  /** True when the scene has arrived at this stop and shows it. */
  shown: (i: number) => boolean;
};

const NEAR = 4; // px. Closer than this counts as standing on a stop.
const GAP = 130; // ms without a wheel event: the visitor let go, so the next event is a new turn.
const LOOK = 260; // ms that a stop is shown before a new turn may leave it.
const LONG_LOOK = 620; // ms that it is shown before the same long turn goes on.
const LIMIT = 3200; // ms. A scene that never says "shown" cannot hold the page.

/** Starts it. The answer tells which stop the page is on its way to, or -1, and how to end it. */
export function walkInSteps({ stops, shown }: Walk) {
  let to = -1, // the stop that holds the page
    moving = false,
    since = 0, // when the walk began
    seenAt = 0, // when the scene arrived
    lastEvent = 0,
    peak = 0, // the strongest event of this turn: the after-run of a touchpad only gets weaker
    waiting = 0, // a new turn that came too early, down is 1 and up is -1
    clock = 0;

  const walk = (i: number, y: number) => {
    const far = Math.abs(y - scrollY) / innerHeight;
    to = i;
    moving = true;
    since = performance.now();
    seenAt = waiting = 0;
    scroller.lenis!.scrollTo(y, {
      duration: Math.min(1.2, 0.5 + far * 0.28),
      easing: (t) => 1 - (1 - t) ** 3,
      lock: true,
      force: true,
      onComplete: () => {
        moving = false;
      },
    });
    clearInterval(clock);
    clock = window.setInterval(watch, 40);
  };
  /** The stop that a movement leads to, or null where the page scrolls freely. */
  const next = (from: number, target: number, down: boolean): [number, number] | null => {
    const all = stops(),
      end = all.length - 1;
    let i = -1;
    if (down) {
      if (from < all[0] - NEAR) i = target > all[0] ? 0 : -1;
      else i = all.findIndex((y) => y > from + NEAR);
    } else if (from > all[end] + NEAR) i = target < all[end] ? end : -1;
    else i = all.findLastIndex((y) => y < from - NEAR);
    return i < 0 ? null : [i, all[i]];
  };
  const free = () => {
    to = -1;
    clearInterval(clock);
  };
  /** How long the stop has been in view. */
  const looked = () => (seenAt ? performance.now() - seenAt : 0);
  function watch() {
    const now = performance.now();
    if (!seenAt && ((!moving && shown(to)) || now - since > LIMIT)) seenAt = now;
    if (!seenAt || looked() < LOOK) return;
    if (waiting) {
      const way = waiting,
        there = next(scrollY, scrollY, way > 0);
      waiting = 0;
      if (there) walk(...there);
      else {
        free();
        scroller.lenis?.scrollTo(scrollY + way * innerHeight * 0.35);
      }
    } else if (looked() > LONG_LOOK) free();
  }

  const off = (target: EventTarget | null) =>
    !scroller.lenis || scroller.lenis.isStopped || !!(target as Element)?.closest?.("[data-lenis-prevent]");

  const onWheel = (e: WheelEvent) => {
    if (off(e.target) || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
    const now = performance.now(),
      fresh = now - lastEvent > GAP,
      down = e.deltaY > 0,
      size = Math.abs(e.deltaY);
    lastEvent = now;
    const swallow = () => {
      e.preventDefault();
      e.stopPropagation();
    };
    if (to >= 0) {
      // Nobody has to turn twice: a new turn that comes too early is kept until the stop was seen.
      if (fresh && now - since > 200) waiting = down ? 1 : -1;
      peak = Math.max(peak, size);
      return swallow();
    }
    // What is left of an old turn is weak. It must not push the page on.
    if (fresh) peak = 0;
    const weak = size < peak * 0.4;
    peak = Math.max(peak, size);
    const pixels = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY,
      there = next(scrollY, scroller.lenis!.targetScroll + pixels, down);
    if (!there) return;
    swallow();
    if (!weak) walk(...there);
  };

  const keys: Record<string, number> = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 };
  const onKey = (e: KeyboardEvent) => {
    const way = e.key === " " ? (e.shiftKey ? -1 : 1) : keys[e.key],
      field = (e.target as Element).closest?.("input, textarea, select, button, a, [contenteditable]");
    if (!way || (field && !e.key.startsWith("Page")) || off(e.target)) return;
    if (to >= 0) {
      if (!e.repeat) waiting = way;
      return e.preventDefault();
    }
    const there = next(scrollY, scrollY, way > 0);
    if (!there) return;
    e.preventDefault();
    walk(...there);
  };
  addEventListener("wheel", onWheel, { passive: false, capture: true });
  addEventListener("keydown", onKey);
  return {
    goal: () => (moving ? to : -1),
    end() {
      free();
      removeEventListener("wheel", onWheel, { capture: true });
      removeEventListener("keydown", onKey);
    },
  };
}
