import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/** The weather around him. An empty text is a day without any. */
export type Weather = "" | "winter" | "summer" | "rain";

const { sin, cos, PI, max, min, abs } = Math;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Wool with ribs, for the hat. */
function wool() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const p = c.getContext("2d")!;
  [
    ["#1c2750", 0, 128],
    ["#f1ebe2", 38, 20],
    ["#ff6420", 64, 14],
  ].forEach(([color, y, h]) => {
    p.fillStyle = color as string;
    p.fillRect(0, y as number, 128, h as number);
  });
  p.strokeStyle = "rgba(8,10,20,.24)";
  p.lineWidth = 3;
  for (let x = 0; x < 128; x += 16)
    for (let y = -8; y < 128; y += 10) {
      p.beginPath();
      p.moveTo(x, y);
      p.lineTo(x + 8, y + 8);
      p.lineTo(x + 16, y);
      p.stroke();
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(9, 1);
  t.anisotropy = 4;
  return t;
}

/** What he wears in some weather, and what he takes out for a scene. `head` and `whole` are parts of his body. */
export function makeProps(
  head: THREE.Object3D,
  whole: THREE.Object3D,
  half: { x: number; y: number; z: number; n: number },
) {
  const paint = (color: string, rough = 0.4) =>
    new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const orange = paint("#ff6420"),
    cream = paint("#f3eadc"),
    navy = paint("#22356f"),
    steel = new THREE.MeshStandardMaterial({ color: "#b9bfcc", roughness: 0.3, metalness: 0.9 });
  const add = (to: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    to.add(o);
    return o;
  };
  const group = (to: THREE.Object3D) => {
    const o = new THREE.Group();
    to.add(o);
    return o;
  };

  // A wool hat that follows the square shape of the head. The key cap looks out on top of it.
  const hat = group(head),
    FOOT = 0.47,
    rows = 14,
    round = 56,
    at: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  const reach = (y: number) => max(0, 1 - (y / half.y) ** half.n) ** (1 / half.n);
  for (let r = 0; r <= rows; r++) {
    const k = r / rows,
      // Rounder than the head under it, so it looks soft and full.
      y = FOOT + (half.y - FOOT + 0.2) * sin((k * PI) / 2) ** 0.85,
      wide = cos((k * PI) / 2) ** 0.62 * reach(FOOT) * 1.05;
    for (let i = 0; i <= round; i++) {
      const a = (i / round) * PI * 2,
        c = cos(a),
        s = sin(a),
        sq = (abs(c) ** half.n + abs(s) ** half.n) ** (-1 / half.n);
      at.push(c * sq * half.x * wide, y, s * sq * half.z * wide);
      uv.push(i / round, k);
    }
  }
  for (let r = 0; r < rows; r++)
    for (let i = 0; i < round; i++) {
      const a = r * (round + 1) + i,
        b = a + round + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const dome = new THREE.BufferGeometry();
  dome.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  dome.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  dome.setIndex(index);
  dome.computeVertexNormals();
  add(hat, dome, new THREE.MeshStandardMaterial({ map: wool(), roughness: 0.95, side: THREE.DoubleSide }));
  const rim = reach(FOOT) * 1.05,
    cuff = new THREE.CatmullRomCurve3(
      Array.from({ length: 48 }, (_, i) => {
        const a = (i / 48) * PI * 2,
          c = cos(a),
          s = sin(a),
          sq = (abs(c) ** half.n + abs(s) ** half.n) ** (-1 / half.n);
        return V(c * sq * half.x * rim, FOOT + 0.03, s * sq * half.z * rim);
      }),
      true,
    );
  add(
    hat,
    new THREE.TubeGeometry(cuff, 120, 0.075, 12, true),
    new THREE.MeshStandardMaterial({ color: "#f1ebe2", roughness: 0.95 }),
  );

  // Sunglasses. They rest above the visor until he pulls them down.
  const shades = group(head),
    dark = new THREE.MeshPhysicalMaterial({ color: "#1a1410", roughness: 0.08, clearcoat: 1 });
  for (const s of [-1, 1]) {
    add(shades, new RoundedBoxGeometry(0.56, 0.34, 0.06, 6, 0.028), orange, s * 0.31, 0, 0).rotation.y =
      s * 0.16;
    add(shades, new RoundedBoxGeometry(0.47, 0.25, 0.06, 6, 0.028), dark, s * 0.31, 0, 0.012).rotation.y =
      s * 0.16;
  }
  add(shades, new RoundedBoxGeometry(0.16, 0.06, 0.05, 3, 0.02), orange, 0, 0.05, 0.02);

  // The umbrella hangs on its handle, so it can stand in any hand.
  const brolly = group(whole),
    TOP = 1.95,
    cloth = new THREE.SphereGeometry(1.12, 48, 10, 0, PI * 2, 0, PI * 0.4),
    tint = new Float32Array(cloth.getAttribute("position").count * 3),
    pair = [new THREE.Color("#ff6420"), new THREE.Color("#f3eadc")];
  for (let i = 0; i < tint.length / 3; i++) {
    const c = pair[Math.floor((((i % 49) + 0.5) / 49) * 8) % 2];
    tint.set([c.r, c.g, c.b], i * 3);
  }
  cloth.setAttribute("color", new THREE.BufferAttribute(tint, 3));
  add(
    brolly,
    cloth.scale(1, 0.8, 1),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }),
    0,
    TOP - 0.86,
  );
  add(brolly, new THREE.CylinderGeometry(0.024, 0.024, TOP + 0.3, 10), steel, 0, TOP / 2 - 0.05);
  add(brolly, new THREE.SphereGeometry(0.05, 14, 10), orange, 0, TOP + 0.1);
  add(brolly, new THREE.TorusGeometry(0.09, 0.034, 10, 20, PI).rotateZ(PI), navy, 0.09, -0.24);

  // A cup for tea in winter, and for something cold in summer.
  const cup = group(whole);
  add(cup, new THREE.CylinderGeometry(0.17, 0.13, 0.32, 28), cream);
  add(cup, new THREE.CylinderGeometry(0.163, 0.147, 0.09, 28).scale(1.025, 1, 1.025), orange, 0, -0.02);
  add(cup, new THREE.CylinderGeometry(0.15, 0.15, 0.01, 28), paint("#7a3b16", 0.2), 0, 0.152);
  add(cup, new THREE.TorusGeometry(0.085, 0.026, 10, 24), cream, 0.19, 0);
  const straw = add(cup, new THREE.CylinderGeometry(0.02, 0.02, 0.42, 10), orange, -0.04, 0.27, 0.02);
  straw.rotation.z = 0.25;

  // A skateboard. It lies along the screen, and he stands on it sideways.
  const board = group(whole);
  add(board, new RoundedBoxGeometry(1.25, 0.055, 0.36, 4, 0.026), navy, 0, 0.17);
  for (const s of [-1, 1]) {
    add(board, new RoundedBoxGeometry(0.24, 0.055, 0.35, 4, 0.026), orange, s * 0.7, 0.215).rotation.z =
      s * 0.42;
    for (const z of [-0.13, 0.13])
      add(board, new THREE.CylinderGeometry(0.07, 0.07, 0.07, 18).rotateX(PI / 2), cream, s * 0.42, 0.075, z);
  }

  const ball = add(
    whole,
    new THREE.IcosahedronGeometry(0.2, 2),
    new THREE.MeshStandardMaterial({ color: "#f4f8ff", roughness: 0.9, flatShading: true }),
  );
  for (const o of [hat, shades, brolly, cup, board, ball]) {
    o.visible = false;
    o.scale.setScalar(0.001);
  }
  return { hat, shades, brolly, cup, straw, board, ball };
}

const MANY = 34;
/** Snow, rain or a small sun around him. Everything stays inside his own picture and gets smaller towards its edge. */
export function makeWeather(scene: THREE.Object3D) {
  const snow = new THREE.InstancedMesh(
      new THREE.CircleGeometry(0.045, 6),
      new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide }),
      MANY,
    ),
    rain = new THREE.InstancedMesh(
      new THREE.CapsuleGeometry(0.012, 0.16, 3, 6),
      new THREE.MeshBasicMaterial({ color: "#8fc1ff" }),
      MANY,
    ),
    sun = new THREE.Group(),
    gold = new THREE.MeshStandardMaterial({
      color: "#ffb21f",
      emissive: "#ff8a1f",
      emissiveIntensity: 0.5,
      roughness: 0.5,
    });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.22, 28, 20), gold),
    rays = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2,
      ray = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, i % 2 ? 0.08 : 0.14, 4, 8), gold);
    ray.position.set(cos(a) * 0.36, sin(a) * 0.36, 0);
    ray.rotation.z = a - PI / 2;
    rays.add(ray);
  }
  sun.add(core, rays);
  sun.position.set(-1.22, 3.45, -0.5);
  for (const o of [snow, rain, sun]) {
    o.visible = false;
    o.frustumCulled = false;
    scene.add(o);
  }
  const drops = Array.from({ length: MANY }, () => ({
      x: (Math.random() - 0.5) * 3.2,
      y: Math.random() * 4.5 - 0.4,
      z: Math.random() * 1.9 - 0.6,
      s: 0.6 + Math.random() * 0.8,
      a: Math.random() * 6,
    })),
    o = new THREE.Object3D();
  let much = 0,
    kind: Weather = "";
  return {
    /** `dry` is how far the umbrella is open. */
    move(dt: number, t: number, want: Weather, wind: number, dry: number) {
      // The old weather goes before the new one comes.
      if (want !== kind && much <= 0.02) kind = want;
      much += ((want === kind && want ? 1 : 0) - much) * (dt ? min(1, dt * 3.5) : 1);
      if (!dt && want !== kind) {
        kind = want;
        much = want ? 1 : 0;
      }
      snow.visible = kind === "winter" && much > 0.02;
      rain.visible = kind === "rain" && much > 0.02;
      sun.visible = kind === "summer" && much > 0.02;
      if (sun.visible) {
        rays.rotation.z = t * 0.5;
        sun.position.y = 3.45 + sin(t * 1.4) * 0.05;
        sun.scale.setScalar(much * (1 + sin(t * 2.2) * 0.04));
      }
      const mesh = snow.visible ? snow : rain.visible ? rain : null;
      if (!mesh) return;
      const wet = mesh === rain;
      drops.forEach((d, i) => {
        d.y -= dt * (wet ? 5.4 : 0.62) * d.s;
        d.x += dt * (wet ? -0.5 : sin(t * 1.3 + d.a) * 0.3) - wind * dt * 0.6;
        if (d.y < -0.4) {
          d.y = 4.1;
          d.x = (Math.random() - 0.5) * 3.2;
        }
        if (abs(d.x) > 1.65) d.x = -Math.sign(d.x) * 1.6;
        const under = wet && dry > 0.5 && abs(d.x - 0.1) < 1.05 && d.y < 3.25,
          edge = min(1, (1.65 - abs(d.x)) * 4, (4.1 - d.y) * 3, (d.y + 0.4) * 3);
        o.position.set(d.x, d.y, d.z);
        o.rotation.set(wet ? 0 : t + d.a, wet ? 0 : t * 0.7 + d.a, wet ? -0.09 : d.a);
        o.scale.setScalar(under ? 0 : max(0, edge) * d.s * much);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
