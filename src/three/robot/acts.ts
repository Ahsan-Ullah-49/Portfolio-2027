import type { Bit } from "./model";
import type { Pose } from "./pose";

const { sin, cos, abs, PI, max, min } = Math;
const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
/** Goes from 0 to 1 between two moments. */
const step = (t: number, from: number, to: number) => ease((t - from) / (to - from));

/** The sounds an act can ask for. `src/lib/sounds.ts` plays them. */
export type Sound =
  | "pop"
  | "boing"
  | "giggle"
  | "clap"
  | "whoosh"
  | "key"
  | "win"
  | "lose"
  | "step"
  | "purr"
  | "dizzy"
  | "sneeze"
  | "yawn"
  | "tick"
  | "song"
  | "beat"
  | "hey"
  | "ouch"
  | "wow";
export type Throw = "rock" | "paper" | "scissors";

/** What an act may use besides the pose. */
export type Tools = {
  /** Runs something once, when the act reaches this second. */
  at: (second: number, run: () => void) => void;
  /** Runs something again and again, every so many seconds. */
  every: (seconds: number, run: () => void) => void;
  bits: (kind: Bit, n: number, x: number, y: number, z?: number, power?: number) => void;
  sound: (name: Sound) => void;
  /** What he shows in rock, paper, scissors. */
  pick: Throw;
  /** Where the pointer is, from -1 to 1. */
  px: number;
  py: number;
};
type Act = {
  time: number;
  /** He has to stand on his feet for it, so he comes up from the edge or gets up from his seat. */
  up?: boolean;
  run: (g: Pose, t: number, use: Tools) => void;
};

/** Everything he can do. An act only says where things should be. The springs in `scene.ts` do the way there. */
export const acts = {
  wave: {
    time: 2.1,
    run(g, t, use) {
      use.at(0.15, () => use.sound("hey"));
      g.set({ roll: 0.16, lean: 0.03 }).face("glad", "grin");
      g.hand(0, 1.12, 1.95 + sin(t * 9) * 0.03, 0.35, 0.1 + sin(t * 11) * 0.5, "open");
    },
  },
  hop: {
    time: 0.9,
    up: true,
    run(g, t, use) {
      use.at(0.14, () => use.sound("boing"));
      const air = max(0, sin(((t - 0.14) / 0.6) * PI)) * (t < 0.74 ? 1 : 0);
      g.set({ y: air * 0.62, dip: t < 0.14 || t > 0.74 ? -0.2 : 0, squash: air * 0.09 });
      g.both(1 + air * 0.12, 1.1 + air * 0.8, 0.3, 0.7, "open").face("wide", "open", 0.7);
    },
  },
  flip: {
    time: 1.55,
    up: true,
    run(g, t, use) {
      use.at(0.3, () => use.sound("whoosh"));
      use.at(1.02, () => {
        use.sound("pop");
        use.bits("paper", 8, 0, 1.6, 0.8);
      });
      const k = step(t, 0.28, 1.0),
        air = sin(k * PI);
      g.pivot = 1.35;
      g.set({ tip: -k * PI * 2, y: air * 0.72, dip: t < 0.28 ? -0.26 : t > 1 && t < 1.18 ? -0.2 : 0 });
      if (t < 0.28) g.both(0.95, 0.6, -0.1, PI * 0.9, "fist").face("flat", "line");
      else if (t < 1.02) {
        g.both(0.78, 0.95, 0.4, 0.4, "fist").face("shut", "line");
        g.foot(0, 0.24, 0.3 * air, 0.22, -0.4).foot(1, 0.24, 0.3 * air, 0.22, -0.4);
      } else g.both(1.12, 2.15, 0.2, 0.45, "open").face("star", "grin");
    },
  },
  spin: {
    time: 1.5,
    up: true,
    run(g, t, use) {
      use.at(0.2, () => use.sound("whoosh"));
      const k = step(t, 0.15, 1.15);
      g.set({ turn: k * PI * 4, y: sin(k * PI) * 0.22, dip: t < 0.15 ? -0.16 : 0 });
      g.both(1.18, 1.15, 0.1, 1.2, "open").face(t < 1.1 ? "wide" : "glad", t < 1.1 ? "open" : "grin", 0.6);
    },
  },
  dance: {
    time: 8.3,
    up: true,
    run(g, t, use) {
      use.at(0, () => use.sound("song"));
      use.every(0.52, () => use.bits("note", 1, t % 1.04 < 0.52 ? -1.15 : 1.15, 2, 0.4));
      // 116 beats in a minute, and a new figure every four beats.
      const b = (t * 116) / 60,
        part = min(3, Math.floor(b / 4)),
        s = sin(b * PI),
        on = abs(cos(b * PI)),
        side = Math.floor(b) % 2 ? 1 : -1;
      g.set({ dip: -on * 0.13, roll: s * 0.14, nod: on * 0.12 });
      g.face(part === 3 ? "star" : "glad", b % 2 < 1 ? "grin" : "open", 0.7);
      if (part === 0) {
        g.set({ x: s * 0.2, lean: -s * 0.08 });
        g.hand(0, 1.0, 1.0 + (side < 0 ? 0.95 : 0), 0.45, side < 0 ? 0.15 : 0.8, side < 0 ? "point" : "fist");
        g.hand(1, 1.0, 1.0 + (side > 0 ? 0.95 : 0), 0.45, side > 0 ? 0.15 : 0.8, side > 0 ? "point" : "fist");
        g.foot(0, 0.28, max(0, s) * 0.16, 0).foot(1, 0.28, max(0, -s) * 0.16, 0);
      } else if (part === 1) {
        // Both arms swing across the body, the hips go the other way.
        const w = sin(b * PI);
        g.set({ x: -w * 0.14, lean: w * 0.1, turn: w * 0.3 });
        g.hand(0, 0.75 - w * 0.55, 0.82, 0.5 * (b % 4 < 2 ? 1 : -0.7) + 0.2, PI * 0.9, "fist");
        g.hand(1, 0.75 + w * 0.55, 0.82, 0.5 * (b % 4 < 2 ? 1 : -0.7) + 0.2, PI * 0.9, "fist");
      } else if (part === 2) {
        const k = ease((b - 8) / 3);
        g.set({ turn: k * PI * 4, y: on * 0.12 });
        g.both(0.95, 2.05, 0.1, 0.2 + s * 0.35, "open");
      } else {
        // The wave runs from one hand to the other.
        const w = b * PI;
        g.hand(0, 1.12, 1.35 + sin(w) * 0.42, 0.25, 1.0 + cos(w) * 0.5, "open");
        g.hand(1, 1.12, 1.35 + sin(w - 1.6) * 0.42, 0.25, 1.0 + cos(w - 1.6) * 0.5, "open");
        if (b > 15) {
          g.set({ lean: -0.13, roll: -0.2, dip: -0.1 });
          g.hand(0, 1.05, 2.3, 0.3, 0.3, "point").hand(1, 0.72, 0.68, 0.38, PI * 0.75, "fist");
          g.foot(1, 0.52, 0, 0.1);
        }
      }
    },
  },
  juggle: {
    time: 5.2,
    up: true,
    run(g, t, use) {
      const pull = step(t, 0.1, 0.5) * (1 - step(t, 4.7, 5));
      use.every(0.42, () => t > 0.4 && t < 4.6 && use.sound("tick"));
      use.at(4.65, () => {
        use.sound("win");
        use.bits("star", 5, 0, 2.5, 0.6);
      });
      g.set({
        caps: pull,
        nod: -0.2,
        look: sin(t * 3.7) * 0.16,
        dip: -abs(sin(t * 7.5)) * 0.04,
        lookY: 0.09,
      });
      g.hand(0, 0.62 + cos(t * 7.5) * 0.12, 0.98 + sin(t * 7.5) * 0.11, 0.78, 1.45, "soft", -1.2);
      g.hand(1, 0.62 + cos(t * 7.5 + PI) * 0.12, 0.98 + sin(t * 7.5 + PI) * 0.11, 0.78, 1.45, "soft", -1.2);
      if (t > 4.6) g.both(1.12, 2.0, 0.3, 0.45, "open").face("glad", "grin").set({ nod: 0 });
      else g.face("wide", "round");
    },
  },
  /** He holds up a hand and waits for the visitor to hit it. */
  five: {
    time: 4.2,
    run(g, t, use) {
      use.at(0.1, () => use.sound("hey"));
      const nudge = max(0, sin(t * 5)) * 0.06;
      g.set({ roll: -0.12, lean: -0.05, turn: -0.12 }).face(
        t > 3.5 ? "sad" : "wide",
        t > 3.5 ? "down" : "grin",
      );
      g.hand(1, 0.95, 1.9 + nudge, 0.95 + nudge, 0.12, "open");
    },
  },
  clap: {
    time: 1.3,
    run(g, t, use) {
      use.at(0.02, () => {
        use.sound("clap");
        use.bits("star", 7, 0.95, 2.0, 1.3, 0.8);
      });
      const hit = t < 0.13;
      g.set({ roll: hit ? 0.1 : -0.1, squash: hit ? -0.08 : 0, y: max(0, sin(t * 9)) * 0.08 });
      g.hand(1, 0.95, 1.95, hit ? 0.6 : 0.9, hit ? 0.5 : 0.15, "open", hit ? -0.5 : 0).face("glad", "grin");
      g.hand(0, 0.85, 1.35, 0.5, 0.4, "fist");
    },
  },
  bow: {
    time: 1.7,
    run(g, t) {
      const k = sin(min(1, t / 1.5) * PI);
      g.set({ nod: k * 0.62, dip: -k * 0.13, tip: k * 0.16 });
      g.hand(0, 0.12, 0.92, 0.72, -1.15, "open")
        .hand(1, 1.05, 0.85, -0.05, 2.3, "open")
        .face("shut", "smile");
    },
  },
  giggle: {
    time: 1.0,
    run(g, t, use) {
      use.at(0, () => use.sound("giggle"));
      g.set({ roll: sin(t * 30) * 0.07, squash: sin(t * 38) * 0.035, x: sin(t * 34) * 0.02, nod: 0.1 });
      g.both(0.5, 1.42, 0.86, -0.5, "soft").face("glad", "grin");
      g.blush = 1;
    },
  },
  love: {
    time: 2.6,
    run(g, t, use) {
      use.at(0, () => use.sound("purr"));
      use.every(0.34, () => use.bits("heart", 1, sin(t * 5) * 0.8, 2.3, 0.6));
      g.set({ roll: sin(t * 3.4) * 0.17, lean: sin(t * 3.4) * 0.04 });
      g.both(0.68, 1.5, 0.76, -0.35, "open").face("heart", "smile");
      g.blush = 1;
    },
  },
  dizzy: {
    time: 2.5,
    run(g, t, use) {
      use.at(0, () => use.sound("dizzy"));
      use.every(0.5, () => use.bits("star", 1, cos(t * 6) * 0.6, 2.7, sin(t * 6) * 0.4, 0.35));
      const k = 1 - step(t, 1.7, 2.4);
      g.set({ roll: sin(t * 5) * 0.24 * k, nod: cos(t * 5) * 0.17 * k, lean: sin(t * 2.5) * 0.09 * k });
      g.hand(0, 1.05, 1.0 + sin(t * 4) * 0.12, 0.3, 1.3, "soft").hand(
        1,
        1.05,
        1.0 - sin(t * 4) * 0.12,
        0.3,
        1.3,
      );
      g.face(k > 0.3 ? "cross" : "shut", k > 0.3 ? "wave" : "line");
    },
  },
  yes: {
    time: 1.1,
    run(g, t) {
      g.set({ nod: sin(t * 13) * 0.2 })
        .face("glad", "smile")
        .hand(0, 0.85, 1.42, 0.62, 0.15, "thumb");
    },
  },
  no: {
    time: 1.2,
    run(g, t) {
      g.set({ look: sin(t * 12) * 0.36 })
        .face("flat", "line")
        .hand(0, 0.75, 1.45, 0.8, sin(t * 14) * 0.3, "point");
    },
  },
  /** A hand over the eyes, and a look over the whole page. */
  search: {
    time: 3.2,
    run(g, t) {
      const w = sin(t * 2.1);
      g.set({ look: w * 0.62, turn: w * 0.2, nod: -0.05, lookX: w * 0.09 }).face("wide", "round");
      g.hand(0, 0.52 - w * 0.12, 2.2, 0.92, -1.3, "open", 0.35);
    },
  },
  yawn: {
    time: 2.8,
    run(g, t, use) {
      use.at(0.5, () => use.sound("yawn"));
      const k = sin(min(1, t / 2.5) * PI);
      g.set({ nod: -k * 0.3, squash: k * 0.05, roll: k * 0.07 }).face(
        k > 0.35 ? "shut" : "flat",
        "open",
        k * 1.2,
      );
      g.hand(0, 1.12, 1.3 + k * 0.95, 0.15, 0.55, "fist").hand(1, 0.32, 1.5, 0.98, -0.75, "open");
    },
  },
  sneeze: {
    time: 1.8,
    run(g, t, use) {
      use.at(0.95, () => {
        use.sound("sneeze");
        use.bits("paper", 6, 0, 1.75, 1, 0.8);
      });
      const pull = step(t, 0, 0.9);
      if (t < 0.95)
        g.set({ nod: -0.34 * pull, roll: 0.05 })
          .face("shut", "open", pull * 0.9)
          .both(0.75, 1.3, 0.6, 0, "soft");
      else if (t < 1.25)
        g.set({ nod: 0.42, dip: -0.12 }).face("shut", "round").both(0.3, 1.5, 0.95, -0.5, "fist");
      else g.face("wide", "smile").set({ look: 0.2 });
    },
  },
  /** Hands over the eyes, then a surprise. */
  boo: {
    time: 2.5,
    run(g, t, use) {
      use.at(1.4, () => use.sound("wow"));
      if (t < 1.4) {
        const gap = t > 0.85 && t < 1.15 ? 0.16 : 0;
        g.hand(0, 0.33, 1.92 - gap, 1.0, -0.25, "open")
          .hand(1, 0.33, 1.92, 1.0, -0.25, "open")
          .set({ nod: 0.1 });
        g.face("shut", "smile");
      } else
        g.both(1.12, 1.95, 0.6, 0.35, "open")
          .set({ y: max(0, sin((t - 1.4) * 9)) * 0.07 })
          .face("wide", "grin");
    },
  },
  type: {
    time: 3.6,
    up: true,
    run(g, t, use) {
      use.every(0.11, () => t > 0.4 && t < 2.9 && Math.random() < 0.75 && use.sound("key"));
      use.at(3, () => {
        use.sound("win");
        use.bits("paper", 8, 0, 1.4, 1, 0.8);
      });
      typing(g, t);
      if (t > 3) g.set({ laptop: 0, nod: 0 }).both(1.05, 1.95, 0.4, 0.4, "fist").face("glad", "grin");
    },
  },
  salute: {
    time: 1.7,
    run(g, t) {
      g.set({ squash: 0.03, roll: -0.05 }).face("dot", "smile");
      g.hand(0, t < 1.25 ? 0.74 : 1.15, t < 1.25 ? 2.18 : 1.9, 0.72, t < 1.25 ? -0.85 : 0.35, "open");
    },
  },
  /** He shows the page beside him. */
  point: {
    time: 2.4,
    run(g, t) {
      g.set({ look: -0.42, turn: -0.22, lean: 0.05 }).face("glad", "open", 0.4);
      g.hand(0, 1.24 + sin(t * 7) * 0.06, 1.42, 0.45, 1.5, "point");
    },
  },
  /** Rock, paper, scissors: three shakes, then his hand. */
  shake: {
    time: 3.1,
    run(g, t, use) {
      for (const k of [0.25, 0.7, 1.15]) use.at(k + 0.2, () => use.sound("tick"));
      use.at(1.62, () => use.sound("pop"));
      if (t < 1.55) {
        const s = abs(sin((t / 0.45) * PI));
        g.set({ nod: s * 0.07, dip: -s * 0.05 }).face("flat", "line");
        g.hand(0, 0.35, 1.15 + s * 0.42, 1.0, -0.15, "fist").hand(1, 0.72, 0.8, 0.45, PI * 0.8, "soft");
      } else {
        const grip = use.pick === "rock" ? "fist" : use.pick === "paper" ? "open" : "two";
        g.set({ roll: 0.1 }).face("wide", "round").hand(0, 0.55, 1.62, 1.12, 0.12, grip);
      }
    },
  },
  win: {
    time: 2.3,
    up: true,
    run(g, t, use) {
      use.at(0, () => use.sound("win"));
      use.at(0.1, () => use.bits("paper", 12, 0, 2, 0.8, 1.1));
      const j = abs(sin(t * 6));
      g.set({ y: j * 0.26, squash: j * 0.04, roll: sin(t * 6) * 0.1 }).face("star", "grin");
      g.both(1.05, 2.05 + j * 0.1, 0.2, 0.35, "fist");
    },
  },
  lose: {
    time: 2.3,
    run(g, t, use) {
      use.at(0.1, () => use.sound("lose"));
      const k = step(t, 0.1, 0.6);
      g.set({ nod: 0.3 * k, dip: -0.1 * k, look: sin(t * 3) * 0.12 }).face("sad", "down");
      g.both(0.78, 0.6, 0.2, PI * 1.02, "soft");
    },
  },
  shock: {
    time: 1.1,
    run(g, t, use) {
      use.at(0, () => use.sound("wow"));
      g.set({ y: max(0, sin(t * 8)) * (t < 0.4 ? 0.2 : 0), squash: 0.06, nod: -0.1 }).face(
        "wide",
        "open",
        0.8,
      );
      g.both(1.08, 1.7, 0.55, 0.45, "open");
    },
  },
  /** Music in the headphones. */
  music: {
    time: 5,
    run(g, t, use) {
      use.every(0.9, () => use.bits("note", 1, t % 1.8 < 0.9 ? -1.2 : 1.2, 2.1, 0.3));
      const b = sin(t * 2 * PI * 0.97);
      g.set({ nod: abs(b) * 0.17, roll: sin(t * PI * 0.97) * 0.13 }).face("shut", "smile");
      g.both(1.18, 1.72, 0.32, -0.2, "soft");
    },
  },
  /** Poked too often. */
  cross: {
    time: 2.2,
    run(g, t, use) {
      use.at(0.1, () => use.sound("ouch"));
      g.set({ look: 0.5, turn: 0.2, roll: -0.08, dip: abs(sin(t * 9)) * -0.02 }).face("flat", "down");
      g.hand(0, -0.12, 0.98, 0.66, -1.35, "fist").hand(1, -0.12, 0.9, 0.74, -1.35, "fist");
    },
  },
  /** Fingers that drum on the edge. */
  drum: {
    time: 2.6,
    run(g, t) {
      const l = g.n;
      for (let i = 0; i < 3; i++) l[`h1f${i}`] = 0.62 + 0.4 * max(0, sin(t * 11 - i * 1.1));
      g.set({ look: -0.3, roll: 0.09, lookY: 0.05 }).face("flat", "line");
    },
  },
  look: {
    time: 2.4,
    run(g, t) {
      const w = t < 1.1 ? -1 : 1;
      g.set({ look: w * 0.45, lookX: w * 0.09, roll: w * 0.06 });
      if (t > 1.9) g.wink = 1;
    },
  },
  /** Down behind the edge, and up again. Only from the corner. */
  duck: {
    time: 2.3,
    run(g, t, use) {
      use.at(1.45, () => use.sound("pop"));
      const k = step(t, 0.1, 0.45) * (1 - step(t, 1.35, 1.6));
      g.set({ y: -1.05 * k }).face(t < 1.35 ? "shut" : "wide", t < 1.35 ? "smile" : "grin");
    },
  },
} satisfies Record<string, Act>;
export type ActName = keyof typeof acts;
export const act = (name: ActName): Act => acts[name];

/** He types on his laptop. Also used while he thinks about an answer. */
export function typing(g: Pose, t: number) {
  g.set({ laptop: 1, nod: 0.2, look: sin(t * 1.7) * 0.1, lookY: -0.07, lookX: sin(t * 3.1) * 0.05 });
  g.hand(0, 0.27, 1.06 + max(0, sin(t * 21)) * 0.09, 0.98, PI * 0.96, "soft", -0.7);
  g.hand(1, 0.27, 1.06 + max(0, sin(t * 21 + 2)) * 0.09, 0.98, PI * 0.96, "soft", -0.7);
  g.face("dot", "line");
}
