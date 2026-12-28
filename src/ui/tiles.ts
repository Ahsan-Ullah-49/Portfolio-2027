"use client";
import { calm, gsap } from "@/lib/motion";
import { flatPainter, hasGraphics } from "./painter";
import type { Painter, Pose } from "./tiles3d";

type Run = {
  ids: string[];
  shadow: number;
  resize: (w: number, h: number) => void;
  step: (dt: number) => Pose[] | null;
  ready?: () => void;
};

/** Draws a set of tiles on one canvas while it is on screen. Returns the way to stop it. */
export function runTiles(canvas: HTMLCanvasElement, run: Run) {
  let painter: Painter | null = null,
    gone = false,
    seen = false,
    last = 0,
    W = 0,
    H = 0;
  const still = calm();
  const size = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!painter || !w || !h) return;
    if (w !== W || h !== H) run.resize((W = w), (H = h));
    painter.size(w, h, Math.min(devicePixelRatio, innerWidth < 760 ? 2 : 1.75));
    draw(0);
  };
  const draw = (dt: number) => {
    const poses = run.step(dt);
    if (poses && painter) painter.draw(poses);
  };
  const tick = (time: number) => {
    const dt = Math.min(0.05, time - last || 0.016);
    last = time;
    if (seen && !still) draw(dt);
  };
  const watch = new IntersectionObserver(
    ([e]) => {
      seen = e.isIntersecting;
      if (seen) start();
    },
    { rootMargin: "70% 0px" },
  );
  const sizes = new ResizeObserver(size);
  let started = false;
  const start = async () => {
    if (started) return;
    started = true;
    let live = hasGraphics();
    if (live)
      try {
        painter = await (await import("./tiles3d")).makeTiles(canvas, run);
      } catch {
        live = false;
      }
    if (!live && !gone)
      painter = flatPainter(canvas, run.ids, run.shadow, () => {
        if (still) draw(0);
      });
    if (gone) return painter?.end();
    canvas.dataset.view = live ? "live" : "flat";
    sizes.observe(canvas);
    size();
    run.ready?.();
    gsap.ticker.add(tick);
  };
  watch.observe(canvas);
  return () => {
    gone = true;
    watch.disconnect();
    sizes.disconnect();
    gsap.ticker.remove(tick);
    painter?.end();
  };
}
