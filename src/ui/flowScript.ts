/**
 * The script of the steps section: ten cursors draw a big screen, and then build a website on it.
 * From -2 to 0 they draw the screen, then time runs from 0 to 6, one unit for each step.
 * All places are in em on a field of 62 by 37, so the scene has the same shape on every screen.
 */
/** `c` is how much of a thing is drawn, from its upper left corner to its lower right one. */
export type Pose = {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  r: number;
  s: number;
  o: number;
  c: number;
};
type Ease = "io" | "in" | "out" | "back" | "line";
type Key = { t: number; e: Ease; p: Pose };
const zero: Pose = { x: 0, y: 0, z: 0, rx: 0, ry: 0, r: 0, s: 1, o: 1, c: 1 };
const eases: Record<Ease, (k: number) => number> = {
  io: (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2),
  in: (k) => k * k * k,
  out: (k) => 1 - (1 - k) ** 3,
  back: (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2,
  line: (k) => k,
};

export const tracks: Record<string, Key[]> = {};
/** Adds a place in time. What is not named stays as it was. */
const key = (name: string, t: number, p: Partial<Pose>, e: Ease = "io") => {
  const all = (tracks[name] ??= []),
    last = all.at(-1)?.p ?? zero;
  all.push({ t, e, p: { ...last, ...p } });
};
export function poseAt(name: string, t: number): Pose {
  const all = tracks[name];
  if (t <= all[0].t) return { ...all[0].p };
  for (let i = 1; i < all.length; i++) {
    const b = all[i];
    if (t > b.t) continue;
    const a = all[i - 1],
      k = eases[b.e]((t - a.t) / (b.t - a.t || 1)),
      out = {} as Pose;
    for (const n in zero) {
      const m = n as keyof Pose;
      out[m] = a.p[m] + (b.p[m] - a.p[m]) * k;
    }
    return out;
  }
  return { ...all.at(-1)!.p };
}
const n = (v: number) => +v.toFixed(3);
export const css = (p: Pose) => ({
  transform: `translate3d(${n(p.x)}em, ${n(p.y)}em, ${n(p.z)}em)${p.rx ? ` rotateX(${n(p.rx)}deg)` : ""}${p.ry ? ` rotateY(${n(p.ry)}deg)` : ""}${p.r ? ` rotate(${n(p.r)}deg)` : ""}${p.s !== 1 ? ` scale(${n(p.s)})` : ""}`,
  opacity: n(Math.max(0, Math.min(1, p.o))),
  clipPath: p.c < 1 ? `inset(0 ${n((1 - p.c) * 100)}% ${n((1 - p.c) * 100)}% 0 round 0.5em)` : "none",
  visibility: p.o <= 0.004 || p.s <= 0.004 || p.c <= 0.004 ? ("hidden" as const) : ("visible" as const),
});

/** The page being built lies at PX, PY on the screen. Place and size of its parts, inside the page. */
export const PX = 12,
  PY = 4.4,
  PW = 38,
  PH = 20.8;
export const parts = {
  logo: [1.6, 1, 12, 1.9],
  nav: [21, 1, 15.4, 1.9],
  title: [1.6, 4.3, 18.6, 6.2],
  text: [1.6, 11.6, 15.6, 2.9],
  order: [1.6, 15.6, 9, 3],
  menu: [11.4, 15.6, 8, 3],
  photo: [21, 3.9, 15.4, 15.2],
  house: [18.4, 3.9, 20, 15],
  tag: [27.6, 15.6, 9.8, 3.5],
} as const;
export type Part = keyof typeof parts;
/** The pieces of the screen. */
export const pieces = {
  foot: [24, 1.3],
  neck: [12, 7],
  back: [64.2, 39.2],
  mon: [64.2, 39.2],
  glass: [62, 37],
  top: [62, 3],
  left: [11, 34],
  right: [11, 34],
} as const;
type Piece = keyof typeof pieces;

/** The people and jobs behind the cursors, with their colours. */
export const cursors = {
  you: ["You", "#f1ebe2"],
  ahsan: ["Ahsan", "#ff6b2c"],
  layout: ["Layout", "#4ba6ff"],
  words: ["Words", "#f6b73c"],
  photos: ["3D", "#35c46a"],
  colour: ["Colour", "#ff8f86"],
  buttons: ["Buttons", "#9cc9ff"],
  code: ["Code", "#c5ccdd"],
  speed: ["Speed", "#8fe0ab"],
  test: ["Testing", "#ffd98a"],
} as const;
type Who = keyof typeof cursors;
const cur = (who: Who, t: number, x: number, y: number, p: Partial<Pose> = {}, e: Ease = "io") =>
  key(`cur-${who}`, t, { x, y, ...p }, e);
/** Where a cursor waits when it has nothing in its hand: around the screen, so the work stays free. */
const home: Record<Who, [number, number]> = {
  you: [-4.5, 25],
  ahsan: [57, -3.6],
  layout: [-5, 4],
  words: [-5, 14.5],
  photos: [64, 23],
  colour: [30, 39.4],
  buttons: [9, 39.6],
  code: [58, 38.6],
  speed: [64, 9],
  test: [45, 39.8],
};
const rest = (who: Who, t: number) => cur(who, t, ...home[who], { z: 3, s: 1 });

/** While a cursor holds something, it has a frame in the colour of the cursor. */
export const holds: { name: string; from: number; to: number; c: string }[] = [];
/** A cursor takes a thing by its corner and moves it. Both follow the same curve, so the hand never leaves it. */
function move(
  who: Who,
  name: string,
  [w, h]: readonly [number, number],
  [ox, oy]: [number, number],
  t0: number,
  t1: number,
  to: Partial<Pose>,
  high = 0,
) {
  const from = poseAt(name, t0),
    end = { ...from, ...to },
    mid = { ...from },
    tm = (t0 + t1) / 2;
  for (const m in zero) mid[m as keyof Pose] = (from[m as keyof Pose] + end[m as keyof Pose]) / 2;
  mid.z += high;
  const hand = (p: Pose): Partial<Pose> => ({
    x: ox + p.x + w * p.s * 0.94,
    y: oy + p.y + h * p.s * 0.9,
    z: p.z + 1.2,
    o: 1,
  });
  const a = hand(from),
    m = hand(mid),
    b = hand(end);
  cur(who, t0, a.x!, a.y!, { ...a, s: 0.86 });
  key(name, t0, {});
  key(name, tm, mid, "in");
  key(name, t1, end, "out");
  cur(who, tm, m.x!, m.y!, m, "in");
  cur(who, t1, b.x!, b.y!, b, "out");
  cur(who, t1 + 0.03, b.x!, b.y!, { s: 1 });
  holds.push({ name, from: t0, to: t1 + 0.02, c: cursors[who][1] });
}
const carry = (who: Who, part: Part, t0: number, t1: number, to: Partial<Pose>, high = 0) =>
  move(who, part, [parts[part][2], parts[part][3]], [PX, PY], t0, t1, to, high);

// Before the first step the hands draw the screen. A line grows, and the hand is always at its end.
type Dot = [number, number];
const round = (x: number, y: number, w: number, h: number, q: number): Dot[] => {
  const out: Dot[] = [[x + w * 0.3, y]];
  (
    [
      [x + w - q, y + q, -90],
      [x + w - q, y + h - q, 0],
      [x + q, y + h - q, 90],
      [x + q, y + q, 180],
    ] as const
  ).forEach(([cx, cy, a]) => {
    for (let i = 0; i <= 4; i++) {
      const v = ((a + i * 22.5) * Math.PI) / 180;
      out.push([cx + Math.cos(v) * q, cy + Math.sin(v) * q]);
    }
  });
  return [...out, [x + w * 0.3, y]];
};
export const lines: { name: string; dots: Dot[]; c: string }[] = [];
function trace(who: Who, name: string, dots: Dot[], t0: number, t1: number) {
  const far = dots.map((d, i) => (i ? Math.hypot(d[0] - dots[i - 1][0], d[1] - dots[i - 1][1]) : 0)),
    all = far.reduce((a, b) => a + b);
  lines.push({ name, dots, c: cursors[who][1] });
  key(name, t0, { o: 1, c: 0 });
  key(name, t1, { c: 1 }, "line");
  let gone = 0;
  dots.forEach(([x, y], i) => {
    gone += far[i];
    cur(
      who,
      t0 + ((t1 - t0) * gone) / all,
      x,
      y,
      { z: 0.3, s: i === dots.length - 1 ? 1 : 0.86, o: 1 },
      i ? "line" : "io",
    );
  });
}
/** A hand pulls a thing open from its upper left corner to its lower right one. */
function paint(who: Who, name: string, [x, y, w, h]: readonly number[], t0: number, t1: number, z = 0) {
  key(name, t0, { x, y, z, o: 1, c: 0 });
  key(name, t1, { c: 1 });
  const a = parts[name as Part] ? [PX, PY] : [0, 0];
  cur(who, t0, a[0] + x, a[1] + y, { o: 1, z: z + 0.6, s: 0.86 });
  cur(who, t1, a[0] + x + w, a[1] + y + h, { s: 0.86 });
  cur(who, t1 + 0.02, a[0] + x + w, a[1] + y + h, { s: 1 });
}
for (const w in home) {
  const [x, y] = home[w as Who];
  cur(w as Who, -2, x < 30 ? -44 : 92, y + 12, { z: 2, o: 1 });
}
trace("ahsan", "line-screen", round(-1.1, -1.1, 64.2, 39.2, 2), -1.42, -0.86);
trace(
  "layout",
  "line-stand",
  [
    [26, 38.1],
    [25.4, 42.4],
    [19.4, 42.4],
    [19, 42.8],
    [19, 43.6],
    [43, 43.6],
    [43, 42.8],
    [42.6, 42.4],
    [36.6, 42.4],
    [36, 38.1],
  ],
  -1.2,
  -0.84,
);
// The line is closed, and the shape fills with its material.
key("back", -0.9, { x: -1.1, y: -1.1, z: -1.6, o: 0 });
key("back", -0.76, { o: 1 });
key("mon", -0.88, { x: -1.1, y: -1.1, z: -0.1, o: 0 });
key("mon", -0.72, { o: 1 });
key("neck", -0.86, { x: 25, y: 36, z: -2.4, o: 0 });
key("neck", -0.74, { o: 1 });
key("foot", -0.86, { x: 19, y: 42.4, z: -1, o: 0 });
key("foot", -0.74, { o: 1 });
for (const l of lines) {
  key(l.name, -0.72, {});
  key(l.name, -0.6, { o: 0 });
}
// Then the program inside it: the ground, the bar, both sides and the empty page.
paint("photos", "glass", [0, 0, ...pieces.glass], -0.76, -0.56);
paint("colour", "right", [51, 3, ...pieces.right], -0.58, -0.36, 0.1);
paint("buttons", "top", [0, 0, ...pieces.top], -0.54, -0.36, 0.2);
paint("words", "left", [0, 3, ...pieces.left], -0.5, -0.28, 0.1);
key("sheet", -0.32, { s: 0 });
key("sheet", -0.08, { s: 1 });
cur("layout", -0.32, PX, PY, { z: 1.4, s: 0.86 });
cur("layout", -0.08, PX + PW, PY + PH);
cur("layout", -0.04, PX + PW, PY + PH, { s: 1 });
rest("layout", 0.12);
holds.push({ name: "sheet", from: -0.32, to: -0.06, c: cursors.layout[1] });
rest("ahsan", -0.6);
rest("photos", -0.34);
rest("colour", -0.16);
rest("buttons", -0.18);
rest("words", -0.08);
rest("you", -0.9);
rest("test", -1);
rest("code", -1.1);
rest("speed", -0.7);

/** A cursor pulls a box open from its upper left corner. */
function drawBox(who: Who, part: Part, t0: number, t1: number) {
  const [x, y, w, h] = parts[part],
    name = `plan-${part}`;
  key(name, t0, { x, y, s: 0, o: 1 });
  key(name, t1, { s: 1 });
  cur(who, t0, PX + x, PY + y, { o: 1, z: 1, s: 0.86 });
  cur(who, t1, PX + x + w, PY + y + h, { s: 0.86 });
  cur(who, t1 + 0.03, PX + x + w, PY + y + h, { s: 1 });
}
/** A cursor presses a part onto the page. */
function stamp(who: Who, part: Part, t: number) {
  const [x, y, w, h] = parts[part];
  cur(who, t - 0.08, PX + x + w / 2, PY + y + h / 2, { o: 1, z: 2, s: 1 });
  cur(who, t, PX + x + w / 2, PY + y + h / 2, { s: 0.7 }, "in");
  cur(who, t + 0.08, PX + x + w / 2, PY + y + h / 2, { s: 1 }, "out");
  key(part, t - 0.01, { x, y, s: 0, o: 1, z: 3 });
  key(part, t + 0.16, { s: 1, z: 0 }, "back");
}
const leaves = (name: string, t: number, y = -3) => {
  key(name, t, {});
  key(name, t + 0.12, { o: 0, y: poseAt(name, t).y + y, z: 5 }, "in");
};

// 0. Talk: three messages.
(
  [
    ["say-1", 13.6, 6.2, "you", 0.14],
    ["say-2", 26.6, 13.6, "ahsan", 0.4],
    ["say-3", 13.6, 21, "you", 0.66],
  ] as const
).forEach(([name, x, y, who, t]) => {
  cur(who, t, x + (who === "you" ? 1 : 20), y + 6.4, { z: 4 });
  key(name, t, { x, y: y + 2, s: 0, o: 1, z: 0 });
  key(name, t + 0.16, { y, s: 1, z: 2.4 }, "back");
  leaves(name, 0.96 + t * 0.12);
});

// 1. Plan: many hands draw the outline of the page.
drawBox("ahsan", "logo", 1.14, 1.34);
drawBox("layout", "nav", 1.12, 1.4);
drawBox("words", "title", 1.16, 1.44);
drawBox("photos", "photo", 1.13, 1.46);
drawBox("words", "text", 1.54, 1.76);
drawBox("buttons", "order", 1.5, 1.7);
drawBox("layout", "menu", 1.56, 1.76);
drawBox("photos", "tag", 1.62, 1.8);
cur("you", 1.2, 53, 30);
cur("you", 1.66, 58, 12.8);
cur("you", 1.72, 58, 12.8, { s: 0.7 });
cur("you", 1.8, 58, 12.8, { s: 1 });

// 2. Collect: the files come in from all sides and wait in the tray below the page.
key("tray", 1.86, { x: PX, y: 30, o: 0 });
key("tray", 2.08, { y: 26.6, o: 1 }, "out");
key("house", 2, { x: 50, y: 30, z: 18, r: 14, s: 0.6, o: 0 });
key("house", 2.06, { o: 1 });
key("logo", 2, { x: -34, y: 20, z: 14, r: -14, s: 0.9, o: 0 });
key("logo", 2.06, { o: 1 });
key("title", 2.2, { x: -34, y: 34, z: 16, r: 12, s: 0.5, o: 0 });
key("title", 2.26, { o: 1 });
key("text", 2.36, { x: 50, y: 16, z: 14, r: -10, s: 0.7, o: 0 });
key("text", 2.42, { o: 1 });
key("tag", 2.6, { x: -30, y: 30, z: 16, r: -16, s: 1, o: 0 });
key("tag", 2.66, { o: 1 });
carry("you", "logo", 2.06, 2.38, { x: 0.8, y: 24.1, z: 1, r: -2, s: 0.66 }, 3);
carry("photos", "house", 2.1, 2.46, { x: 28.4, y: 22.2, z: 1, r: 0, s: 0.46 }, 3);
carry("words", "title", 2.26, 2.58, { x: 10, y: 23.9, z: 1, r: 2, s: 0.42 }, 3);
carry("ahsan", "text", 2.42, 2.7, { x: 19, y: 24.2, z: 1, r: -2, s: 0.58 }, 3);
key("miss", 2.36, { x: 14, y: 33.4, s: 0, o: 1, z: 3 });
key("miss", 2.46, { s: 1 }, "back");
key("miss", 2.9, {});
key("miss", 2.98, { o: 0 });
carry("you", "tag", 2.68, 2.9, { x: 2.2, y: 27.2, z: 1, r: 2, s: 0.74 }, 3);

// 3. Build: everybody works at the same time, and the house goes up floor by floor.
const put = (who: Who, part: Part, t0: number, t1: number, z = 0) =>
  carry(who, part, t0, t1, { x: parts[part][0], y: parts[part][1], z, r: 0, s: 1 }, 5);
cur("colour", 3.1, PX, PY + 9, { z: 2 });
cur("colour", 3.14, PX, PY + 9, { s: 0.8 });
cur("colour", 3.5, PX + PW, PY + 12, { s: 0.8 });
cur("colour", 3.55, PX + PW, PY + 12, { s: 1 });
rest("colour", 3.8);
key("wash", 3.14, { o: 0 });
key("wash", 3.5, { o: 1 });
stamp("photos", "photo", 3.08);
put("photos", "house", 3.14, 3.34, 1.6);
// The 3D hand goes round the house while it rises.
[
  [24, 17],
  [38, 9],
  [30, 5.5],
  [21, 8],
  [37, 14],
].forEach(([x, y], i) => cur("photos", 3.42 + i * 0.12, PX + x, PY + y, { z: 4 }));
put("words", "title", 3.2, 3.5);
put("ahsan", "logo", 3.12, 3.36);
put("words", "text", 3.56, 3.8);
stamp("layout", "nav", 3.4);
stamp("buttons", "order", 3.52);
stamp("buttons", "menu", 3.74);
put("you", "tag", 3.6, 3.86, 2.4);
cur("code", 3.1, 8, 12, { z: 2 });
cur("code", 3.5, 8.4, 19);
cur("code", 3.9, 7.6, 24.5);
cur("speed", 3.2, 54, 20, { z: 2 });
cur("speed", 3.8, 57, 13);
(
  [
    ["logo", 3.3],
    ["nav", 3.42],
    ["title", 3.44],
    ["text", 3.76],
    ["photo", 3.12],
    ["order", 3.54],
    ["menu", 3.76],
    ["tag", 3.82],
  ] as const
).forEach(([p, t]) => {
  key(`plan-${p}`, t, {});
  key(`plan-${p}`, t + 0.05, { o: 0 });
});
key("tray", 3.8, {});
key("tray", 3.98, { y: 31, o: 0 }, "in");

// 4. Check: the same page on a phone, one wish from the client, and it is done at once.
key("phone", 4, { x: 58, y: 46, z: 12, ry: -30, r: 10, s: 1, o: 0 });
key("phone", 4.06, { o: 1 });
key("phone", 4.38, { x: 50.4, y: 14.6, z: 11, ry: -12, r: 2 }, "out");
cur("test", 4.05, 60, 46, { z: 13 });
cur("test", 4.4, 58, 32);
cur("test", 4.7, 57.6, 31);
cur("test", 4.75, 57.6, 31, { s: 0.7 });
cur("test", 4.82, 57.6, 31, { s: 1 });
cur("you", 4.12, PX + 9.6, PY + 20.4, { z: 4, s: 1 });
key("note", 4.14, { x: 6.5, y: 20.4, s: 0, o: 1, z: 4 });
key("note", 4.26, { s: 1 }, "back");
key("note", 4.86, {});
key("note", 4.94, { s: 0 }, "in");
cur("ahsan", 4.34, PX + 10, PY + 18.4, { z: 2 });
cur("ahsan", 4.38, PX + 10, PY + 18.4, { s: 0.8 });
cur("ahsan", 4.6, PX + 1.6 + 9 * 1.2, PY + 15.4 + 3 * 1.2, { s: 0.8 });
cur("ahsan", 4.64, PX + 12.3, PY + 19.1, { s: 1 });
key("order", 4.38, {});
key("order", 4.6, { s: 1.2, y: 15.2 });
key("menu", 4.38, {});
key("menu", 4.6, { x: 13 });
holds.push({ name: "order", from: 4.38, to: 4.62, c: cursors.ahsan[1] });
rest("photos", 4.3);
rest("layout", 4.2);
rest("words", 4.3);
rest("buttons", 4.3);
rest("code", 4.4);
rest("speed", 4.3);

// 5. Go live: one press, the page fills the whole screen, and the house comes out of it.
cur("ahsan", 5.06, 57.6, 1.9, { z: 3 });
cur("ahsan", 5.12, 57.6, 1.9, { s: 0.7 }, "in");
cur("ahsan", 5.2, 57.6, 1.9, { s: 1 }, "out");
key("left", 5.1, {});
key("left", 5.36, { x: -12, o: 0 }, "in");
key("right", 5.1, {});
key("right", 5.36, { x: 63, o: 0 }, "in");
key("page", 5.16, { x: PX, y: PY });
key("page", 5.56, { x: 0, y: 3, s: 62 / PW });
key("house", 5.2, {});
key("house", 5.72, { x: 17.4, y: 2.2, z: 7, s: 1.16 }, "back");
key("tag", 5.2, {});
key("tag", 5.7, { x: 21, y: 16.6, z: 9 });
key("phone", 5.16, {});
key("phone", 5.5, { x: 74, y: 24, z: 14, ry: -40, r: 12, o: 0 }, "in");
key("file", 5.1, {});
key("file", 5.2, { o: 0 });
key("url", 5.18, { o: 0 });
key("url", 5.32, { o: 1 });
// The team goes round the finished screen once.
(Object.keys(home) as Who[]).forEach((who, i) => {
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI * 0.9 + (i / 10 + k * 0.16) * Math.PI * 2;
    cur(
      who,
      Math.max(5.26, 5.34 + k * 0.13),
      30 + Math.cos(a) * 37.5,
      18.5 + Math.sin(a) * 23,
      { z: 8, s: 1.1 },
      k ? "line" : "io",
    );
  }
});
export const BITS = 26;
for (let i = 0; i < BITS; i++) {
  const a = (i / BITS) * Math.PI * 2,
    far = 1 + (i % 3) * 0.14;
  key(`bit-${i}`, 5.3, { x: 31, y: 18, s: 0, o: 1, z: -4 });
  key(
    `bit-${i}`,
    5.8,
    { x: 31 + Math.cos(a) * 40 * far, y: 18 + Math.sin(a) * 26 * far, r: i * 47, s: 1 },
    "out",
  );
}

/** Which picture of the house is shown: 18 of it going up, then 24 of it turning round once. */
export const houseAt = (t: number) =>
  t < 3.34
    ? 0
    : t < 4
      ? Math.min(17, Math.floor(((t - 3.34) / 0.6) * 18))
      : 18 + (Math.floor(Math.min(1, (t - 4) / 1.9) * 24) % 24);

// After the last step the team leaves the finished site. Its first visitor comes, and books.
for (let i = 0; i < BITS; i++) {
  key(`bit-${i}`, 6, {});
  key(`bit-${i}`, 6.3, { y: poseAt(`bit-${i}`, 6).y + 14, o: 0 }, "in");
}
(Object.keys(home) as Who[]).forEach((who) => {
  const p = poseAt(`cur-${who}`, 6);
  cur(who, 6, p.x, p.y);
  cur(who, 6.32, 31 + (p.x - 31) * 1.5, 18.5 + (p.y - 18.5) * 1.6, { o: 0 }, "in");
});
key("guest", 6.5, { x: 66, y: 40, z: 10, s: 1.3, o: 0 });
key("guest", 6.54, { o: 1 });
key("guest", 6.86, { x: 15, y: 32.4 }, "out");
key("guest", 6.9, { s: 0.95 }, "in");
key("guest", 6.97, { s: 1.3 }, "out");
key("order", 6.88, {});
key("order", 6.91, { s: 1.1, x: 2.05, y: 15.35 }, "in");
key("order", 7, { s: 1.2, x: 1.6, y: 15.2 }, "back");
/** The booking comes in at this time. */
export const BOOKED = 6.95;

// The room: the camera moves around the screen all the time.
key("rig", -2, { rx: 34, ry: 30, r: -6, y: 6, s: 0.72 });
key("rig", -1, { rx: 20, ry: 26, r: -2, y: 1, s: 0.84 });
key("rig", -0.3, { rx: 12, ry: -12, r: 0, y: 0, s: 0.92 });
key("rig", 0.1, { rx: 10, ry: 10, s: 0.97 });
key("rig", 1, { rx: 7, ry: 8 });
key("rig", 1.8, { rx: 7, ry: -4 });
key("rig", 2.4, { rx: 25, ry: 3, r: -3, s: 0.92 });
key("rig", 3, { rx: 23, ry: 0, r: -2 });
key("rig", 3.9, { rx: 9, ry: 12, r: 0, s: 0.97 });
key("rig", 4.6, { rx: 5, ry: 14 });
key("rig", 5.2, { rx: 3, ry: -9 });
key("rig", 5.75, { rx: 0, ry: 0, s: 1 });
/** On a phone the camera goes near to the page, and steps back at the end. A tablet has room for the whole screen, so it stays further away. */
export const zoom = (t: number, near = 0.42) => {
  const k = (a: number, b: number) => eases.io(Math.min(1, Math.max(0, (t - a) / (b - a))));
  return 1 + near * (k(-0.2, 0.2) - k(5.1, 5.6));
};

/** The rows of the side panels light up at these times. */
export const layers: [string, number][] = [
  ["Logo", 3.36],
  ["Menu bar", 3.42],
  ["Heading", 3.5],
  ["3D house", 3.34],
  ["Text", 3.8],
  ["Buttons", 3.54],
  ["Room list", 3.86],
];
export const panels: { t: string; from: number; rows: [string, string, number][] }[] = [
  {
    t: "The goal",
    from: 0,
    rows: [
      ["Who", "People who want a home", 0.3],
      ["What", "Look around in 3D", 0.72],
      ["Then", "Book a visit", 0.8],
    ],
  },
  {
    t: "The plan",
    from: 1,
    rows: [
      ["Pages", "Four", 1.3],
      ["Price", "Agreed", 1.72],
      ["Date", "Agreed", 1.8],
    ],
  },
  {
    t: "Your files",
    from: 2,
    rows: [
      ["Logo", "Here", 2.38],
      ["House plan", "Here", 2.46],
      ["Text", "Here", 2.7],
      ["Rooms", "Here", 2.9],
    ],
  },
  {
    t: "The work",
    from: 3,
    rows: [
      ["Design", "Done", 3.5],
      ["3D house", "Done", 3.94],
      ["Code", "Done", 3.96],
    ],
  },
  {
    t: "The check",
    from: 4,
    rows: [
      ["Phone", "Good", 4.45],
      ["Computer", "Good", 4.62],
      ["Speed", "Good", 4.72],
    ],
  },
];
for (const [i, p] of panels.entries()) {
  key(`panel-${i}`, p.from - 0.06, { o: i ? 0 : 1 });
  key(`panel-${i}`, p.from + 0.04, { o: 1 });
  if (i < 4) {
    key(`panel-${i}`, p.from + 0.95, {});
    key(`panel-${i}`, p.from + 1, { o: 0 });
  }
}
