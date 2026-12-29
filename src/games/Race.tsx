"use client";
import { useEffect, useRef, useState } from "react";
import { play } from "@/lib/sounds";
import { best } from "./best";
import type { Cheer } from ".";

const LONG = 1200,
  NEAR = 7,
  LANES = [-0.62, 0, 0.62];
type Thing = { z: number; lane: number; key: boolean; gone?: boolean };
type Car = { z: number; v: number; x: number; lane: number; shake: number };
const car = (lane: number): Car => ({ z: 0, v: 0, x: LANES[lane], lane, shake: 0 });

/** A race against the robot over 1200 metres. Keys on the road make a car faster, blocks make it slow. */
export function Race({ cheer }: { cheer: Cheer }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    api = useRef({ start: () => {}, steer: (_: number) => {} });
  const [state, setState] = useState<"ready" | "run" | "end">("ready");
  const [line, setLine] = useState("Move left and right. Orange keys make you faster, blocks slow you down.");
  const [top, setTop] = useState(0);
  const tell = useRef(cheer);
  tell.current = cheer;

  useEffect(() => {
    setTop(best("race"));
    const c = canvas.current!,
      g = c.getContext("2d")!;
    let me = car(1),
      foe = car(2),
      things: Thing[] = [],
      time = 0,
      count = 0,
      mode: "ready" | "count" | "run" | "end" = "ready",
      frame = 0,
      last = 0,
      W = 1,
      H = 1;
    const size = () => {
      const dpr = Math.min(1.5, devicePixelRatio || 1),
        r = c.getBoundingClientRect();
      c.width = Math.max(1, Math.round(r.width * dpr));
      c.height = Math.max(1, Math.round(r.height * dpr));
      W = c.width;
      H = c.height;
      draw();
    };
    const lay = () => {
      things = [];
      for (let z = 60; z < LONG - 30; z += 17 + Math.random() * 13) {
        const a = Math.floor(Math.random() * 3);
        things.push({ z, lane: a, key: Math.random() < 0.42 });
        // Sometimes two lanes are closed, and there is always one way through.
        if (Math.random() < 0.3) things.push({ z, lane: (a + 1) % 3, key: false });
      }
    };

    /** Where a point of the road is on the picture. `d` is how far it is in front of the visitor. */
    const horizon = () => H * 0.36;
    const at = (x: number, d: number) => {
      const k = NEAR / (d + NEAR);
      return { x: W / 2 + (x - me.x * 0.35) * W * 0.62 * k, y: horizon() + (H * 0.94 - horizon()) * k, k };
    };
    const quad = (x1: number, x2: number, d1: number, d2: number, color: string) => {
      const a = at(x1, d1),
        b = at(x2, d1),
        e = at(x2, d2),
        f = at(x1, d2);
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.lineTo(e.x, e.y);
      g.lineTo(f.x, f.y);
      g.fill();
    };
    const box = (x: number, y: number, w: number, h: number, r: number, color: string) => {
      g.fillStyle = color;
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      g.fill();
    };
    const drive = (one: Car, d: number, body: string, dark: string, robot: boolean) => {
      const p = at(one.x, d),
        w = W * 0.2 * p.k,
        x = p.x - w / 2 + Math.sin(time * 50) * one.shake * w * 0.09,
        y = p.y - w * 0.62,
        lean = (LANES[one.lane] - one.x) * 0.16;
      g.save();
      g.translate(x + w / 2, p.y);
      g.rotate(lean);
      g.translate(-w / 2, -w * 0.62);
      box(-w * 0.03, w * 0.55, w * 1.06, w * 0.12, w * 0.06, "rgb(5 6 10 / .45)");
      box(w * 0.02, w * 0.36, w * 0.2, w * 0.28, w * 0.05, "#0d1019");
      box(w * 0.78, w * 0.36, w * 0.2, w * 0.28, w * 0.05, "#0d1019");
      box(0, w * 0.2, w, w * 0.36, w * 0.1, dark);
      box(0, w * 0.16, w, w * 0.32, w * 0.1, body);
      box(w * 0.18, -w * 0.06, w * 0.64, w * 0.3, w * 0.12, robot ? "#f1ebe2" : dark);
      if (robot) {
        // The back of his head, with the key on top.
        box(w * 0.47, -w * 0.2, w * 0.06, w * 0.16, w * 0.02, "#0d1019");
        box(w * 0.4, -w * 0.28, w * 0.2, w * 0.12, w * 0.04, "#ff6b2c");
      } else box(w * 0.25, -w * 0.01, w * 0.5, w * 0.16, w * 0.06, "#0d1019");
      for (const s of [0.07, 0.75]) box(w * s, w * 0.26, w * 0.18, w * 0.09, w * 0.03, "#ffd9c8");
      g.restore();
      return y;
    };
    function draw() {
      const h = horizon();
      g.fillStyle = "#1c2750";
      g.fillRect(0, 0, W, h);
      g.fillStyle = "#ff6b2c";
      g.beginPath();
      g.arc(W * (0.7 - me.x * 0.03), h * 0.8, H * 0.15, 0, 7);
      g.fill();
      // Two rows of hills go by at their own speed.
      for (const [far, high, color] of [
        [0.02, 0.17, "#2b3a78"],
        [0.05, 0.09, "#16204a"],
      ] as const) {
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(0, h + 1);
        for (let x = 0; x <= W; x += W / 40) {
          const q = x / W + me.x * far * 2 + far * 3;
          g.lineTo(x, h - H * high * (0.55 + 0.45 * Math.sin(q * 9 + high * 40) * Math.cos(q * 5)));
        }
        g.lineTo(W, h + 1);
        g.fill();
      }
      g.fillStyle = "#33437f";
      g.fillRect(0, h, W, H - h);
      const step = 12,
        first = -(me.z % (step * 2));
      for (let i = 9; i >= 0; i--) {
        const d = first + i * step * 2;
        quad(-6, 6, Math.max(-3, d), Math.max(-3, d + step), "#2b3970");
      }
      quad(-1.02, 1.02, -3, 220, "#f1ebe2");
      quad(-0.98, 0.98, -3, 220, "#12162a");
      for (let i = 13; i >= 0; i--) {
        const d = first + i * step;
        if (d + 5 > -3)
          for (const x of [-0.31, 0.31])
            quad(x - 0.012, x + 0.012, Math.max(-3, d), Math.max(-3, d + 5), "#aab0c2");
      }
      const goal = LONG - me.z;
      if (goal < 200)
        for (let i = 0; i < 8; i++)
          for (let j = 0; j < 2; j++)
            quad(
              -0.98 + i * 0.245,
              -0.98 + (i + 1) * 0.245,
              Math.max(-3, goal + j * 2),
              Math.max(-3, goal + j * 2 + 2),
              (i + j) % 2 ? "#0d1019" : "#f1ebe2",
            );
      const seen = things.filter((t) => !t.gone && t.z - me.z > -2.4 && t.z - me.z < 190);
      const all: { d: number; run: () => void }[] = seen.map((t) => ({
        d: t.z - me.z,
        run() {
          const p = at(LANES[t.lane], t.z - me.z),
            w = W * (t.key ? 0.1 : 0.17) * p.k,
            y = p.y - w * (t.key ? 1.25 + Math.sin(time * 5 + t.z) * 0.12 : 0.8);
          if (t.key) {
            box(p.x - w / 2, p.y - w * 0.1, w, w * 0.14, w * 0.07, "rgb(5 6 10 / .5)");
            box(p.x - w / 2, y + w * 0.14, w, w * 0.86, w * 0.2, "#a83c0c");
            box(p.x - w / 2, y, w, w * 0.84, w * 0.2, "#ff6b2c");
            box(p.x - w * 0.26, y + w * 0.34, w * 0.52, w * 0.12, w * 0.05, "#0d1019");
          } else {
            box(p.x - w / 2, y, w, w * 0.8, w * 0.07, "#8d97bd");
            box(p.x - w / 2, y, w, w * 0.2, w * 0.07, "#c7cee6");
            box(p.x - w * 0.36, y + w * 0.36, w * 0.72, w * 0.16, w * 0.04, "#1c2750");
          }
        },
      }));
      if (foe.z - me.z > -2.4)
        all.push({ d: foe.z - me.z, run: () => drive(foe, foe.z - me.z, "#5f9df2", "#23467e", true) });
      all.push({ d: 0, run: () => drive(me, 0, "#ff6b2c", "#a83c0c", false) });
      all.sort((a, b) => b.d - a.d).forEach((o) => o.run());
      // The way to the goal, with both cars on it.
      const l = W * 0.06,
        long = W * 0.88,
        r = H * 0.02;
      box(l, H * 0.05, long, r, r / 2, "rgb(241 235 226 / .3)");
      for (const [one, color] of [
        [foe, "#7cc0ff"],
        [me, "#ff6b2c"],
      ] as const) {
        g.fillStyle = color;
        g.beginPath();
        g.arc(l + Math.min(1, one.z / LONG) * long, H * 0.05 + r / 2, r * 1.15, 0, 7);
        g.fill();
      }
      if (mode === "count") {
        g.fillStyle = "#f1ebe2";
        g.font = `850 ${H * 0.3}px ${getComputedStyle(c).fontFamily}`;
        g.textAlign = "center";
        g.fillText(String(Math.ceil(count)), W / 2, H * 0.62);
      }
    }
    const roll = (one: Car, dt: number, most: number) => {
      one.v += (most - one.v) * dt * 0.55;
      one.z += one.v * dt;
      one.x += (LANES[one.lane] - one.x) * Math.min(1, dt * 11);
      one.shake = Math.max(0, one.shake - dt * 2.2);
    };
    const finish = () => {
      mode = "end";
      const won = me.z >= foe.z,
        old = best("race"),
        sec = Math.round(time * 10) / 10;
      const record = won && (!old || sec < old);
      if (won) setTop(best("race", sec, true));
      setLine(
        won
          ? `You win in ${sec} seconds.${record ? " That is your best time." : ""}`
          : "I was faster this time. Once more?",
      );
      setState("end");
      tell.current(won ? "lose" : "win");
    };
    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000 || 0.016);
      last = now;
      if (mode === "count") {
        const was = Math.ceil(count);
        count -= dt;
        if (Math.ceil(count) !== was) play(count <= 0 ? "hey" : "tick");
        if (count <= 0) mode = "run";
      } else if (mode === "run") {
        time += dt;
        const before = me.z;
        roll(me, dt, 47);
        // He is a little faster when he is behind, and a little lazy in front.
        roll(foe, dt, 45.6 + Math.max(-3.2, Math.min(3.4, (me.z - foe.z) * 0.05)));
        for (const t of things) {
          if (t.gone) continue;
          if (t.z > before - 0.5 && t.z <= me.z + 1.6 && Math.abs(LANES[t.lane] - me.x) < 0.36) {
            t.gone = true;
            if (t.key) {
              me.v = Math.min(66, me.v + 9);
              play("pop");
            } else {
              me.v *= 0.42;
              me.shake = 1;
              play("ouch");
            }
          }
        }
        // He sees a block early and changes the lane, but not every time.
        const block = things.find(
          (t) => !t.key && t.z > foe.z + 3 && t.z < foe.z + 24 && t.lane === foe.lane,
        );
        if (block && Math.random() < dt * 5) {
          const closed = things.filter((t) => t.z === block.z && !t.key).map((t) => t.lane),
            open = [0, 1, 2].filter((l) => !closed.includes(l) && Math.abs(l - foe.lane) < 2);
          if (open.length) foe.lane = open[0];
        }
        if (block && block.z - foe.z < 3.6 && !foe.shake) {
          foe.v *= 0.5;
          foe.shake = 1;
        }
        if (me.z >= LONG || foe.z >= LONG) finish();
      }
      draw();
      if (mode === "run" || mode === "count") frame = requestAnimationFrame(tick);
    };
    const steer = (n: number) => {
      if (mode !== "run") return;
      const lane = Math.max(0, Math.min(2, me.lane + n));
      if (lane !== me.lane) play("tick");
      me.lane = lane;
    };
    api.current = {
      steer,
      start() {
        cancelAnimationFrame(frame);
        me = car(1);
        foe = car(2);
        lay();
        time = 0;
        count = 3;
        mode = "count";
        setState("run");
        setLine("Left and right, with the buttons or the arrow keys.");
        play("tick");
        last = performance.now();
        frame = requestAnimationFrame(tick);
        c.focus({ preventScroll: true });
      },
    };
    const key = (e: KeyboardEvent) => {
      const n = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 }[e.key];
      if (!n || mode !== "run" || (e.target as HTMLElement).tagName === "INPUT") return;
      e.preventDefault();
      if (!e.repeat) steer(n);
    };
    const seen = new ResizeObserver(size);
    lay();
    foe.z = 5;
    seen.observe(c);
    window.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      window.removeEventListener("keydown", key);
    };
  }, []);

  return (
    <div className="g-race">
      <canvas
        ref={canvas}
        tabIndex={-1}
        role="img"
        aria-label="A road with three lanes, your orange car and the blue car of Enter"
        onPointerDown={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          api.current.steer(e.clientX - r.left < r.width / 2 ? -1 : 1);
        }}
      />
      <p className="g-line" aria-live="polite">
        {line}
        {!!top && <span>Best {top} s</span>}
      </p>
      {state === "run" ? (
        <div className="g-two">
          {[-1, 1].map((n) => (
            <button
              key={n}
              type="button"
              onPointerDown={() => api.current.steer(n)}
              onClick={(e) => e.detail || api.current.steer(n)}
            >
              {n < 0 ? "Left" : "Right"}
            </button>
          ))}
        </div>
      ) : (
        <button type="button" className="g-main" onClick={() => api.current.start()}>
          {state === "end" ? "Race again" : "Start"}
        </button>
      )}
    </div>
  );
}
