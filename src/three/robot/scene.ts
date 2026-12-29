import * as THREE from "three";
import { calm } from "@/lib/motion";
import { clear, makeRenderer, studio, type Stage } from "../kit";
import { act, typing, type ActName, type Sound, type Throw, type Tools } from "./acts";
import { HEAD_Y, makeBits, makeModel } from "./model";
import { names, Pose } from "./pose";
import { makeWeather, type Weather } from "./props";

export type Mood = "" | "wave" | "think" | "talk" | "listen";
/** Where he is: behind the lower edge of the screen, on his feet, on top of the talk, in the visitor's hand, in the air, or on his way home. */
export type Place = "peek" | "stand" | "sit" | "held" | "fall" | "walk" | "sleep";
/** How he comes home when he is far away. */
export type Ride = "walk" | "run" | "moon" | "skate" | "glide";
export type RobotInput = {
  weather: Weather;
  ride: Ride;
  mood: Mood;
  place: Place;
  /** Where the pointer is, seen from his face, from -1 to 1. */
  px: number;
  py: number;
  /** How fast he is carried, and how fast the page scrolls. Both move the scarf. */
  vx: number;
  vy: number;
  wind: number;
  pick: Throw;
};
export type RobotStage = Stage & {
  /** Starts an act. Returns how many seconds it takes. */
  play: (name: ActName) => number;
  stop: () => void;
  /** Presses the key on his head. */
  tap: () => void;
  acting: () => ActName | "";
  /** Where a height of his body is on the canvas, from 0 (top) to 1. */
  level: (y: number) => number;
};

/** What the canvas shows: his world is this wide and this high, and begins a little under his soles. */
export const VIEW = { w: 3.4, h: 4.6, low: -0.45 };
/** The heights the page needs: where the edge of the screen cuts him, where he sits, and where one holds him. */
export const LEVEL = { edge: 1.26, seat: 0.38, grip: 2.2 };

const { sin, cos, PI, max, min, abs } = Math;

export async function robotScene(
  canvas: HTMLCanvasElement,
  input: RobotInput,
  sound: (name: Sound) => void,
): Promise<RobotStage> {
  const renderer = makeRenderer(canvas, true),
    scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(20, 1, 1, 60),
    still = calm();
  renderer.toneMappingExposure = 1.06;
  scene.environment = studio(renderer);
  scene.environmentIntensity = 0.6;
  const sun = new THREE.DirectionalLight("#fff3e6", 2.5);
  sun.position.set(-3, 6, 7);
  const rim = new THREE.DirectionalLight("#9fc0ff", 1.9);
  rim.position.set(5, 3, -5);
  scene.add(sun, rim, new THREE.AmbientLight("#ffffff", 0.45));

  const m = makeModel(),
    bits = makeBits(scene),
    sky = makeWeather(scene);
  scene.add(m.whole, m.shade);

  const goal = new Pose(),
    now: Record<string, number> = {},
    speed: Record<string, number> = {};
  for (const k of names) now[k] = speed[k] = 0;
  /** How tight the spring of a number is. Hands and turns are quick, the body is heavier. */
  const tight = Object.fromEntries(
    names.map((k) => [
      k,
      /^h\d/.test(k) ? 210 : /^f\d/.test(k) ? 260 : k === "tip" || k === "turn" ? 340 : 190,
    ]),
  );

  // The running act.
  let name: ActName | "" = "",
    age = 0,
    last = 0;
  const use: Tools = {
    at(second, run) {
      if (last <= second && age > second) run();
    },
    every(seconds, run) {
      if (Math.floor(age / seconds) !== Math.floor(last / seconds)) run();
    },
    bits(kind, n, x, y, z = 0.5, power = 1) {
      if (!still) bits.throw(kind, n, new THREE.Vector3(x + now.x, y + now.y + now.dip, z), power);
    },
    sound,
    weather: "",
    pick: "rock",
    px: 0,
    py: 0,
  };

  // The loose end of the scarf is a short rope. The key cap on the head is a weight on a spring.
  const rope = Array.from({ length: m.TAIL }, (_, i) => ({
      p: new THREE.Vector3(-0.27, 1.08 - i * 0.095, 0.44),
      o: new THREE.Vector3(-0.27, 1.08 - i * 0.095, 0.44),
    })),
    LINK = 0.098,
    bob = { x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0 },
    old = { x: 0, y: 0, turn: 0, look: 0 },
    v = new THREE.Vector3(),
    q = new THREE.Vector3();
  let blink = 2,
    twice = false,
    walk = 0,
    odd = false;

  /** The pose of the place he is in, before a mood or an act changes it. */
  function base(g: Pose, t: number) {
    const breath = sin(t * 1.9),
      p = input.place;
    g.clear();
    g.set({
      dip: breath * 0.014,
      look: input.px * 0.55,
      nod: -input.py * 0.32,
      turn: input.px * 0.16,
      lookX: input.px * 0.085,
      lookY: input.py * 0.06,
      roll: sin(t * 0.8) * 0.02,
    });
    g.foot(0, 0.27, 0, 0).foot(1, 0.27, 0, 0);
    g.both(0.84, 0.74 + breath * 0.02, 0.22, PI * 0.96, "soft");
    if (p === "peek" || p === "sleep") {
      // His fingers hold the edge of the screen.
      g.both(0.66, LEVEL.edge + 0.04, 0.62, 0.04, "edge");
      if (p === "sleep") {
        g.set({
          nod: 0.3 + breath * 0.03,
          roll: 0.24,
          dip: -0.12 + breath * 0.03,
          look: 0,
          turn: 0,
          lookX: 0,
          lookY: 0,
        });
        g.face("shut", "round");
        g.hand(0, 0.45, LEVEL.edge + 0.02, 0.7, -0.5, "edge");
      }
    } else if (p === "sit") {
      const swing = sin(t * 2.2);
      g.foot(0, 0.27, 0.08 + max(0, swing) * 0.06, 0.6, -0.25 - swing * 0.25);
      g.foot(1, 0.27, 0.08 + max(0, -swing) * 0.06, 0.6, -0.25 + swing * 0.25);
      g.both(0.74, 0.5, 0.24, PI * 0.9, "soft");
    }
    // What the weather does to him while he does nothing else.
    if ((p === "peek" || p === "sit" || p === "stand") && input.weather === "rain" && !name && !input.mood) {
      g.set({ brolly: 1, roll: 0.05 + sin(t * 0.9) * 0.03 });
      g.hand(1, 0.95, 1.62 + breath * 0.02, 0.66, 0, "fist");
    }
    if (p === "sleep" && input.weather === "summer") g.set({ shades: 1 });
    // The rest is for the places that move.
    if (p === "held") {
      // He hangs from the visitor's hand and kicks.
      const kick = sin(t * 13);
      g.pivot = LEVEL.grip;
      g.set({
        lean: max(-0.6, min(0.6, -input.vx * 0.5)),
        squash: 0.07,
        nod: -0.16,
        look: input.vx * 0.3,
        lookY: 0.07,
      });
      g.hand(0, 1.05, 1.25 + kick * 0.2, 0.3, 1 + kick * 0.4, "open");
      g.hand(1, 1.05, 1.25 - kick * 0.2, 0.3, 1 - kick * 0.4, "open");
      g.foot(0, 0.26, -0.04 + kick * 0.08, kick * 0.24, kick * 0.5);
      g.foot(1, 0.26, -0.04 - kick * 0.08, -kick * 0.24, -kick * 0.5);
      const fast = Math.hypot(input.vx, input.vy);
      g.face(fast > 1 ? "wide" : "dot", fast > 1 ? "open" : "round", 0.8);
    } else if (p === "fall") {
      g.pivot = 1.3;
      g.set({ lean: -input.vx * 0.4, squash: 0.08 }).both(1.1, 1.95, 0.2, 0.5 + sin(t * 22) * 0.3, "open");
      g.foot(0, 0.32, 0.08, 0.15, -0.4).foot(1, 0.32, 0.08, -0.15, 0.4).face("wide", "open", 1);
    } else if (p === "walk") {
      const way = input.vx < 0 ? -1 : 1,
        w = walk,
        ride = input.ride;
      if (ride === "skate") {
        // One foot on the board, now and then a push with the other one.
        const push = max(0, sin(t * 3.2));
        g.set({
          board: 1,
          y: 0,
          turn: way * 0.4,
          look: way * 0.4,
          lean: -way * (0.06 + push * 0.07),
          dip: -0.08 - push * 0.05,
        });
        g.foot(0, 0.34, 0.2, 0.02).foot(1, 0.34, 0.2, 0.02);
        g.hand(0, 1.16, 1.25 + sin(t * 5) * 0.1, 0.15, 1.25, "open").hand(
          1,
          1.16,
          1.25 - sin(t * 5) * 0.1,
          0.15,
          1.25,
          "open",
        );
        g.face("glad", "grin");
        return;
      }
      if (ride === "glide") {
        g.pivot = 2.2;
        g.set({ brolly: 1, lean: sin(t * 2.4) * 0.12, turn: way * 0.35, nod: -0.1 });
        g.hand(1, 0.42, 2.55, 0.62, 0, "fist").hand(0, 1.05, 1.5 + sin(t * 3) * 0.12, 0.3, 0.8, "open");
        g.foot(0, 0.25, 0.04, 0.1 + sin(t * 4) * 0.12, 0.4).foot(
          1,
          0.25,
          -0.02,
          -0.06 - sin(t * 4) * 0.12,
          0.5,
        );
        g.face("wide", "grin");
        return;
      }
      if (ride === "moon") {
        // He looks away from his way and slides backwards.
        const s = sin(w * 0.55);
        g.set({ turn: -way * 1.05, look: way * 0.4, tip: 0.1, dip: -0.07 });
        g.foot(0, 0.2, max(0, -s) * 0.1, s * 0.36, max(0, -s) * 0.7);
        g.foot(1, 0.2, max(0, s) * 0.1, -s * 0.36, max(0, s) * 0.7);
        g.hand(0, 0.6, 0.9, s * 0.34, PI * 0.95, "point")
          .hand(1, 0.52, 2.35, 0.5, -0.9, "soft")
          .face("flat", "smile");
        return;
      }
      if (ride === "run") {
        g.set({
          turn: way * 1.05,
          look: way * -0.3,
          dip: abs(sin(w)) * 0.09,
          roll: sin(w) * 0.07,
          tip: 0.24,
        });
        g.foot(0, 0.2, max(0, cos(w)) * 0.32, sin(w) * 0.52, -cos(w) * 0.7);
        g.foot(1, 0.2, max(0, -cos(w)) * 0.32, -sin(w) * 0.52, cos(w) * 0.7);
        g.hand(0, 0.6, 1.0, -sin(w) * 0.7, PI * 0.7, "fist").hand(
          1,
          0.6,
          1.0,
          sin(w) * 0.7,
          PI * 0.7,
          "fist",
        );
        g.face("wide", "open", 0.5);
        return;
      }
      g.set({
        turn: way * 1.05,
        look: way * -0.35,
        dip: -abs(cos(w)) * 0.05,
        roll: sin(w) * 0.05,
        tip: 0.08,
      });
      g.foot(0, 0.2, max(0, cos(w)) * 0.17, sin(w) * 0.34, -cos(w) * 0.35);
      g.foot(1, 0.2, max(0, -cos(w)) * 0.17, -sin(w) * 0.34, cos(w) * 0.35);
      g.hand(0, 0.62, 0.85, -sin(w) * 0.5, PI * 0.95, "fist").hand(
        1,
        0.62,
        0.85,
        sin(w) * 0.5,
        PI * 0.95,
        "fist",
      );
    }
  }

  function mood(g: Pose, t: number) {
    const sit = input.place === "sit";
    if (input.mood === "think") {
      typing(g, t);
      if (sit) g.n.dip -= 0.02;
      if (sin(t * 1.3) > 0.72) {
        // Now and then he looks up and taps his chin.
        g.set({ nod: -0.22, look: 0.3, lookY: 0.1 }).face("dot", "round");
        g.hand(0, 0.22, 1.32 + sin(t * 9) * 0.03, 0.9, -0.2, "point");
      }
      use.every(0.13, () => Math.random() < 0.5 && sound("key"));
    } else if (input.mood === "talk") {
      const say = 0.3 + 0.7 * abs(sin(t * 11) * sin(t * 4.3 + 1));
      g.n.dip += abs(sin(t * 7)) * 0.02;
      g.n.roll += sin(t * 3.4) * 0.05;
      g.hand(
        0,
        0.86 + sin(t * 3.1) * 0.12,
        1.12 + sin(t * 4.2) * 0.17,
        0.62,
        0.75 + sin(t * 3.4) * 0.25,
        "open",
      );
      g.hand(
        1,
        0.86 - sin(t * 2.7) * 0.12,
        1.08 + sin(t * 3.6 + 1.4) * 0.17,
        0.62,
        0.75 - sin(t * 3) * 0.25,
        "open",
      );
      g.face("dot", "open", say);
    } else if (input.mood === "listen") {
      g.set({ nod: 0.24, look: -0.06, roll: 0.14, lookY: -0.06 }).face("wide", "smile");
      g.hand(1, 1.2, 1.78, 0.42, -0.25, "open");
    } else if (input.mood === "wave" && !name) act("wave").run(g, t % 2.1, use);
  }

  function pose(dt: number, t: number) {
    const g = goal,
      clock = still ? 0.6 : t;
    use.px = input.px;
    use.py = input.py;
    use.pick = input.pick;
    use.weather = input.weather;
    last = age;
    age += dt;
    base(g, clock);
    if (input.place === "walk") walk += dt * (input.ride === "run" ? 19 : 13);
    const free = input.place !== "held" && input.place !== "fall" && input.place !== "walk";
    if (free) mood(g, clock);
    if (name && free) {
      const a = act(name);
      if (age >= a.time) name = "";
      else {
        // An act on his feet: from his seat he gets up first.
        if (a.up && input.place === "sit") {
          g.foot(0, 0.27, 0, 0).foot(1, 0.27, 0, 0);
          a.run(g, still ? a.time * 0.45 : age, use);
          g.n.y += LEVEL.seat;
        } else a.run(g, still ? a.time * 0.45 : age, use);
      }
    }
    if (input.place === "sleep" && !name) use.every(1.5, () => use.bits("z", 1, 0.75, 2.35, 0.4));

    // On a cold day one sees his breath.
    if (input.weather === "winter" && free && !name && input.place !== "sleep")
      use.every(2.7, () => use.bits("puff", 2, 0.12, 1.68, 1));

    // Every number runs to its goal on a spring. Whole turns are taken back, so he never unwinds.
    const goals = g.n;
    for (const k of ["tip", "turn"] as const) {
      const d = Math.round((now[k] - goals[k]) / (PI * 2));
      if (d) now[k] -= d * PI * 2;
    }
    const n = still ? 1 : max(1, Math.ceil(dt * 120)),
      h = dt / n;
    for (const k of names) {
      if (still || !dt) {
        now[k] = goals[k];
        speed[k] = 0;
        continue;
      }
      const s = tight[k],
        damp = 2 * Math.sqrt(s) * 0.68;
      for (let i = 0; i < n; i++) {
        speed[k] += ((goals[k] - now[k]) * s - speed[k] * damp) * h;
        now[k] += speed[k] * h;
      }
    }

    // The body.
    const { whole, frame, body, head } = m;
    whole.rotation.set(now.tip, now.turn, now.lean, "ZXY");
    whole.position.set(0, g.pivot, 0).sub(v.set(0, g.pivot, 0).applyEuler(whole.rotation));
    whole.position.x += now.x;
    whole.position.y += now.y;
    frame.position.y = now.dip;
    frame.scale.set(1 - now.squash * 0.5, 1 + now.squash, 1 - now.squash * 0.5);
    body.rotation.x = now.nod * 0.12;
    head.position.set(now.look * 0.05, HEAD_Y, now.nod * 0.1);
    head.rotation.set(now.nod, now.look, -now.roll);
    m.hands.forEach((hand, i) => {
      const s = i ? 1 : -1,
        k = `h${i}`;
      hand.root.position.set(s * now[k + "x"], now[k + "y"] + now.dip * 0.6, now[k + "z"]);
      hand.root.rotation.set(now[k + "a"], s * now[k + "b"], -s * now[k + "c"]);
      hand.fingers.forEach((f, j) => {
        f.rotation.x = now[`${k}f${j}`] * 1.95;
      });
      const th = now[k + "th"];
      hand.thumb.rotation.set(th * 0.7, 0, s * (0.95 - th * 1.5));
    });
    m.feet.forEach((foot, i) => {
      const s = i ? 1 : -1,
        k = `f${i}`;
      foot.position.set(s * now[k + "x"], now[k + "y"], now[k + "z"]);
      foot.rotation.x = now[k + "a"];
    });

    // The face.
    blink -= dt;
    if (blink < -0.15) {
      twice = !twice && Math.random() < 0.25;
      blink = twice ? 0.09 : 1.6 + Math.random() * 3.6;
    }
    const lid = still || blink >= 0 ? 1 : max(0.06, abs(blink + 0.075) / 0.075),
      u = m.looks.u;
    m.looks.show(g.eyes, g.mouth);
    m.looks.move(still ? 1 : dt, clock);
    u.lidL.value = lid;
    u.lidR.value = min(lid, 1 - g.wink * 0.94);
    u.open.value += (g.open - u.open.value) * min(1, dt * 26 || 1);
    u.blush.value += (g.blush - u.blush.value) * min(1, dt * 8 || 1);
    u.look.value.set(now.lookX, now.lookY);

    // What he holds.
    m.laptop.visible = now.laptop > 0.02;
    m.laptop.scale.setScalar(max(0.001, min(1.05, now.laptop)));
    m.laptop.position.y = 0.6 + 0.32 * now.laptop + now.dip;
    m.lid.rotation.x = 1.5 - now.laptop * 1.2;
    m.caps.forEach((c, i) => {
      c.visible = now.caps > 0.02;
      if (!c.visible) return;
      // One throw lasts a second and goes from one hand to the other.
      const w = age * 0.95 + i / 3,
        k = w % 1,
        way = Math.floor(w + i) % 2 ? 1 : -1,
        up = 4 * k * (1 - k);
      c.position.set(way * (0.62 - k * 1.24), 1.1 + up * 1.75, 0.92);
      c.rotation.set(k * PI * 2 * way, k * 4, 0);
      c.scale.setScalar(max(0.001, min(1, now.caps)));
    });

    props(clock, dt);
    follow(dt);
    bits.move(dt);
    sky.move(still ? 0 : dt, clock, input.weather, input.wind, now.brolly);
    const high = max(0, now.y);
    m.shade.visible =
      ["stand", "walk"].includes(input.place) || (input.place === "peek" && !!name && !!act(name).up);
    m.shade.position.x = now.x;
    m.shade.scale.setScalar(max(0.3, 1 - high * 0.6));
    (m.shade.material as THREE.MeshBasicMaterial).opacity = max(0, 1 - high * 0.8);
  }

  const size = (o: THREE.Object3D, k: number) => {
    o.visible = k > 0.02;
    o.scale.setScalar(max(0.001, min(1.12, k)));
  };
  let hat = 0,
    shades = 0;
  /** His clothes for the weather, and the things in his hands. */
  function props(t: number, dt: number) {
    const w = m.props,
      k = dt ? min(1, dt * 7) : 1;
    hat += ((input.weather === "winter" ? 1 : 0) - hat) * k;
    shades += ((input.weather === "summer" || now.shades > 0.3 ? 1 : 0) - shades) * k;
    w.hat.visible = hat > 0.02;
    w.hat.position.y = (1 - hat) * 0.5;
    w.hat.scale.set(1, max(0.001, hat), 1);
    size(w.shades, shades);
    const on = max(0, min(1, now.shades));
    w.shades.position.set(0, 0.58 - on * 0.55, 0.62 + sin(on * PI) * 0.12 + on * 0.17);
    w.shades.rotation.x = -0.55 * (1 - on);
    const right = m.hands[1].root.position,
      left = m.hands[0].root.position;
    size(w.brolly, now.brolly * 0.74);
    w.brolly.position.set(right.x, right.y - 0.46, right.z - 0.06);
    w.brolly.rotation.set(-0.26, input.place === "walk" ? t * 2 : sin(t * 0.7) * 0.4, max(0, right.x) * 0.42);
    size(w.cup, now.cup);
    w.straw.visible = input.weather === "summer";
    w.cup.position.set(left.x + 0.06, left.y + 0.1, left.z + 0.17);
    w.cup.rotation.x = now.nod < -0.1 ? now.nod * 1.4 : 0;
    size(w.board, now.board);
    w.board.position.set(0, max(0, now.f0y - 0.22), 0.04);
    size(w.ball, now.ball);
    w.ball.position.set(now.ballX, now.ballY, now.ballZ);
    w.ball.rotation.set(t * 5, t * 3, 0);
  }

  let lit = 0,
    ping = 9,
    droop = 0,
    tall = 0;
  /** The scarf and the key cap come after the body. */
  function follow(dt: number) {
    const k = dt ? min(2, dt * 60) : 0,
      push = {
        x: (now.x - old.x) * 0.8 + (now.turn - old.turn) * 0.05 + input.vx * 0.012,
        y: now.y - old.y + input.vy * 0.006 + input.wind * 0.012,
      },
      nod = now.look - old.look;
    old.x = now.x;
    old.y = now.y;
    old.turn = now.turn;
    old.look = now.look;
    const air = still ? 0 : sin(age * 1.7) * 0.0005;
    for (let i = 0; i < rope.length; i++) {
      const { p, o } = rope[i];
      if (i < 2) {
        p.set(-0.27 - i * 0.02, 1.1 - i * LINK, 0.42 + i * 0.045);
        o.copy(p);
        continue;
      }
      const w = i / rope.length;
      v.subVectors(p, o).multiplyScalar(0.93);
      o.copy(p);
      p.add(v);
      p.x -= push.x * w * k + air;
      p.y -= 0.0042 * k + push.y * w * k * 0.7;
      p.z += abs(push.y) * w * 0.35 * k;
    }
    for (let n = 0; n < 5; n++)
      for (let i = 1; i < rope.length; i++) {
        const a = rope[i - 1].p,
          b = rope[i].p;
        v.subVectors(b, a);
        const d = v.length() || 1e-5;
        v.multiplyScalar((d - LINK) / d);
        if (i < 2) continue;
        if (i > 2) {
          a.addScaledVector(v, 0.5);
          b.addScaledVector(v, -0.5);
        } else b.sub(v);
        // It lies on the belly and does not go through it.
        const wall = b.y > 0.3 ? 0.475 : 0.4;
        if (abs(b.x) < 0.5) b.z = max(b.z, wall * Math.sqrt(max(0.1, 1 - (b.x / 0.62) ** 2)));
      }
    rope.forEach(({ p }, i) => {
      const next = rope[min(i + 1, rope.length - 1)].p,
        prev = rope[max(i - 1, 0)].p;
      q.subVectors(next, prev).normalize();
      const wide = 0.085 + i * 0.006,
        sx = -q.y * wide,
        sy = q.x * wide;
      m.place.set(
        [
          p.x - sx,
          p.y - sy,
          p.z + 0.022,
          p.x + sx,
          p.y + sy,
          p.z + 0.022,
          p.x + sx,
          p.y + sy,
          p.z - 0.02,
          p.x - sx,
          p.y - sy,
          p.z - 0.02,
        ],
        i * 12,
      );
    });
    m.tail.attributes.position.needsUpdate = true;
    m.tail.computeVertexNormals();

    if (still) return;
    const h = dt,
      swing = (at: number, sp: number, kick: number) => sp + (-at * 260 - sp * 8.5) * h - kick;
    bob.vx = swing(bob.x, bob.vx, push.x * 10 + nod * 5 + speed.roll * h * 6);
    bob.vz = swing(bob.z, bob.vz, speed.nod * h * 5);
    bob.vy = swing(bob.y, bob.vy, push.y * 9 + speed.dip * h * 4);
    bob.x = max(-0.7, min(0.7, bob.x + bob.vx * h));
    bob.z = max(-0.6, min(0.6, bob.z + bob.vz * h));
    bob.y = max(-0.45, min(0.5, bob.y + bob.vy * h));
    // The key has a life of its own: it sways, stretches to listen, types along while he thinks, and hangs down when he sleeps.
    const { mood, place } = input,
      t = m.looks.u.time.value,
      sleeps = place === "sleep",
      hear = mood === "listen" ? 1 : 0;
    if (mood === "think")
      use.every(0.46, () => {
        bob.vy -= 5.5;
        ping = 0;
      });
    if (mood === "talk") bob.vy += sin(t * 14) * 26 * h;
    const glow = sleeps
      ? 0.05 + max(0, sin(t * 1.2)) * 0.25
      : mood === "think"
        ? 0.7 + sin(t * 13.6) * 0.5
        : mood === "talk"
          ? 0.4 + abs(sin(t * 11)) * 0.7
          : hear * 0.8 + 0.12 + max(0, sin(t * 1.6)) * 0.14;
    lit += (glow - lit) * min(1, h * 10);
    droop += ((sleeps ? 1 : 0) - droop) * min(1, h * 3);
    tall += ((hear ? 0.42 : 0) - tall) * min(1, h * 9);
    m.lamp.emissiveIntensity = max(0, lit);
    const reach = 1 + bob.y + tall - droop * 0.25,
      sway = sin(t * 1.7) * 0.07 + sin(t * 0.63) * 0.05;
    m.antenna.position.y = 0.86 + hat * 0.04;
    m.antenna.rotation.set(
      bob.z + cos(t * 1.1) * 0.05 + droop * 0.3,
      sin(t * 0.8) * 0.35,
      -bob.x - sway - droop * 1.05,
    );
    m.spring.scale.y = reach;
    m.cap.position.y = 0.12 + 0.26 * reach;
    m.cap.rotation.z = -bob.x * 0.5 - sway * 0.8 - droop * 0.35;
    // Two rings follow each other after a press.
    ping += h;
    m.rings.forEach((o, i) => {
      const k = (ping - i * 0.16) / 0.75;
      o.visible = k > 0 && k < 1;
      o.position.y = m.cap.position.y;
      o.scale.setScalar(0.55 + k * 1.5);
      o.material.opacity = (1 - k) * 0.75;
    });
  }

  camera.position.set(0, VIEW.low + VIEW.h / 2, 0);
  pose(0, 0.6);
  renderer.compile(scene, camera);

  const stage: RobotStage = {
    size(w, h, dpr) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = VIEW.h / 2 / Math.tan((camera.fov / 2) * (PI / 180));
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    },
    draw(dt, t) {
      pose(dt, t);
      // While he only breathes in his corner, every second picture is enough.
      odd = !odd;
      if (dt && odd && !name && !input.mood && input.place === "peek" && abs(speed.look) < 0.15) return;
      renderer.render(scene, camera);
    },
    play(next) {
      name = next;
      // Just below zero, so that a moment at second 0 is not missed.
      age = last = -0.0001;
      return act(next).time;
    },
    stop() {
      name = "";
    },
    tap() {
      bob.vy -= 11;
      ping = 0;
      speed.squash -= 1.6;
    },
    acting: () => name,
    level: (y) => 1 - (y - VIEW.low) / VIEW.h,
    end() {
      bits.end();
      clear(scene, renderer);
      renderer.forceContextLoss();
    },
  };
  return stage;
}
