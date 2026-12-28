"use client";
import { useEffect, useRef } from "react";
import { calm, gsap } from "@/lib/motion";

/** A 3D scene tells the cursor what is under it: which arrow to show, and a short word beside it. */
export function point(el: HTMLElement, cur: "" | "pointer" | "grab" | "grabbing", say = "") {
  if (el.dataset.cur !== cur) el.dataset.cur = cur;
  if (el.dataset.say !== say) el.dataset.say = say;
}

/**
 * The arrow itself is a drawn system cursor, so it never lags. Around it run four corner marks, like the
 * viewfinder of a camera: they trail the arrow and lock on to whatever can be clicked.
 */
export function Cursor() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (calm() || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const el = root.current!,
      marks = [...el.querySelectorAll<HTMLElement>("i")],
      word = el.querySelector<HTMLElement>("b")!;
    const now = { l: 0, t: 0, r: 0, b: 0 };
    let x = 0,
      y = 0,
      on = false,
      down = 0,
      target: HTMLElement | null = null,
      scene: HTMLElement | null = null,
      wide = 0,
      last = "";
    const look = (t: EventTarget | null) => {
      const n = t instanceof Element ? t : null;
      // The robot is a button, but he moves too much for a frame: he is treated like a scene.
      const bot = n?.closest<HTMLElement>("[data-robot]");
      target = bot ? null : (n?.closest<HTMLElement>("a, button, summary, [data-lock]") ?? null);
      scene = bot?.parentElement?.querySelector("canvas") ?? n?.closest<HTMLElement>("canvas") ?? null;
      el.classList.toggle("is-off", !!n?.closest("input, textarea, select"));
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      if (!on) {
        on = true;
        Object.assign(now, { l: x, r: x, t: y, b: y });
        el.classList.add("is-on");
      }
      look(e.target);
    };
    const tick = (_: number, ms: number) => {
      if (!on) return;
      const k = 1 - Math.exp(-Math.min(ms, 50) / (target ? 55 : 75)),
        say = scene?.dataset.say ?? "",
        hot = !!say || !!scene?.dataset.cur;
      let l: number, t: number, r: number, b: number;
      const box = target?.isConnected ? target.getBoundingClientRect() : null;
      if (box && box.width && box.width < innerWidth * 0.75 && box.height < innerHeight * 0.6) {
        const p = 7 - down * 5;
        // The frame leans a little towards the arrow.
        const dx = (x - box.left - box.width / 2) * 0.05,
          dy = (y - box.top - box.height / 2) * 0.08;
        l = box.left - p + dx;
        r = box.right + p + dx;
        t = box.top - p + dy;
        b = box.bottom + p + dy;
      } else {
        const s = (hot ? 34 : 15) * (1 - down * 0.35),
          cx = x + (hot ? 0 : 9),
          cy = y + (hot ? 0 : 11);
        l = cx - s;
        r = cx + s;
        t = cy - s;
        b = cy + s;
      }
      now.l += (l - now.l) * k;
      now.r += (r - now.r) * k;
      now.t += (t - now.t) * k;
      now.b += (b - now.b) * k;
      const at = [now.l, now.t, now.r, now.b].map((n) => n.toFixed(1)).join();
      if (at !== last) {
        last = at;
        const spots = [
          [now.l, now.t],
          [now.r, now.t],
          [now.r, now.b],
          [now.l, now.b],
        ];
        marks.forEach((m, i) => {
          m.style.transform = `translate3d(${spots[i][0]}px, ${spots[i][1]}px, 0) rotate(${i * 90}deg)`;
        });
        // At the right edge of the screen the word goes to the other side.
        const right = now.r + 8 + wide < innerWidth - 6;
        word.style.transform = `translate3d(${right ? now.r + 8 : now.l - 8 - wide}px, ${now.t - 4}px, 0)`;
      }
      if (word.textContent !== say && say) {
        word.textContent = say;
        wide = word.offsetWidth;
        last = "";
      }
      word.classList.toggle("is-on", !!say && !target);
    };
    const press = () => {
        down = 1;
      },
      lift = () => {
        down = 0;
      },
      out = () => {
        on = false;
        el.classList.remove("is-on");
      };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", lift);
    window.addEventListener("pointercancel", lift);
    document.documentElement.addEventListener("pointerleave", out);
    // Scrolling moves the page under a resting arrow.
    const scroll = () => {
      if (on) look(document.elementFromPoint(x, y));
    };
    window.addEventListener("scroll", scroll, { passive: true });
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", lift);
      window.removeEventListener("pointercancel", lift);
      document.documentElement.removeEventListener("pointerleave", out);
      window.removeEventListener("scroll", scroll);
    };
  }, []);
  return (
    <div ref={root} className="aim" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      <b />
    </div>
  );
}
