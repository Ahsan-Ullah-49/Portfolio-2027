import type { Eye, Mouth } from "./face";

/** The parts of a pose that are numbers. Each one is moved by its own small spring, so any two poses melt into each other. */
const HAND = ["x", "y", "z", "a", "b", "c", "f0", "f1", "f2", "th"] as const;
const FOOT = ["x", "y", "z", "a"] as const;
const BODY = [
  "x",
  "y",
  "dip",
  "turn",
  "tip",
  "lean",
  "squash",
  "nod",
  "look",
  "roll",
  "laptop",
  "caps",
  "lookX",
  "lookY",
  "brolly",
  "cup",
  "board",
  "shades",
  "ball",
  "ballX",
  "ballY",
  "ballZ",
] as const;
export const names = [
  ...BODY,
  ...HAND.flatMap((k) => [`h0${k}`, `h1${k}`]),
  ...FOOT.flatMap((k) => [`f0${k}`, `f1${k}`]),
];

/** How far the first, second and third finger and the thumb are closed. */
export const grips = {
  open: [0, 0, 0, 0],
  soft: [0.42, 0.48, 0.55, 0.35],
  fist: [1, 1, 1, 1],
  point: [0, 1, 1, 0.9],
  two: [0, 0, 1, 1],
  thumb: [1, 1, 1, 0],
  edge: [0.92, 0.92, 0.92, 0.5],
} as const;
export type Grip = keyof typeof grips;

/** What the robot should look like now. An act writes into it, and the springs follow. */
export class Pose {
  n: Record<string, number> = {};
  eyes: Eye = "dot";
  mouth: Mouth = "smile";
  open = 0;
  blush = 0.9;
  /** The height around which `tip` and `lean` turn the whole robot. */
  pivot = 0;
  wink = 0;

  constructor() {
    this.clear();
  }
  clear() {
    for (const k of names) this.n[k] = 0;
    this.eyes = "dot";
    this.mouth = "smile";
    this.open = this.pivot = this.wink = 0;
    this.blush = 0.9;
    return this;
  }
  /** Changes some of the body numbers. */
  set(part: Partial<Record<(typeof BODY)[number], number>>) {
    Object.assign(this.n, part);
    return this;
  }
  /**
   * Places a hand. `s` is 0 for the hand on the left of the screen and 1 for the one on the right. `x` grows away
   * from the body. `c` tilts it outwards: at 0 the fingers point up, at PI they point down.
   */
  hand(s: 0 | 1, x: number, y: number, z: number, c = 0, grip: Grip = "soft", a = 0, b = 0) {
    const n = this.n,
      k = `h${s}`,
      g = grips[grip];
    n[k + "x"] = x;
    n[k + "y"] = y;
    n[k + "z"] = z;
    n[k + "a"] = a;
    n[k + "b"] = b;
    n[k + "c"] = c;
    n[k + "f0"] = g[0];
    n[k + "f1"] = g[1];
    n[k + "f2"] = g[2];
    n[k + "th"] = g[3];
    return this;
  }
  both(x: number, y: number, z: number, c = 0, grip: Grip = "soft", a = 0, b = 0) {
    return this.hand(0, x, y, z, c, grip, a, b).hand(1, x, y, z, c, grip, a, b);
  }
  foot(s: 0 | 1, x: number, y: number, z: number, a = 0) {
    const n = this.n,
      k = `f${s}`;
    n[k + "x"] = x;
    n[k + "y"] = y;
    n[k + "z"] = z;
    n[k + "a"] = a;
    return this;
  }
  face(eyes: Eye, mouth: Mouth, open = 0) {
    this.eyes = eyes;
    this.mouth = mouth;
    this.open = open;
    return this;
  }
}
