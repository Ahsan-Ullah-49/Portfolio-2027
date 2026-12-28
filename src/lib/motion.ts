"use client";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import type Lenis from "lenis";

gsap.registerPlugin(CustomEase, ScrollTrigger, SplitText);
CustomEase.create("settle", "0.16,1,0.3,1");
CustomEase.create("travel", "0.65,0,0.18,1");
CustomEase.create("press", "0.3,0,0.2,1");

export { gsap, ScrollTrigger, SplitText };

/** The running smooth scroller, or null on reduced motion and before the page has started. */
export const scroller: { lenis: Lenis | null } = { lenis: null };

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function scrollToY(y: number, seconds = 1.4) {
  if (scroller.lenis)
    scroller.lenis.scrollTo(y, { duration: seconds, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo({ top: y });
}
export function scrollToId(id: string, instant = false) {
  const el = document.getElementById(id);
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY;
  if (instant || !scroller.lenis)
    scroller.lenis ? scroller.lenis.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y);
  else scrollToY(y, 1.8);
}

/** How text arrives. Each concept speaks with one of these. */
export type Voice = "paper" | "feed" | "light";

const lines: Record<Voice, { from: gsap.TweenVars; duration: number; stagger: number; mask: boolean }> = {
  paper: { from: { yPercent: 118, rotate: 4 }, duration: 1, stagger: 0.08, mask: true },
  feed: { from: { xPercent: -103 }, duration: 0.85, stagger: 0.07, mask: true },
  light: { from: { "--lit": 0 }, duration: 1.5, stagger: 0.14, mask: false },
};
const blocks: Record<Voice, [string, string]> = {
  paper: ["inset(100% 0% 0% 0%)", "inset(0% 0% 0% 0%)"],
  feed: ["inset(0% 100% 0% 0%)", "inset(0% 0% 0% 0%)"],
  light: ["polygon(0% 0%, 0% 0%, -30% 100%, -30% 100%)", "polygon(0% 0%, 130% 0%, 100% 100%, -30% 100%)"],
};

/** Sets up every [data-reveal] inside a page. Text is readable without it. */
export function setUpReveals(scope: HTMLElement, voice: Voice) {
  if (calm()) return () => {};
  const splits: SplitText[] = [];
  const ctx = gsap.context(() => {
    for (const el of scope.querySelectorAll<HTMLElement>("[data-reveal]")) {
      const start = el.dataset.start ?? "top 84%";
      if (el.dataset.reveal === "block") {
        const [a, b] = blocks[voice];
        gsap.fromTo(
          el,
          { clipPath: a },
          {
            clipPath: b,
            duration: 1.2,
            ease: "travel",
            scrollTrigger: { trigger: el, start, toggleActions: "play none none reverse" },
          },
        );
        continue;
      }
      const v = lines[voice];
      splits.push(
        SplitText.create(el, {
          type: "lines",
          mask: v.mask ? "lines" : undefined,
          linesClass: "ln",
          aria: "none",
          autoSplit: true,
          onSplit: (self) =>
            gsap.fromTo(
              self.lines,
              { ...v.from, transformOrigin: "0% 100%" },
              {
                xPercent: 0,
                yPercent: 0,
                rotate: 0,
                "--lit": 1,
                duration: v.duration,
                stagger: v.stagger,
                ease: "settle",
                delay: Number(el.dataset.delay ?? 0),
                scrollTrigger: { trigger: el, start, toggleActions: "play none none reverse" },
              },
            ),
        }),
      );
    }
  }, scope);
  return () => {
    splits.forEach((s) => s.revert());
    ctx.revert();
  };
}
