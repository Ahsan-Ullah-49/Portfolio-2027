import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { leaf, letter } from "@/ui/Mark";
import { face } from "../kit";
import { makeFace } from "./face";
import { makeProps } from "./props";

/*
 * Enter, the robot of the site. One unit is about a third of his height and his soles stand on y = 0.
 * His hands and shoes float: nothing holds them, so they can go anywhere without breaking an elbow.
 */

/** Half the width, height and depth of the head, and how square it is. 2 would be an egg. */
const HEAD = { x: 0.94, y: 0.73, z: 0.74, n: 3.1 };
export const HEAD_Y = 1.88;

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** How far the front of the head stands out at a point, so the visor can follow its curve. */
const front = (x: number, y: number) =>
  HEAD.z * Math.max(0, 1 - Math.abs(x / HEAD.x) ** HEAD.n - Math.abs(y / HEAD.y) ** HEAD.n) ** (1 / HEAD.n);

/** A ball pressed towards a box. The normals are worked out, so there is no seam at the back. */
function headShape() {
  const g = new THREE.SphereGeometry(1, 72, 48),
    at = g.getAttribute("position"),
    normal = g.getAttribute("normal"),
    n = V(0, 0, 0);
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)],
      r = (Math.abs(x) ** HEAD.n + Math.abs(y) ** HEAD.n + Math.abs(z) ** HEAD.n) ** (-1 / HEAD.n);
    at.setXYZ(i, x * r * HEAD.x, y * r * HEAD.y, z * r * HEAD.z);
    const slope = (v: number, half: number) => (Math.sign(v) * Math.abs(v * r) ** (HEAD.n - 1)) / half;
    n.set(slope(x, HEAD.x), slope(y, HEAD.y), slope(z, HEAD.z)).normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
}

/** A sheet with round corners that lies on the front of the head. `lift` keeps it off the shell. */
function visorShape(w: number, h: number, y: number, lift: number) {
  const g = new THREE.PlaneGeometry(2, 2, 44, 30),
    at = g.getAttribute("position"),
    K = 4.6;
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i),
      v = at.getY(i),
      far = Math.max(Math.abs(u), Math.abs(v)),
      pull = far ? far / (Math.abs(u) ** K + Math.abs(v) ** K) ** (1 / K) : 1,
      px = u * pull * w,
      py = v * pull * h + y;
    at.setXYZ(i, px, py, front(px, py) + lift);
    g.getAttribute("uv").setXY(i, px / w / 2 + 0.5, (py - y) / h / 2 + 0.5);
  }
  g.computeVertexNormals();
  return g;
}

/** The rim around the visor. */
function rimShape(w: number, h: number, y: number) {
  const dots = Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2,
      c = Math.cos(a),
      s = Math.sin(a),
      px = Math.sign(c) * Math.abs(c) ** (2 / 4.6) * w,
      py = Math.sign(s) * Math.abs(s) ** (2 / 4.6) * h + y;
    return V(px, py, front(px, py) + 0.01);
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(dots, true), 160, 0.042, 12, true);
}

/** The knit of his sweater, for the scarf. `along` is the number of stripes. */
function knit(along: number) {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 192;
  const p = c.getContext("2d")!;
  [
    ["#f1ebe2", 0, 40],
    ["#d3541c", 40, 78],
    ["#1c2750", 118, 26],
    ["#d3541c", 144, 48],
  ].forEach(([color, y, h]) => {
    p.fillStyle = color as string;
    p.fillRect(0, y as number, 32, h as number);
  });
  // Small stitches, only as strong as wool shows them from two steps away.
  p.strokeStyle = "rgba(13,16,25,.16)";
  p.lineWidth = 2;
  for (let y = 0; y < 200; y += 8)
    for (let x = 0; x < 32; x += 16) {
      p.beginPath();
      p.moveTo(x, y);
      p.lineTo(x + 8, y + 6);
      p.lineTo(x + 16, y);
      p.stroke();
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, along);
  t.anisotropy = 4;
  return t;
}

/** Ahsan's sign, for the badge on the chest. */
function badge() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const p = c.getContext("2d")!;
  p.fillStyle = "#f4ece0";
  p.fillRect(0, 0, 128, 128);
  p.translate(20, 19);
  p.scale(0.88, 0.88);
  p.fillStyle = "#1c2750";
  p.fill(new Path2D(letter));
  p.fillStyle = "#ff6b2c";
  p.fill(new Path2D(leaf));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** The arrow of an Enter key, drawn on every key cap he has. */
export const enterSign = (size: number) =>
  new THREE.ShapeGeometry(
    new THREE.Shape(
      [
        [0.9, 0.9],
        [0.9, -0.5],
        [-0.3, -0.5],
        [-0.3, -1],
        [-1.2, -0.28],
        [-0.3, 0.45],
        [-0.3, -0.04],
        [0.43, -0.04],
        [0.43, 0.9],
      ].map(([x, y]) => new THREE.Vector2(x * size, y * size)),
    ),
  );

/** One key of a keyboard: wide at the foot, narrow at the top. */
function capShape(size: number) {
  const g = new RoundedBoxGeometry(size, size * 0.62, size, 5, size * 0.15),
    at = g.getAttribute("position");
  for (let i = 0; i < at.count; i++) {
    const k = 1 - 0.2 * (at.getY(i) / size + 0.31);
    at.setX(i, at.getX(i) * k);
    at.setZ(i, at.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}

export type Hand = { root: THREE.Group; fingers: THREE.Group[]; thumb: THREE.Group };
export type Model = ReturnType<typeof makeModel>;

export function makeModel() {
  const paint = (color: string, rough = 0.34, metal = 0) =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: rough,
      metalness: metal,
      clearcoat: metal ? 0 : 0.6,
      clearcoatRoughness: 0.22,
    });
  const shell = paint("#f3eadc", 0.36),
    orange = paint("#ff6420"),
    navy = paint("#22356f"),
    dark = paint("#121829", 0.5),
    steel = paint("#b9bfcc", 0.28, 0.9),
    glass = paint("#0a0d18", 0.1);
  const add = <G extends THREE.BufferGeometry>(
    to: THREE.Object3D,
    shape: G,
    m: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
  ) => {
    const o = new THREE.Mesh(shape, m);
    o.position.set(x, y, z);
    to.add(o);
    return o;
  };
  const group = (to: THREE.Object3D, x = 0, y = 0, z = 0) => {
    const o = new THREE.Group();
    o.position.set(x, y, z);
    to.add(o);
    return o;
  };

  // `whole` turns in the air, `frame` is everything above the shoes.
  const whole = new THREE.Group(),
    frame = group(whole),
    body = group(frame, 0, 0.34, 0),
    head = group(frame, 0, HEAD_Y, 0);

  const line = [
    [0, 0],
    [0.24, 0.02],
    [0.43, 0.13],
    [0.5, 0.34],
    [0.46, 0.58],
    [0.35, 0.8],
    [0.2, 0.9],
    [0, 0.92],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  add(body, new THREE.LatheGeometry(new THREE.SplineCurve(line).getPoints(30), 44), navy).scale.z = 0.88;
  add(
    body,
    new THREE.TorusGeometry(0.462, 0.034, 12, 52).rotateX(Math.PI / 2).scale(1, 1, 0.88),
    orange,
    0,
    0.17,
  );
  const plate = group(body, 0.03, 0.42, 0.44);
  plate.rotation.x = -0.06;
  add(plate, new THREE.CylinderGeometry(0.185, 0.2, 0.05, 40).rotateX(Math.PI / 2), orange);
  add(
    plate,
    new THREE.CircleGeometry(0.158, 40),
    new THREE.MeshBasicMaterial({ map: badge(), toneMapped: false }),
    0,
    0,
    0.027,
  );

  // The head: a soft shell, a dark visor that follows its curve, and headphones.
  add(head, headShape(), shell);
  add(head, rimShape(0.71, 0.485, -0.03), navy);
  add(head, visorShape(0.71, 0.485, -0.03, 0.012), glass);
  const looks = makeFace();
  add(head, visorShape(0.71, 0.485, -0.03, 0.022), looks.material);
  for (const s of [-1, 1]) {
    add(head, new THREE.CylinderGeometry(0.33, 0.33, 0.12, 44).rotateZ(Math.PI / 2), dark, s * 0.95, -0.02);
    const cup = add(head, new RoundedBoxGeometry(0.19, 0.64, 0.64, 6, 0.09), orange, s * 1.065, -0.02);
    cup.scale.set(1, 1, 0.94);
    add(head, new THREE.CylinderGeometry(0.17, 0.17, 0.03, 40).rotateZ(Math.PI / 2), shell, s * 1.168, -0.02);
    add(head, new THREE.CylinderGeometry(0.1, 0.1, 0.045, 32).rotateZ(Math.PI / 2), navy, s * 1.172, -0.02);
  }
  const arc = Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * Math.PI;
    return V(Math.cos(a) * 1.04, 0.1 + Math.sin(a) ** 0.8 * 0.72, 0);
  });
  const band = add(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 60, 0.062, 12), orange);
  band.scale.z = 1.9;

  // A key cap on a spring. It lags behind every move of the head.
  const antenna = group(head, 0, 0.86, 0),
    turns = Array.from({ length: 73 }, (_, i) => {
      const a = (i / 72) * Math.PI * 2 * 4.5;
      return V(Math.cos(a) * 0.075, (i / 72) * 0.26, Math.sin(a) * 0.075);
    });
  const spring = add(antenna, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(turns), 150, 0.02, 7), steel);
  const cap = group(antenna, 0, 0.38, 0);
  // Its own paint, because the key lights up when he thinks and talks.
  const lamp = paint("#ff6420");
  lamp.emissive.set("#ff7a1f");
  lamp.emissiveIntensity = 0;
  add(cap, capShape(0.44), lamp);
  // Rings that run away from the key when it is pressed, like a signal.
  const rings = [0, 1].map(() => {
    const o = add(
      antenna,
      new THREE.TorusGeometry(0.36, 0.022, 8, 48),
      new THREE.MeshBasicMaterial({ color: "#ffb469", transparent: true, depthWrite: false }),
      0,
      0.38,
    );
    o.visible = false;
    return o;
  });
  add(
    cap,
    enterSign(0.075).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: "#fff3e4", toneMapped: false, side: THREE.DoubleSide }),
    0,
    0.134,
    0,
  );
  // The same sign on the side that looks at the visitor.
  const sign = add(
    cap,
    enterSign(0.075),
    new THREE.MeshBasicMaterial({ color: "#fff3e4", toneMapped: false }),
    0.01,
    -0.005,
    0.204,
  );
  sign.rotation.x = -0.14;

  // The scarf: a ring, and one loose end that hangs in front. The scene moves the loose end.
  const wool = new THREE.MeshStandardMaterial({ map: knit(1), roughness: 0.95 }),
    woolRing = new THREE.MeshStandardMaterial({ map: knit(1), roughness: 0.95 });
  woolRing.map!.repeat.set(5, 1);
  woolRing.map!.rotation = Math.PI / 2;
  const ring = add(
    frame,
    new THREE.TorusGeometry(0.33, 0.125, 16, 48).rotateX(Math.PI / 2).scale(1, 0.92, 0.95),
    woolRing,
    0,
    1.2,
  );
  ring.rotation.x = 0.06;
  const knot = add(frame, new RoundedBoxGeometry(0.2, 0.2, 0.15, 5, 0.07), wool, -0.24, 1.12, 0.36);
  knot.rotation.z = 0.3;
  const TAIL = 7,
    tail = new THREE.BufferGeometry(),
    place = new Float32Array(TAIL * 4 * 3),
    uv = new Float32Array(TAIL * 4 * 2),
    index: number[] = [];
  // Two sheets, front and back, a finger apart, and closed at the sides.
  for (let i = 0; i < TAIL; i++)
    for (let k = 0; k < 4; k++) uv.set([k === 0 || k === 3 ? 0 : 1, 1 - i / (TAIL - 1)], (i * 4 + k) * 2);
  for (let i = 0; i < TAIL - 1; i++)
    for (let k = 0; k < 4; k++) {
      const a = i * 4 + k,
        b = i * 4 + ((k + 1) % 4);
      index.push(a, a + 4, b, b, a + 4, b + 4);
    }
  index.push((TAIL - 1) * 4, (TAIL - 1) * 4 + 3, (TAIL - 1) * 4 + 1);
  index.push((TAIL - 1) * 4 + 1, (TAIL - 1) * 4 + 3, (TAIL - 1) * 4 + 2);
  tail.setAttribute("position", new THREE.BufferAttribute(place, 3));
  tail.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  tail.setIndex(index);
  const end = new THREE.Mesh(tail, wool);
  end.frustumCulled = false;
  frame.add(end);

  // A mitten with three fingers. They point up, and the palm looks at the visitor.
  const hands = ([-1, 1] as const).map((s): Hand => {
    const root = group(whole);
    root.rotation.order = "ZYX";
    add(root, new RoundedBoxGeometry(0.31, 0.29, 0.19, 6, 0.09), shell);
    add(root, new THREE.CylinderGeometry(0.128, 0.118, 0.08, 32), orange, 0, -0.165, 0).scale.z = 0.8;
    const fingers = [-1, 0, 1].map((k) => {
      const f = group(root, -s * k * 0.1, 0.11, 0);
      f.rotation.z = s * k * 0.1;
      add(f, new THREE.CapsuleGeometry(0.056, 0.13, 6, 16), shell, 0, 0.09, 0);
      return f;
    });
    // The first finger is the one beside the thumb.
    fingers.reverse();
    const thumb = group(root, -s * 0.13, -0.03, 0.03);
    add(thumb, new THREE.CapsuleGeometry(0.056, 0.11, 6, 16), shell, 0, 0.09, 0);
    return { root, fingers, thumb };
  });

  const feet = ([-1, 1] as const).map((s) => {
    const foot = group(whole);
    add(foot, new RoundedBoxGeometry(0.36, 0.25, 0.5, 6, 0.115), orange, 0, 0.17, 0.05);
    add(foot, new RoundedBoxGeometry(0.39, 0.1, 0.57, 5, 0.045), shell, 0, 0.055, 0.06);
    add(foot, new RoundedBoxGeometry(0.2, 0.035, 0.13, 3, 0.015), shell, 0, 0.3, 0.07);
    foot.rotation.y = s * 0.16;
    return foot;
  });

  // Things he takes out when he needs them.
  const laptop = group(whole, 0, 0.92, 0.9);
  add(laptop, new RoundedBoxGeometry(0.94, 0.045, 0.56, 4, 0.02), steel);
  const lid = group(laptop, 0, 0.02, 0.27);
  lid.rotation.x = 0.32;
  add(lid, new RoundedBoxGeometry(0.94, 0.6, 0.04, 4, 0.02), steel, 0, 0.3, 0);
  add(
    lid,
    enterSign(0.09),
    new THREE.MeshBasicMaterial({ color: "#ff6b2c", toneMapped: false }),
    0,
    0.31,
    0.022,
  );
  const caps = ["#ff6420", "#7cc0ff", "#ffc24a"].map((color) => {
    const c = group(whole);
    add(c, capShape(0.34), paint(color));
    add(
      c,
      enterSign(0.06),
      new THREE.MeshBasicMaterial({ color: "#1c2750", toneMapped: false }),
      0.01,
      0,
      0.166,
    );
    return c;
  });
  laptop.scale.setScalar(0.001);
  caps.forEach((c) => c.scale.setScalar(0.001));

  // His shadow on the ground.
  const spot = document.createElement("canvas");
  spot.width = spot.height = 64;
  const p = spot.getContext("2d")!,
    fade = p.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "rgba(6,8,16,.62)");
  fade.addColorStop(1, "rgba(6,8,16,0)");
  p.fillStyle = fade;
  p.fillRect(0, 0, 64, 64);
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(spot), transparent: true, depthWrite: false }),
  );
  shade.position.set(0, 0.005, 0.1);

  return {
    whole,
    frame,
    body,
    head,
    looks,
    antenna,
    spring,
    cap,
    tail,
    place,
    TAIL,
    hands,
    feet,
    lamp,
    rings,
    props: makeProps(head, whole, HEAD),
    laptop,
    lid,
    caps,
    shade,
  };
}

/** The small things that fly around him: hearts, stars, notes, letters of sleep, and paper bits. */
export type Bit = "heart" | "star" | "note" | "z" | "paper" | "snow" | "puff";
export function makeBits(scene: THREE.Object3D, many = 22) {
  const shape = (dots: number[][]) => new THREE.Shape(dots.map(([x, y]) => new THREE.Vector2(x, y)));
  const thick = (s: THREE.Shape | THREE.Shape[]) =>
    new THREE.ExtrudeGeometry(s, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 2,
      curveSegments: 10,
    }).center();
  const heart = new THREE.Shape();
  heart.moveTo(0, -0.13);
  heart.bezierCurveTo(-0.24, 0.03, -0.15, 0.2, 0, 0.09);
  heart.bezierCurveTo(0.15, 0.2, 0.24, 0.03, 0, -0.13);
  const star = shape(
    Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 ? 0.065 : 0.145,
        a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      return [Math.cos(a) * r, Math.sin(a) * r];
    }),
  );
  const ball = new THREE.Shape().absellipse(-0.05, -0.12, 0.07, 0.05, 0, Math.PI * 2, false, 0.3),
    stick = shape([
      [0, -0.12],
      [0.03, -0.12],
      [0.03, 0.06],
      [0.13, 0.0],
      [0.13, 0.06],
      [0.03, 0.15],
      [0, 0.15],
    ]);
  const z = shape([
    [-0.1, 0.12],
    [0.1, 0.12],
    [0.1, 0.07],
    [-0.02, -0.07],
    [0.1, -0.07],
    [0.1, -0.12],
    [-0.1, -0.12],
    [-0.1, -0.07],
    [0.02, 0.07],
    [-0.1, 0.07],
  ]);
  const shapes: Record<Bit, THREE.BufferGeometry> = {
    heart: thick(heart),
    star: thick(star),
    note: thick([ball, stick]),
    z: thick(z),
    paper: face(0.1, 0.07, 0.015),
    snow: new THREE.IcosahedronGeometry(0.055, 0),
    puff: new THREE.SphereGeometry(0.09, 14, 10),
  };
  const colors: Record<Bit, string[]> = {
    heart: ["#ff5a3c", "#ff8a6a"],
    star: ["#ffc24a", "#ffe08a"],
    note: ["#7cc0ff", "#ff8a4c"],
    z: ["#7cc0ff"],
    snow: ["#ffffff", "#dfeaff"],
    puff: ["#eef3ff"],
    paper: ["#ff6b2c", "#7cc0ff", "#ffc24a", "#5fd38c", "#f1ebe2"],
  };
  const bits = Array.from({ length: many }, () => {
    const o = new THREE.Mesh(
      shapes.star,
      new THREE.MeshStandardMaterial({ roughness: 0.5, side: THREE.DoubleSide, transparent: true }),
    );
    o.visible = false;
    scene.add(o);
    return { o, v: V(0, 0, 0), spin: 0, age: 0, life: 0, kind: "star" as Bit };
  });
  let next = 0;
  const falls = (k: Bit) => k === "paper" || k === "star" || k === "snow";
  return {
    /** Throws `n` of them from a point. */
    throw(kind: Bit, n: number, from: THREE.Vector3, power = 1) {
      for (let i = 0; i < n; i++) {
        const b = bits[next++ % many],
          list = colors[kind];
        b.kind = kind;
        b.o.geometry = shapes[kind];
        b.o.material.color.set(list[(Math.random() * list.length) | 0]);
        b.o.material.emissive.set(kind === "puff" ? "#aab6d6" : "#000000");
        b.o.position.copy(from);
        const a = Math.random() * Math.PI * 2;
        if (falls(kind))
          b.v
            .set(Math.cos(a) * 1.6, 1.6 + Math.random() * 1.6, 0.6 + Math.sin(a) * 0.5)
            .multiplyScalar(power);
        else b.v.set((Math.random() - 0.5) * 0.7, 0.75 + Math.random() * 0.3, 0.12);
        if (kind === "puff") b.v.set((Math.random() - 0.5) * 0.25, 0.32, 0.35);
        b.spin = (Math.random() - 0.5) * (kind === "paper" ? 16 : 5);
        b.age = 0;
        b.life = kind === "z" ? 2.2 : kind === "paper" ? 1.7 : 1.2 + Math.random() * 0.4;
        b.o.visible = true;
      }
    },
    move(dt: number) {
      let any = false;
      for (const b of bits) {
        if (!b.o.visible) continue;
        any = true;
        b.age += dt;
        const k = b.age / b.life;
        if (k >= 1) {
          b.o.visible = false;
          continue;
        }
        if (falls(b.kind)) b.v.y -= 4.6 * dt;
        b.o.position.addScaledVector(b.v, dt);
        if (b.kind === "paper") b.o.rotation.set(b.age * b.spin, b.age * 5, b.age * 3);
        else b.o.rotation.set(0, Math.sin(b.age * 4) * 0.5, Math.sin(b.age * 3 + b.spin) * 0.35);
        // Breath is thin and goes away slowly.
        b.o.material.opacity = b.kind === "puff" ? 0.3 * (1 - k) : 1;
        const size = Math.min(1, b.age * 7) * Math.min(1, (1 - k) * 4);
        b.o.scale.setScalar(
          size * (b.kind === "z" ? 0.7 + k * 0.7 : b.kind === "puff" ? 0.5 + k * 1.3 : 1.15),
        );
      }
      return any;
    },
    end() {
      Object.values(shapes).forEach((g) => g.dispose());
    },
  };
}
