"use client";
import { useEffect, useRef, type Ref, type RefObject } from "react";
import { calm, gsap } from "@/lib/motion";
import { play as playSound, quiet, wake } from "@/lib/sounds";
import { mount } from "@/three/kit";
import type { ActName, Sound, Throw } from "@/three/robot/acts";
import type { Weather } from "@/three/robot/props";
import { LEVEL, type Mood, type Ride, type RobotInput, type RobotStage } from "@/three/robot/scene";
import { point } from "./Cursor";
import { hasGraphics } from "./painter";

/** What the talk can ask of the robot. Without `loud` he does it in silence. */
export type RobotApi = { play: (act: ActName, loud?: boolean, pick?: Throw) => void };

/** Small things he does on his own while nobody asks for anything. */
const alone: ActName[] = ["look", "drum", "search", "yawn", "sneeze", "duck", "boo", "look"],
  seated: ActName[] = ["look", "music", "yawn", "salute", "look"],
  shows: ActName[] = ["juggle", "type", "hop", "music", "skate", "umbrella", "walk"],
  /** What he likes to do in this weather. */
  outside: Record<Weather, ActName[]> = {
    "": [],
    winter: ["shiver", "snow", "drink"],
    summer: ["cool", "drink", "cool"],
    rain: ["umbrella", "sneeze"],
  },
  /** Acts that also look right while he only peeks over the edge. */
  small: ActName[] = ["look", "drum", "search", "yawn", "sneeze", "duck", "boo", "shock", "shiver", "cool"];
/** How fast he comes home, in pixels a second, and how often one hears a step. */
const pace: Record<Ride, [speed: number, steps: number]> = {
  walk: [1, 13],
  run: [1.9, 19],
  moon: [0.8, 7],
  skate: [1.7, 0],
  glide: [1.1, 0],
};
const any = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const SLEEPY = 32_000;

/**
 * The robot in the corner. He looks over the edge of the screen, comes up when the pointer is near, and sits on the
 * talk while it is open. The visitor can click him, stroke him, pick him up and throw him: then he walks home.
 */
export function Robot({
  ref,
  api,
  mood,
  weather,
  open,
  calling,
  onOpen,
}: {
  ref: Ref<HTMLButtonElement>;
  api: RefObject<RobotApi | null>;
  mood: Mood;
  weather: Weather;
  open: boolean;
  calling: boolean;
  onOpen: () => void;
}) {
  const hit = useRef<HTMLElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    stage = useRef<RobotStage | null>(null),
    input = useRef<RobotInput>({
      mood,
      weather,
      ride: "walk",
      place: "peek",
      px: 0,
      py: 0,
      vx: 0,
      vy: 0,
      wind: 0,
      pick: "rock",
    }),
    state = useRef({ open, calling, up: 0, carried: false, poke: () => {} });

  useEffect(() => {
    const s = state.current,
      i = input.current;
    i.mood = mood;
    i.weather = weather;
    s.open = open;
    s.calling = calling;
    if (i.place === "peek" || i.place === "stand" || i.place === "sit" || i.place === "sleep")
      i.place = open ? "sit" : "peek";
    // Without motion he still changes his pose, once.
    if (calm()) stage.current?.draw(0, 0.6);
  }, [mood, weather, open, calling]);

  useEffect(() => {
    if (!hasGraphics()) return;
    const c = canvas.current!,
      el = c.parentElement!,
      pad = hit.current!,
      i = input.current,
      s = state.current,
      still = calm();
    let loud = false,
      act: ActName | "" = "";

    /** Keeps him on his feet for some time. */
    const raise = (seconds: number) => (s.up = Math.max(s.up, performance.now() + seconds * 1000));
    const play = (name: ActName, noisy = false, pick?: Throw) => {
      if (!stage.current) return;
      if (act === "dance" && stage.current.acting() === "dance") quiet();
      if (noisy) wake();
      if (pick) i.pick = pick;
      loud = noisy;
      act = name;
      if (i.place === "sleep") i.place = "peek";
      if (noisy && !s.open && !still && (name === "walk" || name === "skate") && i.place !== "held")
        return trip(name);
      const time = stage.current.play(name);
      if (!s.open && !small.includes(name)) raise(time + 0.3);
      if (still) stage.current.draw(0, 0.6);
    };
    api.current = { play };
    const sound = (name: Sound) => {
      if (loud || i.mood === "think") playSound(name);
    };

    // First the page itself, then the robot.
    const wait = () =>
      new Promise<void>((go) => {
        const soon = () => setTimeout(go, 1400);
        if (document.documentElement.classList.contains("site-free")) soon();
        else window.addEventListener("site-open", soon, { once: true });
      });
    const stop = mount(
      c,
      async () => (stage.current = await (await import("@/three/robot/scene")).robotScene(c, i, sound)),
      () => el.classList.add("is-live"),
      "0px",
      wait,
    );

    // Carrying. `at` is how far he is from his own place, in pixels.
    const at = { x: 0, y: 0, vx: 0, vy: 0 };
    let base = { left: 0, top: 0, w: 1, h: 1 },
      hand: { x: number; y: number } | null = null,
      down: { x: number; y: number } | null = null,
      hard = 0,
      jumps = 0,
      stride = 0,
      /** How far to the left he goes before he comes back. */
      away = 0,
      air = 0,
      home = false;
    const measure = () => {
      const now = el.getBoundingClientRect();
      el.style.translate = "";
      const r = el.getBoundingClientRect();
      base = { left: r.left, top: r.top, w: r.width, h: r.height };
      return { x: now.left - r.left, y: now.top - r.top };
    };
    const put = () => (el.style.translate = `${at.x.toFixed(1)}px ${at.y.toFixed(1)}px`);
    const lift = () => {
      const before = el.getBoundingClientRect();
      stage.current!.stop();
      quiet();
      s.carried = true;
      home = false;
      el.classList.add(s.open ? "is-free" : "is-held");
      measure();
      at.x = before.left - base.left;
      at.y = before.top - base.top;
      at.vx = at.vy = 0;
      put();
      i.place = "held";
      loud = true;
      playSound("wow");
      point(c, "grabbing");
    };
    /** He leaves his corner, crosses the page and comes back another way. */
    const trip = (name: "walk" | "skate") => {
      if (el.classList.contains("is-held")) return;
      el.classList.add("is-held");
      measure();
      at.x = at.y = at.vx = at.vy = 0;
      away = -Math.min(base.left - 8, innerWidth * 0.62);
      i.ride = name === "skate" ? "skate" : "moon";
      i.place = "walk";
      loud = true;
    };
    const rest = () => {
      at.x = at.y = at.vx = at.vy = i.vx = i.vy = 0;
      el.style.translate = "";
      el.classList.remove("is-held", "is-free");
      home = false;
      i.place = s.open ? "sit" : "stand";
    };
    const fly = (dt: number) => {
      const unit = base.h / 4.6;
      if (hand) {
        const tx = hand.x - base.w / 2 - base.left,
          ty = hand.y - stage.current!.level(LEVEL.grip) * base.h - base.top,
          k = 1 - Math.exp(-dt * 22),
          dx = (tx - at.x) * k,
          dy = (ty - at.y) * k;
        at.x += dx;
        at.y += dy;
        at.vx += (dx / dt - at.vx) * 0.3;
        at.vy += (dy / dt - at.vy) * 0.3;
      } else if (i.place === "fall") {
        if (home) {
          // The talk is open: he jumps back to his seat.
          at.vx += (-at.x * 90 - at.vx * 13) * dt;
          at.vy += (-at.y * 90 - at.vy * 13) * dt;
          at.x += at.vx * dt;
          at.y += at.vy * dt;
          if (Math.hypot(at.x, at.y) < 3 && Math.hypot(at.vx, at.vy) < 60) {
            rest();
            play(hard > 1500 ? "dizzy" : "giggle", true);
          }
        } else {
          at.vy += 3600 * dt;
          at.x += at.vx * dt;
          at.y += at.vy * dt;
          const left = -base.left - unit * 0.5;
          if (at.x < left || at.x > 0) {
            at.x = Math.max(left, Math.min(0, at.x));
            if (Math.abs(at.vx) > 300) playSound("pop");
            at.vx *= -0.45;
          }
          if (at.y > 0) {
            at.y = 0;
            hard = Math.max(hard, at.vy);
            playSound(jumps ? "step" : "boing");
            at.vy *= -0.36;
            at.vx *= 0.5;
            stage.current!.tap();
            if (++jumps > 2 || Math.abs(at.vy) < 160) {
              at.vx = at.vy = i.vx = i.vy = 0;
              i.place = "stand";
              if (hard > 1700) play("dizzy", true);
              else play("hop", true);
            }
          }
        }
      } else if (i.place === "stand" && !stage.current!.acting()) {
        if (at.x > -4) {
          rest();
          play("wave", true);
          return;
        }
        // A short way he walks. For a long one he finds something better.
        const far = -at.x;
        i.ride =
          far < 140
            ? "walk"
            : any<Ride>(far > 420 ? ["skate", "glide", "run", "moon"] : ["moon", "run", "walk"]);
        if (i.ride === "glide") playSound("whoosh");
        air = 0;
        i.place = "walk";
      } else if (i.place === "walk") {
        const [fast, steps] = pace[i.ride],
          out = away < 0,
          go = Math.min(520, Math.max(170, Math.abs(at.x - away) * 0.9)) * fast * dt;
        if (out) {
          at.x -= go;
          if (at.x <= away) {
            away = 0;
            i.ride = any<Ride>(["skate", "glide", "run"]);
            air = 0;
          }
        } else at.x = Math.min(0, at.x + go);
        // The umbrella lifts him, and lets him down softly before he is home.
        air += dt;
        at.y =
          i.ride === "glide"
            ? -Math.min(1, air * 0.9) *
              Math.min(1, -at.x / 260) *
              (innerHeight * 0.2 + Math.sin(air * 2.2) * 22)
            : 0;
        stride += dt * steps;
        if (stride > Math.PI) {
          stride -= Math.PI;
          playSound("step");
        }
        i.vx = out ? -0.35 : 0.35;
        i.vy = 0;
        put();
        if (at.x > -1) i.place = "stand";
        return;
      }
      if (i.place === "held" || i.place === "fall") {
        i.vx = at.vx / 900;
        i.vy = -at.vy / 900;
      }
      put();
    };

    const press = (e: PointerEvent) => {
      if (e.button || !stage.current) return;
      down = { x: e.clientX, y: e.clientY };
      s.carried = false;
      window.addEventListener("pointermove", drag);
      window.addEventListener("pointerup", drop);
      window.addEventListener("pointercancel", drop);
    };
    const drag = (e: PointerEvent) => {
      if (!down) return;
      if (!hand) {
        if (still || Math.hypot(e.clientX - down.x, e.clientY - down.y) < 9) return;
        wake();
        lift();
      }
      hand = { x: e.clientX, y: e.clientY };
    };
    const drop = () => {
      window.removeEventListener("pointermove", drag);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", drop);
      down = null;
      if (!hand) return;
      hand = null;
      hard = Math.hypot(at.vx, at.vy);
      at.vx = Math.max(-2600, Math.min(2600, at.vx));
      at.vy = Math.max(-2200, Math.min(2200, at.vy));
      jumps = 0;
      home = s.open;
      i.place = "fall";
      playSound("whoosh");
      point(c, "");
    };

    // Clicks: he laughs, and gets cross when it is too much.
    let pokes: number[] = [];
    s.poke = () => {
      const now = performance.now();
      wake();
      if (!stage.current) return;
      stage.current.tap();
      if (stage.current.acting() === "five") return play("clap", true);
      pokes = [...pokes.filter((t) => now - t < 4500), now];
      play(pokes.length > 5 ? "cross" : pokes.length % 3 === 0 ? "hop" : "giggle", true);
    };

    // Stroking: the pointer goes to and fro over him.
    let way = 0,
      turns: number[] = [],
      from = 0,
      loved = 0;
    const stroke = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || down || !stage.current) return;
      point(c, "grab", s.open ? "Play with me" : "Click or pull me");
      if (!s.open) raise(0.7);
      const d = e.clientX - from;
      if (Math.abs(d) < 12) return;
      from = e.clientX;
      const now = performance.now();
      if (Math.sign(d) !== way) {
        way = Math.sign(d);
        turns = [...turns.filter((t) => now - t < 1300), now];
      }
      if (turns.length > 3 && now - loved > 4500) {
        loved = now;
        turns = [];
        play("love", true);
      }
    };
    const enter = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || s.open || down) return;
      if (i.place === "sleep") return awake();
      if (!stage.current?.acting()) play("wave");
    };
    const leave = () => {
      if (!hand) point(c, "");
    };

    // What the visitor does on the page.
    let busyAt = performance.now(),
      slept = 0,
      next = performance.now() + 9000,
      show = performance.now() + 40_000,
      top = scrollY;
    const awake = () => {
      busyAt = performance.now();
      if (i.place !== "sleep") return;
      i.place = "peek";
      if (busyAt - slept > 1500) play("shock");
    };
    const move = (e: PointerEvent) => {
      awake();
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect(),
        x = e.clientX - r.left - r.width / 2,
        y = e.clientY - r.top - r.height * 0.5,
        far = Math.hypot(x, y) || 1,
        k = Math.min(1, far / 340);
      i.px = (x / far) * k;
      i.py = (-y / far) * k;
    };
    const tick = (_: number, ms: number) => {
      const st = stage.current;
      if (!st || document.hidden || still) return;
      const dt = Math.min(0.033, ms / 1000) || 0.016,
        now = performance.now(),
        gone = scrollY - top;
      top = scrollY;
      i.wind += (Math.max(-1.4, Math.min(1.4, gone / 34)) - i.wind) * 0.16;
      if (gone) awake();
      if (el.classList.contains("is-held") || el.classList.contains("is-free")) {
        busyAt = now;
        return fly(dt);
      }
      const up = !s.open && (s.calling || now < s.up);
      el.classList.toggle("is-up", up);
      if (s.open) i.place = "sit";
      else if (i.place !== "sleep" || up) i.place = up ? "stand" : "peek";
      if (st.acting() || i.mood || s.calling || down) {
        next = Math.max(next, now + 3500);
        return;
      }
      if (!s.open && !up && now - busyAt > SLEEPY && i.place !== "sleep") {
        i.place = "sleep";
        slept = now;
      }
      if (i.place === "sleep" || now < next) return;
      next = now + 6000 + Math.random() * 6000;
      // A bigger show once in a while, but never on a small screen, where he would cover the text.
      if (
        !s.open &&
        now > show &&
        innerWidth > 1000 &&
        !document.documentElement.classList.contains("foot-here")
      ) {
        show = now + 45_000;
        play(any(shows));
      } else {
        const now = outside[i.weather];
        play(any(now.length && Math.random() < 0.45 ? now : s.open ? seated : alone));
      }
    };

    pad.addEventListener("pointerdown", press);
    pad.addEventListener("pointermove", stroke);
    pad.addEventListener("pointerenter", enter);
    pad.addEventListener("pointerleave", leave);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("keydown", awake);
    gsap.ticker.add(tick);
    return () => {
      pad.removeEventListener("pointerdown", press);
      pad.removeEventListener("pointermove", stroke);
      pad.removeEventListener("pointerenter", enter);
      pad.removeEventListener("pointerleave", leave);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("keydown", awake);
      window.removeEventListener("pointermove", drag);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", drop);
      gsap.ticker.remove(tick);
      stop();
      api.current = stage.current = null;
    };
  }, [api]);

  return (
    <button
      ref={ref}
      type="button"
      className="agent-bot"
      aria-haspopup={open ? undefined : "dialog"}
      aria-label={open ? "Play with Enter, the robot" : "Ask my agent"}
      onClick={() => {
        const s = state.current;
        // The end of a throw is also a click for the browser.
        if (s.carried) {
          s.carried = false;
          return;
        }
        if (open) s.poke();
        else onOpen();
      }}
    >
      <img src="/agent/enter.webp" width={510} height={690} alt="" />
      <canvas ref={canvas} aria-hidden="true" />
      <i ref={hit} data-robot="" />
    </button>
  );
}
