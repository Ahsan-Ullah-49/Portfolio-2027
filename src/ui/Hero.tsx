"use client";
import { useEffect, useRef } from "react";
import { site } from "@/data/site";
import { calm, gsap } from "@/lib/motion";
import { mount } from "@/three/kit";
import type { HeroInput, HeroStage } from "@/three/heroScene";
import { point } from "./Cursor";
import { hasGraphics } from "./painter";
import { Button } from "./Shell";
import { opened } from "./Veil";

/** What he builds: the words, their colour, the light they throw on the wall, and the sides of the letters of his name. */
const things = [
  ["websites", "#ff6b2c", "#ff8438", "#ff5714"],
  ["AI automation", "#35c46a", "#2fb862", "#128a43"],
  ["3D websites", "#4ba6ff", "#2f8ff0", "#1566c8"],
  ["web software", "#f6b73c", "#eda51f", "#c77f06"],
  ["UI/UX design", "#f0524a", "#e5383b", "#b3201f"],
];

/** His name in solid letters over the whole wall, he stands in front of it on the right, and the big line rolls through what he builds. */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = root.current!,
      canvas = el.querySelector("canvas")!,
      still = calm();
    const input: HeroInput = { nx: 0, ny: 0, out: 0, still };
    let stage: HeroStage | null = null,
      stop = () => {},
      inView = true;
    const live = !still && hasGraphics();
    el.dataset.view = live ? "live" : "still";
    // The room stays dark behind the loading screen. When the last sheet goes up, the light comes on and everything moves in.
    let met = false;
    const meet = () => {
      if (met) return;
      met = true;
      delete canvas.dataset.rest;
      stage?.open();
      text?.play();
    };
    const free = () => gsap.delayedCall(0.2, meet);
    if (live && !opened()) canvas.dataset.rest = "1";
    if (live)
      stop = mount(
        canvas,
        async () => (stage = await (await import("@/three/heroScene")).heroScene(canvas, input)),
        () => {
          el.classList.add("is-on");
          window.dispatchEvent(new Event("hero-live"));
          if (met) stage?.open();
        },
      );
    else el.classList.add("is-plain");

    // The words come out of the depth of the room, letter by letter, drift a little closer, and fly past the visitor.
    const rolls = gsap.utils.toArray<HTMLElement>(".roll > span", el);
    let at = 0;
    const roll = () => {
      if (!inView || !met || document.hidden) return;
      const from = rolls[at],
        to = rolls[(at = (at + 1) % rolls.length)];
      gsap
        .timeline()
        .to(from.children, {
          z: "1.6em",
          yPercent: -55,
          rotateX: 62,
          autoAlpha: 0,
          duration: 0.42,
          stagger: 0.018,
          ease: "power2.in",
        })
        .set(from, { visibility: "hidden" })
        .set(to, { visibility: "visible" }, 0.34)
        .fromTo(
          to.children,
          { z: "-5em", yPercent: 60, rotateX: -80, autoAlpha: 0 },
          {
            z: 0,
            yPercent: 0,
            rotateX: 0,
            autoAlpha: 1,
            duration: 1.05,
            stagger: 0.034,
            ease: "back.out(1.25)",
          },
          0.34,
        )
        .fromTo(to, { scale: 1 }, { scale: 1.03, duration: 3, ease: "none" }, 0.34);
      stage?.tint(things[at][2], things[at][3]);
      document.documentElement.style.setProperty("--tint", things[at][1]);
    };
    const timer = still ? 0 : window.setInterval(roll, 3400);
    let text: gsap.core.Tween | null = null;
    const ctx = gsap.context(() => {
      if (!still)
        text = gsap.from(".hero-text > *", {
          y: 34,
          autoAlpha: 0,
          duration: 1.1,
          stagger: 0.1,
          delay: 0.15,
          ease: "settle",
          paused: true,
        });
    }, el);

    const seen = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
    });
    seen.observe(el);
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse") {
        input.nx = e.clientX / innerWidth - 0.5;
        input.ny = (e.clientY - el.getBoundingClientRect().top) / el.clientHeight - 0.5;
      }
    };
    const leave = () => {
      input.nx = input.ny = 0;
    };
    const scroll = () => {
      input.out = Math.min(1, Math.max(0, scrollY / el.clientHeight));
    };
    const find = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      return (
        stage?.pick(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2) ??
        null
      );
    };
    const hover = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const id = find(e);
      stage?.over(id);
      point(canvas, id ? "pointer" : "", id ? (id.startsWith("letter") ? "Spin" : "Tap") : "");
    };
    const click = (e: MouseEvent) => {
      const id = find(e);
      if (id) return stage?.press(id);
      const r = canvas.getBoundingClientRect();
      stage?.bang(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    canvas.addEventListener("pointermove", hover);
    canvas.addEventListener("click", click);
    window.addEventListener("scroll", scroll, { passive: true });
    scroll();
    if (opened()) meet();
    else window.addEventListener("site-open", free, { once: true });
    return () => {
      gsap.killTweensOf(meet);
      window.removeEventListener("site-open", free);
      delete canvas.dataset.rest;
      el.classList.remove("is-plain");
      clearInterval(timer);
      stop();
      ctx.revert();
      seen.disconnect();
      el.classList.remove("is-on");
      rolls.forEach((r) => {
        gsap.killTweensOf([r, ...r.children]);
        gsap.set([r, ...r.children], { clearProps: "transform,visibility,opacity" });
      });
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("pointermove", hover);
      canvas.removeEventListener("click", click);
      window.removeEventListener("scroll", scroll);
    };
  }, []);

  return (
    <section ref={root} className="hero">
      <picture className="hero-still">
        <source media="(max-aspect-ratio: 19/20)" srcSet="/me/hero-phone.webp" />
        <img
          src="/me/hero.webp"
          width={1920}
          height={1080}
          alt="Ahsan Ullah in a rust, cream and navy sweater, beside his name in large 3D letters"
        />
      </picture>
      <canvas aria-hidden="true" />
      <div className="hero-text">
        <h1>
          <span className="sr">
            Ahsan Ullah, full stack developer and AI engineer. I build websites, AI automation, 3D websites,
            web software and UI/UX design.
          </span>
          <span aria-hidden="true">
            I build
            <br />
            <span className="roll">
              {things.map(([t, color]) => (
                <span key={t} style={{ "--c": color } as React.CSSProperties}>
                  {[...t].map((c, i) => (
                    <i key={i}>{c === " " ? "\u00a0" : c}</i>
                  ))}
                </span>
              ))}
            </span>
          </span>
        </h1>
        <p className="hero-say">
          I am a full stack developer and AI engineer from {site.country}. I build websites for businesses,
          and AI automation that does the daily work for them.
        </p>
        <div className="hero-act">
          <Button href="/#work">See my work</Button>
          <Button href={site.cv} tone="line">
            Download CV
          </Button>
        </div>
      </div>
    </section>
  );
}
