"use client";
import { useEffect, useRef } from "react";
import { site } from "@/data/site";
import { calm, gsap, ScrollTrigger, SplitText } from "@/lib/motion";
import type { BadgeStage } from "@/three/badgeScene";
import { mount } from "@/three/kit";
import type { KnitInput } from "@/three/knitScene";
import { point } from "./Cursor";
import { hasGraphics } from "./painter";
import { Path } from "./Path";
import { Button } from "./Shell";

const lead =
  "Hi, I am Ahsan. I build 3D websites that people remember, and AI automation that takes the boring work away.";

/** The person: his card on a strap that the visitor can swing and turn over, and his way so far. */
export function About() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = root.current!,
      canvas = el.querySelector<HTMLCanvasElement>(".about-card canvas")!,
      place = el.querySelector<HTMLElement>(".about-me")!,
      cloth = el.querySelector<HTMLCanvasElement>(".about-cloth canvas")!;
    if (calm()) return;
    const ctx = gsap.context(() => {
      // Every word is faint first and gets its full colour when the scroll reaches it, one after the other.
      const light = (words: gsap.TweenTarget, trigger: Element) =>
        gsap.fromTo(
          words,
          { opacity: 0.16 },
          {
            opacity: 1,
            duration: 0.5,
            stagger: 0.1,
            ease: "none",
            scrollTrigger: { trigger, start: "top 86%", end: "bottom 56%", scrub: 0.35 },
          },
        );
      const first = el.querySelector(".about-lead")!;
      light(first.querySelectorAll("b span"), first);
      el.querySelectorAll<HTMLElement>(".about-text").forEach((p) =>
        light(SplitText.create(p.firstElementChild!, { type: "words", aria: "none" }).words, p),
      );
    }, el);
    let off = () => {};
    if (hasGraphics()) {
      const input: KnitInput = { on: 0, move: 0, nx: 0, ny: 0 };
      const noCloth = mount(
        cloth,
        async () => (await import("@/three/knitScene")).knitScene(cloth, input),
        () => el.classList.add("is-knit"),
        "120% 0px",
      );
      const roll = () => {
        const top = el.getBoundingClientRect().top / innerHeight;
        input.on = Math.min(1, Math.max(0, (1 - top) / 0.95));
        input.move = -top;
      };
      const hand = (e: PointerEvent) => {
          if (e.pointerType !== "mouse") return;
          const b = cloth.getBoundingClientRect();
          input.nx = ((e.clientX - b.left) / b.width) * 2 - 1;
          input.ny = 1 - ((e.clientY - b.top) / b.height) * 2;
        },
        gone = () => {
          input.nx = input.ny = 0;
        };
      gsap.ticker.add(roll);
      el.addEventListener("pointermove", hand);
      el.addEventListener("pointerleave", gone);
      let stage: BadgeStage | null = null,
        down: { x: number; y: number; far: number } | null = null;
      const text = {
        name: site.name,
        role: ["Full Stack Developer", "& AI Engineer"] as [string, string],
        place: `${site.city}, ${site.country}`,
        phone: site.whatsapp.label,
        mail: site.email,
      };
      const field = () => {
        const p = place.getBoundingClientRect(),
          c = canvas.getBoundingClientRect();
        return {
          x: p.left + p.width / 2 - c.left - c.width / 2,
          wide: p.width,
          tall: place.offsetHeight,
        };
      };
      const stop = mount(
        canvas,
        async () => (stage = await (await import("@/three/badgeScene")).badgeScene(canvas, text, field)),
        () => {
          el.classList.add("is-on");
          // After a refresh or a fast scroll the visitor is already here when the card is ready.
          const r = place.getBoundingClientRect();
          if (r.top < innerHeight * 0.8 && r.bottom > innerHeight * 0.2) stage?.drop();
        },
        "80% 0px",
      );
      const at = (e: PointerEvent): [number, number] => {
        const r = canvas.getBoundingClientRect();
        return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2];
      };
      // The canvas lies over the words, so it only takes the pointer while the card is under it.
      const free = () => {
        point(canvas, "");
        canvas.style.pointerEvents = "";
      };
      let held = 0,
        taken = false;
      const press = (e: PointerEvent) => {
        taken = false;
        const p = at(e);
        if (e.button || !stage?.pick(...p)) return;
        taken = true;
        down = { x: e.clientX, y: e.clientY, far: 0 };
        held = performance.now();
        stage.grab(...p);
        if (e.pointerType === "mouse") {
          e.preventDefault();
          point(canvas, "grabbing");
        }
        window.addEventListener("pointermove", pull);
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", cancel);
      };
      const pull = (e: PointerEvent) => {
        if (!down) return;
        down.far = Math.max(down.far, Math.hypot(e.clientX - down.x, e.clientY - down.y));
        stage?.drag(...at(e));
      };
      const look = (e: PointerEvent) => {
        if (down || !stage || e.pointerType !== "mouse") return;
        if (!stage.pick(...at(e))) return free();
        canvas.style.pointerEvents = "auto";
        point(canvas, "grab", "Pull me or click");
      };
      const cancel = () => {
        down = null;
        stage?.let();
        window.removeEventListener("pointermove", pull);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", cancel);
        free();
      };
      const up = () => {
        if (down && down.far < 7) stage?.flip();
        cancel();
      };
      // A finger that rests on the card for a moment holds it, and then it follows in every direction. A quick swipe scrolls the page.
      const touch = (e: TouchEvent) => {
        if (down && e.cancelable && (down.far > 10 || performance.now() - held > 160)) e.preventDefault();
      };
      // A tap on the card must not open a link that lies under it.
      const click = (e: MouseEvent) => {
        if (!taken) return;
        taken = false;
        e.preventDefault();
        e.stopPropagation();
      };
      const seen = new IntersectionObserver(
        ([e]) => {
          if (e.isIntersecting) stage?.drop();
        },
        { threshold: [0.15, 0.3, 0.5] },
      );
      seen.observe(place);
      el.addEventListener("pointerdown", press);
      el.addEventListener("pointermove", look);
      el.addEventListener("pointerleave", free);
      el.addEventListener("touchmove", touch, { passive: false });
      el.addEventListener("click", click, { capture: true });
      el.classList.add("is-3d-card");
      off = () => {
        noCloth();
        gsap.ticker.remove(roll);
        el.removeEventListener("pointermove", hand);
        el.removeEventListener("pointerleave", gone);
        el.classList.remove("is-knit");
        stop();
        seen.disconnect();
        el.classList.remove("is-3d-card", "is-on");
        cancel();
        el.removeEventListener("pointerdown", press);
        el.removeEventListener("pointermove", look);
        el.removeEventListener("pointerleave", free);
        el.removeEventListener("touchmove", touch);
        el.removeEventListener("click", click, { capture: true });
      };
    }
    ScrollTrigger.refresh();
    return () => {
      off();
      ctx.revert();
    };
  }, []);
  return (
    <section ref={root} id="about" className="about">
      <div className="about-cloth" aria-hidden="true">
        <canvas />
      </div>
      <div className="about-say">
        <h2 data-rise>About me</h2>
        <p className="about-lead">
          <span className="sr">{lead}</span>
          <b aria-hidden="true">
            {lead.split(" ").map((w, i) => (
              <span key={i}>{w} </span>
            ))}
          </b>
        </p>
        <p className="about-text">
          <span>
            I live in {site.city}, {site.country}, and I work with people{" "}
            <strong>anywhere in the world</strong>. I have been building for the web for{" "}
            <strong>three years</strong>.
          </span>
        </p>
        <p className="about-text">
          <span>
            I do the whole job: the plan, the design, the code and the launch. You talk to{" "}
            <strong>one person</strong> from start to end, and that person knows every part of your project.
          </span>
        </p>
        <p className="about-text">
          <span>
            AI automation can do much more than one job. It can be a <strong>customer support agent</strong>{" "}
            that answers your customers at any hour, takes their orders and calls you when it needs a person.
          </span>
        </p>
        <div className="acts">
          <Button href={site.cv} tone="ink">
            Download my CV
          </Button>
          <a className="more" href={site.github} target="_blank" rel="noreferrer">
            See my GitHub
          </a>
        </div>
        <h3 className="path-head">How I got here</h3>
        <Path />
      </div>
      <div className="about-card" aria-hidden="true">
        <canvas />
      </div>
      <div className="about-me">
        <img
          src="/me/ahsan-laptop.webp"
          width={832}
          height={1513}
          alt="Ahsan Ullah standing with a laptop under his arm"
          loading="lazy"
        />
      </div>
    </section>
  );
}

/** A list of questions. Only one answer is open at a time. */
export const Questions = ({
  list,
  title,
  children,
}: {
  list: { q: string; a: string }[];
  title: string;
  children?: React.ReactNode;
}) => (
  <section id="questions" className="faq">
    <div>
      <h2 data-rise>{title}</h2>
      {children}
    </div>
    <div>
      {list.map((f, i) => (
        <details key={f.q} name="faq" open={i === 0}>
          <summary>
            {f.q}
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 4v16M4 12h16" />
            </svg>
          </summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  </section>
);
