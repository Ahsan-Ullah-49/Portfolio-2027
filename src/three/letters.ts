import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type P = [number, number];
/** One letter as a solid. The base line is y = 0 and a capital is 1 high. `x` is its left edge in the word. */
export type Glyph = {
  ch: string;
  x: number;
  w: number;
  lines: THREE.Vector2[][];
  geometry: THREE.BufferGeometry;
};

/** Removes the points that a straight line would also reach. */
function thin(list: P[], far: number): P[] {
  if (list.length < 3) return list;
  const [a, b] = [list[0], list.at(-1)!],
    dx = b[0] - a[0],
    dy = b[1] - a[1],
    len = Math.hypot(dx, dy);
  let most = 0,
    at = 0;
  for (let i = 1; i < list.length - 1; i++) {
    const p = list[i],
      k = len < 1e-6 ? 0 : Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (len * len))),
      d = Math.hypot(p[0] - a[0] - dx * k, p[1] - a[1] - dy * k);
    if (d > most) {
      most = d;
      at = i;
    }
  }
  return most <= far
    ? [a, b]
    : [...thin(list.slice(0, at + 1), far).slice(0, -1), ...thin(list.slice(at), far)];
}
/** A sharp corner is a few tiny steps in the picture. They become one point again, where the two long sides meet. */
function corners(l: P[]): P[] {
  let list = l;
  for (let turn = 0; turn < 4; turn++) {
    const n = list.length,
      len = (i: number) =>
        Math.hypot(list[(i + 1) % n][0] - list[i % n][0], list[(i + 1) % n][1] - list[i % n][1]);
    const drop = new Set<number>(),
      put = new Map<number, P>();
    for (let i = 0; i < n; i++) {
      // A run of one to three short sides between two long ones.
      if (len(i + n - 1) < 9 || len(i) > 3.4) continue;
      let k = i;
      while (k < i + 4 && len(k) <= 3.4) k++;
      if (k >= i + 4 || len(k) < 9 || drop.has(i % n)) continue;
      const a = list[(i + n - 1) % n],
        b = list[i],
        c = list[k % n],
        d = list[(k + 1) % n],
        ux = b[0] - a[0],
        uy = b[1] - a[1],
        vx = d[0] - c[0],
        vy = d[1] - c[1],
        det = ux * vy - uy * vx;
      if (Math.abs(det) < 0.2 * Math.hypot(ux, uy) * Math.hypot(vx, vy)) continue;
      const s = ((c[0] - b[0]) * vy - (c[1] - b[1]) * vx) / det,
        p: P = [b[0] + ux * s, b[1] + uy * s];
      if (Math.hypot(p[0] - b[0], p[1] - b[1]) > 9) continue;
      put.set(i, p);
      for (let q = i + 1; q <= k; q++) drop.add(q % n);
    }
    if (!put.size) break;
    list = list.flatMap((p, i) => (put.has(i) ? [put.get(i)!] : drop.has(i) ? [] : [p]));
  }
  return list;
}
const area = (l: P[]) =>
  l.reduce((s, p, i) => {
    const q = l[(i + 1) % l.length];
    return s + p[0] * q[1] - q[0] * p[1];
  }, 0) / 2;
const inside = (p: P, l: P[]) =>
  l.reduce((on, a, i) => {
    const b = l[(i + 1) % l.length];
    return a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]
      ? !on
      : on;
  }, false);

/** Walks along the edge of everything that is drawn on the canvas and returns the closed lines, in pixels. */
function trace(c: CanvasRenderingContext2D, W: number, H: number) {
  const px = c.getImageData(0, 0, W, H).data,
    v = (x: number, y: number) => px[(y * W + x) * 4 + 3] / 255 - 0.5;
  const next = new Map<number, number>(),
    spot = new Map<number, P>();
  for (let y = 0; y < H - 1; y++)
    for (let x = 0; x < W - 1; x++) {
      const k = [v(x, y), v(x + 1, y), v(x + 1, y + 1), v(x, y + 1)],
        n = k.filter((a) => a > 0).length;
      if (!n || n === 4) continue;
      const ids = [2 * (y * W + x), 2 * (y * W + x + 1) + 1, 2 * ((y + 1) * W + x), 2 * (y * W + x) + 1];
      const at = (e: number): P => {
        const a = k[e],
          b = k[(e + 1) % 4],
          t = a / (a - b);
        return e === 0
          ? [x + t, y]
          : e === 1
            ? [x + 1, y + t]
            : e === 2
              ? [x + 1 - t, y + 1]
              : [x, y + 1 - t];
      };
      for (let e = 0; e < 4; e++) {
        if (k[e] > 0 || k[(e + 1) % 4] <= 0) continue;
        let o = (e + 1) % 4;
        while (!(k[o] > 0 && k[(o + 1) % 4] <= 0)) o = (o + 1) % 4;
        next.set(ids[e], ids[o]);
        spot.set(ids[e], at(e));
        spot.set(ids[o], at(o));
      }
    }
  const loops: P[][] = [];
  while (next.size) {
    const loop: P[] = [];
    let id = next.keys().next().value as number;
    while (next.has(id)) {
      loop.push(spot.get(id)!);
      const to = next.get(id)!;
      next.delete(id);
      id = to;
    }
    if (loop.length > 8) loops.push(loop);
  }
  return loops;
}

/** Round edges, but a front that stays perfectly flat. */
function smooth(raw: THREE.BufferGeometry) {
  const g = toCreasedNormals(raw, 0.62),
    p = g.getAttribute("position"),
    n = g.getAttribute("normal"),
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1).sub(a);
    c.fromBufferAttribute(p, i + 2).sub(a);
    const z = b.cross(c).normalize().z;
    if (Math.abs(z) > 0.999) for (let k = 0; k < 3; k++) n.setXYZ(i + k, 0, 0, Math.sign(z));
  }
  return g;
}

/** Makes the letters of a line of text. The outlines come from the font of the page, so no font file is needed. */
export function letters(
  text: string,
  family: string,
  {
    weight = 900,
    stretch = "normal",
    depth = 0.34,
    bevel = 0.035,
    round = 3,
  }: { weight?: number; stretch?: string; depth?: number; bevel?: number; round?: number } = {},
) {
  const S = 190,
    pad = 8,
    el = document.createElement("canvas"),
    c = el.getContext("2d", { willReadFrequently: true })!,
    font = `${weight} ${S}px ${family}`;
  const set = () => {
    if ("fontStretch" in c) c.fontStretch = stretch as CanvasFontStretch;
    c.font = font;
  };
  set();
  const high = c.measureText("H").actualBoundingBoxAscent,
    made = new Map<
      string,
      { w: number; left: number; lines: THREE.Vector2[][]; geometry: THREE.BufferGeometry }
    >();
  const one = (ch: string) => {
    const old = made.get(ch);
    if (old) return old;
    set();
    const m = c.measureText(ch),
      left = Math.ceil(m.actualBoundingBoxLeft),
      up = Math.ceil(m.actualBoundingBoxAscent),
      W = left + Math.ceil(m.actualBoundingBoxRight) + pad * 2,
      H = up + Math.ceil(m.actualBoundingBoxDescent) + pad * 2;
    el.width = W;
    el.height = H;
    set();
    c.fillText(ch, left + pad, up + pad);
    const loops = trace(c, W, H).map((l) => {
      const half = Math.floor(l.length / 2);
      return corners([
        ...thin(l.slice(0, half + 1), 0.22).slice(0, -1),
        ...thin([...l.slice(half), l[0]], 0.22).slice(0, -1),
      ]);
    });
    const big = Math.sign(area(loops.reduce((a, b) => (Math.abs(area(b)) > Math.abs(area(a)) ? b : a))));
    const to = (l: P[]) => l.map(([x, y]) => new THREE.Vector2((x - pad) / high, (up + pad - y) / high));
    const outer = loops.filter((l) => Math.sign(area(l)) === big),
      holes = loops.filter((l) => Math.sign(area(l)) !== big);
    const shapes = outer.map((l) => {
      const s = new THREE.Shape(to(l));
      s.holes.push(...holes.filter((h) => inside(h[0], l)).map((h) => new THREE.Path(to(h))));
      return s;
    });
    const w = (W - pad * 2) / high,
      raw = new THREE.ExtrudeGeometry(shapes, {
        depth: depth - bevel * 2,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelOffset: -bevel,
        bevelSegments: round,
        steps: 1,
      });
    raw.translate(-w / 2, 0, bevel - depth / 2);
    const g = { w, left: left / high, lines: loops.map(to), geometry: smooth(raw) };
    made.set(ch, g);
    return g;
  };
  const chars = [...text],
    places = chars.map((_, i) => {
      set();
      return c.measureText(chars.slice(0, i + 1).join("")).width - c.measureText(chars[i]).width;
    });
  const list: Glyph[] = chars.flatMap((ch, i) => {
    if (ch === " ") return [];
    const g = one(ch);
    return [{ ch, x: places[i] / high - g.left, w: g.w, lines: g.lines, geometry: g.geometry }];
  });
  const end = list.at(-1)!;
  return { list, width: end.x + end.w - list[0].x, left: list[0].x };
}
