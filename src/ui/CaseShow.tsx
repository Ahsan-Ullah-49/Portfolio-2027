"use client";
import { useEffect, useRef, useState } from "react";
import { shotSrc, type Piece } from "@/data/work";
import { calm, gsap, ScrollTrigger, scrollToY } from "@/lib/motion";

const Phone = ({ name, alt }: { name: string; alt: string }) => (
  <span className="device-phone">
    <img src={shotSrc(name)} width={600} height={1298} alt={alt} loading="lazy" />
  </span>
);

/** The work on a screen, as large as the page. It stands up while it comes in, and a long site scrolls by itself inside it. */
export function CaseStage({ p }: { p: Piece }) {
  const root = useRef<HTMLDivElement>(null),
    [name, high] = p.tall ?? [p.shots[0], 900];
  useEffect(() => {
    if (calm()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".device",
        { rotateX: 34, scale: 0.86 },
        {
          rotateX: 0,
          scale: 1,
          ease: "none",
          scrollTrigger: { start: 0, end: () => innerHeight * 0.62, scrub: 0.3 },
        },
      );
      gsap.fromTo(
        ".device-phone",
        { yPercent: 46, rotate: 14 },
        {
          yPercent: 0,
          rotate: 5,
          ease: "none",
          scrollTrigger: { start: 0, end: () => innerHeight * 0.8, scrub: 0.6 },
        },
      );
      if (high > 900)
        gsap.fromTo(
          ".device img",
          { yPercent: 0 },
          {
            yPercent: -100 * (1 - 900 / high),
            ease: "none",
            scrollTrigger: { trigger: root.current, start: "top 45%", end: "bottom 45%", scrub: 0.4 },
          },
        );
    }, root);
    return () => ctx.revert();
  }, [high]);
  return (
    <div ref={root} className={`case-stage${p.phone ? " has-phone" : ""}`}>
      <div className="device">
        <div>
          <img src={shotSrc(name)} width={1440} height={high} alt={`The first screen of ${p.name}`} />
        </div>
      </div>
      {p.phone && <Phone name={p.phone} alt={`${p.name} on a phone`} />}
    </div>
  );
}

/** What the work does, one thing after the other. The words stand on the left, and the picture for them slides over the last one. */
export function CaseScenes({ p }: { p: Piece }) {
  const root = useRef<HTMLElement>(null),
    trigger = useRef<ScrollTrigger | null>(null),
    [at, setAt] = useState(0),
    count = p.scenes.length;
  useEffect(() => {
    const el = root.current!;
    if (calm() || !matchMedia("(min-width: 901px)").matches) return;
    el.classList.add("is-live");
    trigger.current = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (s) => {
        el.style.setProperty("--run", (s.progress * count).toFixed(3));
        setAt(Math.min(count - 1, Math.floor(s.progress * count)));
      },
    });
    return () => {
      trigger.current?.kill();
      trigger.current = null;
      el.classList.remove("is-live");
    };
  }, [count]);
  const jump = (i: number) => {
    const t = trigger.current;
    if (t) scrollToY(t.start + ((t.end - t.start) * (i + 0.4)) / count, 0.9);
  };
  return (
    <section ref={root} className="scenes" style={{ "--count": count } as React.CSSProperties}>
      <div className="scenes-hold">
        <h2>What it does</h2>
        <ol>
          {p.scenes.map((s, i) => (
            <li
              key={s.t}
              className={`scene${i === at ? " is-on" : i < at ? " is-past" : ""}`}
              style={{ "--i": i } as React.CSSProperties}
            >
              <div className="scene-say">
                <h3>
                  <button type="button" onClick={() => jump(i)} aria-current={i === at ? "step" : undefined}>
                    {s.t}
                  </button>
                </h3>
                <p>{s.d}</p>
              </div>
              <figure className={s.phones ? "scene-pic is-phones" : "scene-pic"}>
                {s.phones ? (
                  s.phones.map((n) => <Phone key={n} name={n} alt={`${p.name} on a phone: ${s.t}`} />)
                ) : (
                  <img
                    src={shotSrc(s.pic!)}
                    width={1440}
                    height={900}
                    alt={`${p.name}: ${s.t}`}
                    loading="lazy"
                  />
                )}
              </figure>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
