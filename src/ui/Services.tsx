"use client";
import { useEffect, useRef } from "react";
import { calm, gsap, scrollToY, ScrollTrigger } from "@/lib/motion";
import { magnet, makeSpring } from "@/lib/magnet";
import { walkInSteps } from "@/lib/steps";
import { services } from "@/data/services";
import { mount } from "@/three/kit";
import type { LaptopInput, LaptopStage } from "@/three/laptopScene";
import { point as aim } from "./Cursor";
import { hasGraphics } from "./painter";
import { Go } from "./Shell";
import { Stops } from "./Stops";
import { smooth } from "./wallFlat";

/** Screens of scrolling until the lid is open, and then for each service. The height in styles/services.css follows these. */
const IN = 1.1,
  FIRST = 0.3,
  TURN = 0.62,
  N = services.length;
/** The place of a service, in screens from the top of the section. */
const place = (i: number) => IN + FIRST + i * TURN;

function run(el: HTMLElement) {
  const q = <T extends Element = HTMLElement>(s: string) => [...el.querySelectorAll<T>(s)];
  const canvas = q<HTMLCanvasElement>("canvas")[0],
    grounds = q(".make-ground i"),
    rows = q(".make-words p"),
    texts = q(".make-list > li"),
    tabs = q(".make-tabs button"),
    bar = q(".make-tabs")[0],
    head = q(".big")[0],
    html = document.documentElement;
  const input: LaptopInput = { rise: 0, open: 0, at: 0, turn: 0, pop: 1, nx: 0, ny: 0 };
  let stage: LaptopStage | null = null,
    near = false,
    on = -2,
    inside = false,
    last = -1,
    fresh = true,
    run = 0;
  const spring = makeSpring(62, 14.5);
  const box = el.querySelector<HTMLElement>(".make-stage")!;
  /** The height of one screen. On a phone it stays the same while the address bar comes and goes. */
  const screen = () => box.offsetHeight;
  el.classList.add("is-3d");
  const stop = mount(
    canvas,
    async () =>
      (stage = await (
        await import("@/three/laptopScene")
      ).laptopScene(
        canvas,
        input,
        services.map((s) => s.ground),
      )),
    () => el.classList.add("is-on"),
    "260% 0px",
  );

  const walk = walkInSteps({
    stops: () => services.map((_, i) => Math.round(el.offsetTop + place(i) * screen())),
    shown: (i) => i === on && Math.abs(input.at - i) < 0.05 && input.open > 0.98,
  });
  const colour = (yes: boolean) => {
    if (yes === inside) return;
    inside = yes;
    // On a coloured ground the tag of the menu and the marks of the cursor turn cream.
    if (yes) {
      html.style.setProperty("--tag", "var(--oat)");
      html.style.setProperty("--tint", "#f1ebe2");
    } else {
      html.style.removeProperty("--tag");
      html.style.removeProperty("--tint");
    }
  };
  const tick = (_ = 0, ms = 16) => {
    if (!near) return;
    const r = el.getBoundingClientRect(),
      real = -r.top / screen();
    // Whoever scrolls fast still sees the laptop stand there and open: up to the first service the scene has its own top speed.
    if (fresh) run = real > 1 ? real : Math.min(real, 0);
    else if (real <= run || run >= IN + 0.2) run = real;
    else run = Math.min(real, Math.max(run, 0) + (Math.min(ms, 60) / 1000) * 1.15);
    const gone = run,
      x = Math.min(N - 1, Math.max(0, (gone - IN - FIRST) / TURN));
    colour(gone > 0.95 && r.bottom > 60);
    // A turn is never faster than the eye can follow, also after a hard turn of the wheel. Only a jump over many services goes faster.
    const next = walk.goal(),
      goal = next < 0 ? magnet(x) : next,
      at = fresh ? goal : spring(input.at, goal, ms, Math.max(2.6, Math.abs(goal - input.at) * 2.6));
    fresh = false;
    if (gone === last && at === input.at) return;
    last = gone;
    input.rise = gone + 1;
    el.classList.toggle("is-near", gone > 0.6);
    input.open = Math.min(1, Math.max(0, (gone - 0.1) / 0.95));
    input.at = at;
    const start = smooth((gone - 0.55) / 0.6),
      up = smooth((gone - 0.35) / 0.45);
    head.style.opacity = String(1 - up);
    head.style.transform = `translateY(${-up * 18}vh)`;
    head.style.visibility = up > 0.99 ? "hidden" : "";
    const wide = innerWidth > innerHeight,
      cx = wide ? 70 : 50,
      cy = wide ? 52 : 40;
    grounds.forEach((g, i) => {
      const t = i ? Math.min(1, Math.max(0, (input.at - i + 1) * 1.25 - 0.12)) : start,
        next = i < N - 1 && input.at - i > 0.99;
      g.style.visibility = t > 0 && !next ? "visible" : "hidden";
      if (t > 0) g.style.clipPath = t >= 1 ? "none" : `circle(${(t * t * 125).toFixed(2)}% at ${cx}% ${cy}%)`;
    });
    rows.forEach((p, i) => {
      const d = i - input.at,
        seen = Math.abs(d) < 0.98 && start > 0.02;
      p.style.visibility = seen ? "visible" : "hidden";
      if (!seen) return;
      const y = i === 0 && input.at < 0.001 ? (1 - start) * 110 : d * 112;
      (p.firstChild as HTMLElement).style.transform =
        `translate3d(${(2.4 - ((gone - IN - i * TURN) / TURN) * 8).toFixed(3)}%, ${y.toFixed(2)}%, 0) skewX(${(-d * 14).toFixed(2)}deg)`;
    });
    tabs.forEach((b, i) =>
      b.style.setProperty("--done", String(Math.min(1, Math.max(0, (gone - place(i - 0.5)) / TURN)))),
    );
    const i = start > 0.8 ? Math.round(input.at) : -1;
    if (i !== on) {
      on = i;
      texts.forEach((t, n) => {
        t.classList.toggle("is-on", n === i);
        t.classList.toggle("is-past", n < i);
      });
      tabs.forEach((b, n) => b.setAttribute("aria-current", String(n === i)));
      bar.classList.toggle("is-on", i >= 0);
      if (i >= 0) el.style.setProperty("--fg", services[i].text);
    }
  };
  const seen = new IntersectionObserver(
    ([e]) => {
      near = e.isIntersecting;
      if (near) {
        last = -1;
        fresh = true;
        tick();
      } else colour(false);
    },
    { rootMargin: "20% 0px" },
  );
  seen.observe(el);
  gsap.ticker.add(tick);

  const goTo = (i: number, s = 1.2) => scrollToY(el.offsetTop + place(i) * screen(), s);
  const jump = tabs.map((b, i) => {
    const f = () => goTo(i);
    b.addEventListener("click", f);
    return f;
  });
  const follow = (e: FocusEvent) => {
    const i = texts.findIndex((t) => t.contains(e.target as Node));
    if (i >= 0 && i !== on && (e.target as HTMLElement).matches(":focus-visible")) goTo(i, 0.8);
  };
  el.addEventListener("focusin", follow);

  // The laptop can be turned by hand, and it swings back. A click pulls the parts into the screen and throws them out again.
  let grab: { x: number; turn: number; far: number } | null = null;
  const over = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect(),
      x = ((e.clientX - r.left) / r.width) * 2 - 1,
      y = 1 - ((e.clientY - r.top) / r.height) * 2;
    input.nx = x;
    input.ny = -y;
    return !!stage?.pick(x, y);
  };
  const down = (e: PointerEvent) => {
    if (e.button || !over(e)) return;
    gsap.killTweensOf(input, "turn");
    grab = { x: e.clientX, turn: input.turn, far: 0 };
    canvas.setPointerCapture(e.pointerId);
    aim(canvas, "grabbing");
  };
  const move = (e: PointerEvent) => {
    if (grab) {
      const d = e.clientX - grab.x;
      grab.far = Math.max(grab.far, Math.abs(d));
      input.turn = grab.turn + (d / innerWidth) * 5;
      return;
    }
    if (e.pointerType === "mouse") {
      const hit = over(e);
      aim(canvas, hit ? "grab" : "", hit ? "Turn me" : "");
    }
  };
  const up = () => {
    if (!grab) return;
    if (grab.far < 7)
      gsap
        .timeline()
        .to(input, { pop: 0, duration: 0.32, ease: "power2.in" })
        .to(input, { pop: 1, duration: 1, ease: "power2.out" });
    // It swings back the short way round.
    const full = Math.PI * 2,
      home = Math.round(input.turn / full) * full;
    gsap.to(input, {
      turn: home,
      duration: 1.5,
      ease: "elastic.out(1, 0.55)",
      onComplete: () => {
        input.turn = 0;
      },
    });
    grab = null;
    aim(canvas, "");
  };
  const leave = () => {
    input.nx = input.ny = 0;
    aim(canvas, "");
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("pointerleave", leave);
  ScrollTrigger.refresh();
  return () => {
    stop();
    walk.end();
    seen.disconnect();
    gsap.ticker.remove(tick);
    gsap.killTweensOf(input);
    colour(false);
    tabs.forEach((b, i) => b.removeEventListener("click", jump[i]));
    el.removeEventListener("focusin", follow);
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", up);
    canvas.removeEventListener("pointercancel", up);
    canvas.removeEventListener("pointerleave", leave);
    head.removeAttribute("style");
    el.classList.remove("is-3d", "is-on");
  };
}

/** What he can be hired for. One laptop shows all of it: it opens, turns once for every service, and the work comes out of its screen. */
export function Services() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = root.current!;
    if (calm() || !hasGraphics()) {
      el.style.height = "auto";
      return () => {
        el.style.height = "";
      };
    }
    return run(el);
  }, []);
  return (
    <section ref={root} id="services" className="make" style={{ "--turns": N - 1 } as React.CSSProperties}>
      <div className="make-stage">
        <div className="make-ground" aria-hidden="true">
          {services.map((s) => (
            <i key={s.word} style={{ background: s.ground }} />
          ))}
        </div>
        <div className="make-words" aria-hidden="true">
          {services.map((s) => (
            <p key={s.word} style={{ color: s.ink }}>
              <span>
                {s.word} {s.word}
              </span>
            </p>
          ))}
        </div>
        {/* Stands in for the laptop until the real one is ready. */}
        <img
          className="make-first"
          src="/services/laptop.webp"
          width={1600}
          height={900}
          alt=""
          loading="lazy"
        />
        <canvas aria-hidden="true" />
        <h2 className="big">What I can do for you</h2>
        <ol className="make-list">
          {services.map((s) => (
            <li key={s.word} style={{ "--room": s.ground } as React.CSSProperties}>
              {/* Shown where the laptop is not: on reduced motion and on computers without 3D. */}
              <img src={s.flat} width={1440} height={900} alt="" loading="lazy" />
              <h3>
                {s.t.slice(0, -s.mark.length)}
                <mark>{s.mark}</mark>
              </h3>
              <p className="lead">{s.d}</p>
              <ul>
                {s.get.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
              <Go className="more" href={s.see[1]}>
                {s.see[0]}
              </Go>
            </li>
          ))}
        </ol>
        <div className="make-tabs">
          {services.map((s) => (
            <button type="button" key={s.word}>
              <span>{s.word}</span>
            </button>
          ))}
        </div>
      </div>
      <Stops at={services.map((_, i) => place(i))} />
    </section>
  );
}
