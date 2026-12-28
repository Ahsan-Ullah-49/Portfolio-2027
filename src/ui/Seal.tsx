"use client";
import { useEffect, useRef } from "react";
import { calm, gsap } from "@/lib/motion";
import type { HireInput } from "@/three/hireScene";

/** A round sticker with a wavy edge, drawn on a field of 200 by 200. */
const shape = `M${Array.from({ length: 168 }, (_, i) => {
  const a = (i / 168) * Math.PI * 2,
    r = 90 + Math.cos(a * 14) * 6.5;
  return `${(100 + Math.cos(a) * r).toFixed(1)} ${(100 + Math.sin(a) * r).toFixed(1)}`;
}).join("L")}Z`;
/** What the sticker looks like over the wall, over a cream letter, over an orange letter, and over a link. */
const looks = [
  { word: ["Contact", "me"], face: "#ff6b2c", edge: "#8f2f06", ink: "#0d1019" },
  { word: ["Let's", "talk"], face: "#0d1019", edge: "#000000", ink: "#f1ebe2" },
  { word: ["Say", "hello"], face: "#ffc24a", edge: "#a86a05", ink: "#0d1019" },
  { word: ["", ""], face: "#f1ebe2", edge: "#9d927f", ink: "#0d1019" },
];

/**
 * The contact sticker of the last section. It waits on the wall, comes to the pointer on a soft spring, rolls like a wheel
 * and stretches with its speed. When something else comes under it, the new colour runs in from that side and the word changes.
 */
export function Seal({ input }: { input: HireInput }) {
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = root.current!,
      area = el.closest<HTMLElement>("section")!,
      stage = el.parentElement!,
      body = el.querySelector<HTMLElement>(".seal-body")!,
      faces = [...el.querySelectorAll<HTMLElement>(".seal-face")];
    if (calm()) return;
    const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
    let near = false,
      top = 0,
      look = 0,
      x = 0,
      y = 0,
      vx = 0,
      vy = 0,
      turn = 0,
      size = 1,
      grow = 0,
      press = 0,
      time = 0,
      held = false,
      last = { x: -1, y: -1 };
    const paint = (f: HTMLElement, n: number) => {
      const l = looks[n];
      f.style.setProperty("--face", l.face);
      f.style.setProperty("--edge", l.edge);
      f.style.color = l.ink;
      f.querySelectorAll("b").forEach((b, i) => {
        b.textContent = l.word[i];
      });
    };
    /** The other face comes on top, and its colour runs in from the side to which the sticker moves. */
    const change = (n: number) => {
      if (n === look) return;
      look = n;
      const old = faces[top],
        next = faces[(top = 1 - top)],
        speed = Math.hypot(vx, vy) || 1,
        from = `${(50 + (vx / speed) * 46).toFixed(0)}% ${(50 + (vy / speed) * 46).toFixed(0)}%`;
      gsap.killTweensOf([...faces, ...el.querySelectorAll("b")]);
      gsap.set(old, { zIndex: 0, clipPath: "circle(130% at 50% 50%)" });
      gsap.set(old.querySelectorAll("b"), { yPercent: 0, rotation: 0 });
      paint(next, n);
      gsap.set(next, { zIndex: 1 });
      gsap.fromTo(
        next,
        { clipPath: `circle(0% at ${from})` },
        { clipPath: `circle(130% at ${from})`, duration: 0.55, ease: "power2.inOut" },
      );
      gsap.fromTo(
        next.querySelectorAll("b"),
        { yPercent: 130, rotation: 14 },
        { yPercent: 0, rotation: 0, duration: 0.6, delay: 0.1, stagger: 0.06, ease: "back.out(2)" },
      );
    };
    paint(faces[0], 0);
    paint(faces[1], 1);
    gsap.set(faces[0], { zIndex: 1 });
    const tick = (_: number, ms: number) => {
      if (!near) return;
      const dt = Math.min(0.034, ms / 1000),
        s = stage.getBoundingClientRect(),
        a = area.getBoundingClientRect(),
        half = el.offsetWidth / 2;
      time += dt;
      const inside =
          mouse && last.x >= 0 && last.y > Math.max(0, a.top) && last.y < Math.min(innerHeight, a.bottom),
        under = inside ? document.elementFromPoint(last.x, last.y) : null;
      held = !!under && area.contains(under);
      const link = held && !!under!.closest("a, button"),
        hx = el.offsetLeft + half,
        hy = el.offsetTop + half;
      input.on = held && !link;
      if (held) {
        input.nx = ((last.x - s.left) / s.width) * 2 - 1;
        input.ny = 1 - ((last.y - s.top) / (s.height * 0.8)) * 2;
      }
      // Over a link it makes itself small and stands beside the pointer, so the link stays free.
      const tx = held ? last.x - s.left - hx + (link ? half * 0.62 : 0) : Math.sin(time * 0.9) * 5,
        ty = held ? last.y - s.top - hy + (link ? half * 0.62 : 0) : Math.cos(time * 0.7) * 7;
      vx += ((tx - x) * 120 - vx * 15) * dt;
      vy += ((ty - y) * 120 - vy * 15) * dt;
      x += vx * dt;
      y += vy * dt;
      turn += vx * dt * 0.42 + dt * 9;
      size += ((link ? 0.26 : 1) - size) * (1 - Math.exp(-11 * dt));
      grow += ((input.p > 0.12 || a.top < innerHeight * 0.3 ? 1 : 0) - grow) * (1 - Math.exp(-9 * dt));
      press *= Math.exp(-7 * dt);
      const way = Math.atan2(vy, vx),
        pull = Math.min(0.24, Math.hypot(vx, vy) / 5200),
        lean = Math.max(-18, Math.min(18, vx * 0.014)) + (held ? 0 : -9),
        k = size * grow * (1 - press * 0.26);
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      body.style.transform = `rotate(${way.toFixed(3)}rad) scale(${(k * (1 + pull)).toFixed(3)}, ${(k * (1 - pull * 0.8)).toFixed(3)}) rotate(${(-way).toFixed(3)}rad) rotate(${lean.toFixed(2)}deg)`;
      el.style.setProperty("--turn", `${turn.toFixed(1)}deg`);
      // Without a mouse the colour follows the scroll.
      change(link ? 3 : held ? input.under : mouse ? 0 : input.p < 0.5 ? 0 : input.p < 0.86 ? 2 : 1);
    };
    const move = (e: PointerEvent) => {
        if (e.pointerType === "mouse") last = { x: e.clientX, y: e.clientY };
      },
      out = () => {
        last = { x: -1, y: -1 };
      },
      down = () => {
        press = 1;
      };
    const seen = new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      if (!near) input.on = false;
    });
    seen.observe(area);
    gsap.ticker.add(tick);
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", out);
    area.addEventListener("pointerdown", down);
    area.classList.add("has-seal");
    return () => {
      seen.disconnect();
      gsap.ticker.remove(tick);
      gsap.killTweensOf([...faces, ...el.querySelectorAll("b")]);
      area.classList.remove("has-seal");
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", out);
      area.removeEventListener("pointerdown", down);
    };
  }, [input]);
  return (
    <span ref={root} className="seal" aria-hidden="true">
      <span className="seal-body">
        {[0, 1].map((i) => (
          <span key={i} className="seal-face">
            <svg viewBox="0 0 200 212">
              <g transform="translate(0 10)">
                <path className="seal-edge" d={shape} />
              </g>
              <path className="seal-top" d={shape} />
            </svg>
            <span>
              <i>
                <b />
              </i>
              <i>
                <b />
              </i>
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
