"use client";
import { useEffect, useRef } from "react";
import { path } from "@/data/path";
import { calm, gsap } from "@/lib/motion";
import { tileSmall } from "./painter";
import { Go } from "./Shell";

type Dot = { x: number; y: number };

/** A soft line through the middle of every patch, from one side to the other. */
function curve(dots: Dot[]) {
  let d = `M${dots[0].x} ${dots[0].y}`;
  for (let i = 1; i < dots.length; i++) {
    const a = dots[i - 1],
      b = dots[i],
      h = (b.y - a.y) * 0.55;
    d += ` C${a.x} ${a.y + h} ${b.x} ${b.y - h} ${b.x} ${b.y}`;
  }
  return d;
}

/** His way so far. A needle runs down the cloth with the scroll, and its thread sews one patch after the other. */
export function Path() {
  const root = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = root.current!,
      patches = [...el.querySelectorAll<HTMLElement>(".patch")],
      svg = el.querySelector("svg")!,
      // The first line is drawn as a mask, and uncovers the wool: a thick line and the twist on it.
      wool = [...svg.querySelectorAll<SVGPathElement>(".wool")],
      needle = svg.querySelector<SVGGElement>(".needle")!;
    if (calm()) {
      patches.forEach((p) => p.classList.add("is-sewn"));
    } else el.classList.add("is-live");
    let long = 0,
      steps: { at: number; x: number; y: number }[] = [],
      now = 0,
      near = false;
    const show = (at: number) => {
      wool[0].style.strokeDashoffset = String(long - at);
      const p = wool[0].getPointAtLength(at),
        q = wool[0].getPointAtLength(Math.max(0, at - 6)),
        turn = (Math.atan2(p.y - q.y, p.x - q.x) * 180) / Math.PI;
      needle.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${turn})`);
      needle.style.visibility = at > 8 && at < long - 4 ? "visible" : "hidden";
      patches.forEach((b) => b.classList.toggle("is-sewn", p.y > b.offsetTop + 26));
    };
    const fit = () => {
      const w = el.clientWidth,
        h = el.offsetHeight;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      const dots = [{ x: 14, y: 0 }];
      patches.forEach((b, i) => {
        const mid = b.offsetLeft + b.offsetWidth / 2;
        dots.push({ x: mid + (i % 2 ? -0.16 : 0.16) * b.offsetWidth, y: b.offsetTop + b.offsetHeight / 2 });
      });
      const d = curve(dots);
      wool.forEach((p) => p.setAttribute("d", d));
      long = wool[0].getTotalLength();
      wool[0].style.strokeDasharray = `${long} ${long}`;
      steps = Array.from({ length: 81 }, (_, i) => {
        const p = wool[0].getPointAtLength((long * i) / 80);
        return { at: (long * i) / 80, x: p.x, y: p.y };
      });
      show(calm() ? long : now);
    };
    const tick = (_: number, ms: number) => {
      if (!near || !steps.length) return;
      // The needle is always a little below the middle of the screen.
      const y = innerHeight * 0.74 - el.getBoundingClientRect().top;
      const i = steps.findIndex((s) => s.y > y);
      let goal = i < 0 ? long : 0;
      if (i > 0) {
        const a = steps[i - 1],
          b = steps[i];
        goal = a.at + ((b.at - a.at) * (y - a.y)) / (b.y - a.y || 1);
      }
      if (Math.abs(goal - now) < 0.3) return;
      now += (goal - now) * (1 - Math.exp(-Math.min(ms, 50) / 130));
      show(now);
    };
    const sizes = new ResizeObserver(fit);
    sizes.observe(el);
    const seen = new IntersectionObserver(([e]) => (near = e.isIntersecting), { rootMargin: "30% 0px" });
    seen.observe(el);
    if (!calm()) gsap.ticker.add(tick);
    return () => {
      sizes.disconnect();
      seen.disconnect();
      gsap.ticker.remove(tick);
      el.classList.remove("is-live");
    };
  }, []);
  return (
    <ol ref={root} className="path">
      <svg className="path-thread" aria-hidden="true">
        <mask id="path-drawn" maskUnits="userSpaceOnUse" x="-50" y="-50" width="4000" height="9000">
          <path className="wool" stroke="#fff" strokeWidth="16" />
        </mask>
        <g mask="url(#path-drawn)">
          <path className="wool wool-dark" />
          <path className="wool wool-twist" />
        </g>
        <g className="needle">
          <path
            d="M-4 -4.500H46C60 -4.500 78 -1.500 92 0 78 1.500 60 4.500 46 4.500H-4C-9 4.500 -9 -4.500 -4 -4.500ZM3 -1.700V1.700H20V-1.700Z"
            fillRule="evenodd"
          />
        </g>
      </svg>
      {path.map((s) => (
        <li
          key={s.t}
          className="patch"
          style={{ "--ground": s.ground, "--words": s.text } as React.CSSProperties}
        >
          <div>
            {s.pic ? (
              <img src={s.pic} width={1440} height={900} alt="" loading="lazy" />
            ) : (
              <span className="patch-tiles">
                {s.tiles!.map((id) => (
                  <img key={id} src={tileSmall(id)} width={208} height={208} alt="" loading="lazy" />
                ))}
              </span>
            )}
            <h4>{s.t}</h4>
            <p>{s.d}</p>
            {s.see && (
              <Go className="more" href={s.see[1]}>
                {s.see[0]}
              </Go>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
