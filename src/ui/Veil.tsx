"use client";
import { useEffect, useRef, type RefObject } from "react";
import { calm, gsap, scroller } from "@/lib/motion";
import { leaf, letter } from "./Mark";

/** The sheets of colour that go over the page. They are the colours of the words in the hero. */
const sheets = ["#ff6b2c", "#4ba6ff", "#35c46a", "#f6b73c", "#f0524a", "#1c2750"];
/** What a page is called on the last sheet. */
const names: Record<string, string> = {
  "": "Ahsan Ullah",
  contact: "Contact",
  work: "Work",
  "web-development": "Websites",
  "ai-automation": "AI automation",
  "video-editing": "Video editing",
  "ui-ux-design": "Design",
  "digital-marketing": "Marketing",
};
/** Tells the first screen that the way is free. */
export const opened = () => document.documentElement.classList.contains("site-free");
const free = () => {
  document.documentElement.classList.add("site-free");
  scroller.lenis?.start();
  window.dispatchEvent(new Event("site-open"));
};

const part = (v: number, from: number, to: number) => Math.min(1, Math.max(0, (v - from) / (to - from)));

export type VeilWays = { cover: (href: string) => Promise<void>; lift: () => void };

const rest = { y: "106vh" },
  over = { y: "-25vh" },
  gone = { y: "-160vh" };

/**
 * Six sheets with a round edge rise over the page one after the other, the last one shows the logo and where
 * the visitor is going, and then it goes up. The first visit begins with the logo drawing itself.
 */
export function Veil({ ways }: { ways: RefObject<VeilWays | null> }) {
  const root = useRef<HTMLDivElement>(null),
    load = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!,
      all = gsap.utils.toArray<HTMLElement>(".veil-sheet", el),
      last = all.at(-1)!,
      mark = el.querySelector(".veil-mark svg")!,
      word = el.querySelector<HTMLElement>(".veil-word")!;
    let busy = false;
    const rise = (tl: gsap.core.Timeline, time: number, gap: number) =>
      tl
        .set(el, { visibility: "visible" })
        .set(all, { ...rest, visibility: "inherit" })
        .to(all, { ...over, duration: time, stagger: gap, ease: "travel" });
    const lift = (wait = 0.32, time = 0.8) => {
      if (busy)
        gsap
          .timeline({
            onComplete: () => {
              busy = false;
              gsap.set(el, { visibility: "hidden" });
            },
          })
          .set(all.slice(0, -1), { visibility: "hidden" })
          .to(
            ".veil-mark",
            { y: "-40vh", autoAlpha: 0, duration: 0.5, ease: "power2.in" },
            Math.max(0, wait - 0.07),
          )
          .to(last, { ...gone, duration: time, ease: "travel" }, wait);
    };
    ways.current = {
      cover: (href) =>
        new Promise((done) => {
          if (calm()) return done();
          busy = true;
          word.replaceChildren(
            ...[...(names[href.replace(/^\/|#.*$/g, "").split("/")[0]] ?? "Ahsan Ullah")].map((c) => {
              const i = document.createElement("i");
              i.textContent = c === " " ? "\u00a0" : c;
              return i;
            }),
          );
          gsap.killTweensOf([...all, ".veil-mark", mark]);
          gsap.set(".veil-mark", { y: 0, autoAlpha: 1 });
          rise(gsap.timeline(), 0.62, 0.075)
            .fromTo(
              mark,
              { scale: 0, rotate: -120 },
              { scale: 1, rotate: 0, duration: 0.7, ease: "back.out(1.7)" },
              0.5,
            )
            .fromTo(
              word.children,
              { yPercent: 120 },
              { yPercent: 0, duration: 0.6, stagger: 0.022, ease: "settle" },
              0.62,
            )
            .call(() => done(), [], 1.12);
        }),
      lift: () => lift(),
    };

    // The first visit.
    const box = load.current!;
    // On a slow line the style sheet has shown the page by now (`load-end`), so nothing goes over it again.
    if (calm() || performance.now() > 5000) {
      box.remove();
      free();
      return () => {
        ways.current = null;
      };
    }
    box.style.animation = "none";
    scroller.lenis?.stop();
    const num = box.querySelector("b")!,
      ink = box.querySelector<SVGPathElement>(".load-letter")!,
      leafy = box.querySelector<SVGPathElement>(".load-leaf")!,
      hero = document.querySelector(".hero");
    let aim = 12,
      now = 0,
      ended = false;
    const bump = (v: number) => {
        aim = Math.max(aim, v);
      },
      live = () => bump(100);
    // The letters are enough for a page. The pictures further down come in their own time, only the room of the first page is worth a wait.
    void document.fonts.ready.then(() => bump(hero && !hero.matches(".is-on, .is-plain") ? 70 : 100));
    window.addEventListener("hero-live", live);
    // Nobody waits longer than this, whatever is still on its way. The time that the page needed to arrive counts too.
    const limit = window.setTimeout(live, Math.max(500, 1700 - performance.now()));
    const tick = (_: number, ms: number) => {
      now += Math.min(aim - now, Math.max(1.5, (aim - now) * 0.14) * Math.min(3, ms / 16.7));
      num.textContent = String(Math.round(now)).padStart(2, "0");
      // First the letter is drawn, then its colour fills it, and the orange stroke is pulled through it from left to right. The logo is whole at 100.
      ink.style.strokeDashoffset = String(1 - part(now, 0, 62));
      ink.style.fillOpacity = String(part(now, 46, 70));
      leafy.style.clipPath = `inset(-20% ${((1 - part(now, 68, 99)) * 104 - 4).toFixed(2)}% -20% -4%)`;
      if (now < 99.6 || ended) return;
      ended = true;
      num.textContent = "100";
      gsap.ticker.remove(tick);
      // The whole logo stands for a moment before the sheets come.
      leafy.style.clipPath = "none";
      const logo = box.querySelector("svg");
      gsap.set(".veil-mark", { autoAlpha: 0 });
      gsap
        .timeline()
        .to(logo, { scale: 1.07, duration: 0.14, ease: "power2.out" })
        .to(logo, { scale: 1, duration: 0.3, ease: "back.out(2.6)" })
        .add(rise(gsap.timeline(), 0.5, 0.05), 0.18)
        .set(box, { display: "none" })
        .call(() => {
          free();
          busy = true;
          lift(0, 0.56);
        });
    };
    gsap.ticker.add(tick);
    return () => {
      clearTimeout(limit);
      gsap.ticker.remove(tick);
      window.removeEventListener("hero-live", live);
      ways.current = null;
    };
  }, [ways]);

  return (
    <>
      <div ref={load} className="load" role="status">
        <span className="sr">The site is loading</span>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <path className="load-letter" pathLength={1} d={letter} />
          <path className="load-leaf" d={leaf} />
        </svg>
        <b aria-hidden="true">00</b>
      </div>
      <noscript>
        <style>{".load{display:none}"}</style>
      </noscript>
      <div ref={root} className="veil" aria-hidden="true">
        {sheets.map((c) => (
          <div key={c} className="veil-sheet" style={{ background: c }} />
        ))}
        <div className="veil-mark">
          <svg viewBox="0 0 100 100">
            <path d={letter} fill="#f1ebe2" />
            <path d={leaf} fill="#ff6b2c" />
          </svg>
          <p className="veil-word" />
        </div>
      </div>
    </>
  );
}
