import * as THREE from "three";
import { breathe } from "@/ui/tiles3d";
import { clear, makeRenderer, studio, type Stage } from "./kit";
import { letters } from "./letters";

/** `p` goes from 0 (loose letters) to 1 (the line stands). `nx` and `ny` are the pointer, from -1 to 1. The scene answers in `under`: 0 for the wall, 1 for a cream letter, 2 for an orange one. */
export type HireInput = { p: number; nx: number; ny: number; on: boolean; under: number };
const TAN = Math.tan((26 / 2) * (Math.PI / 180));
const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Goes a little too far and comes back, like a part that snaps in. */
const snap = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;

/** "Ready to build?" as solid parts. The plan of every letter is drawn on the wall first, then the letter flies in and sits on it. */
export async function hireScene(canvas: HTMLCanvasElement, input: HireInput): Promise<Stage> {
  const renderer = makeRenderer(canvas, true),
    scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(26, 1, 0.1, 80);
  scene.environment = studio(renderer);
  scene.environmentIntensity = 0.42;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const sun = new THREE.DirectionalLight("#fff4e6", 3.1);
  sun.position.set(-4, 6, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0012;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 4, bottom: -4, near: 1, far: 24 });
  scene.add(sun, new THREE.AmbientLight("#ffffff", 0.75));
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 24),
    new THREE.ShadowMaterial({ color: "#050d36", opacity: 0.42 }),
  );
  wall.position.z = -0.24;
  wall.receiveShadow = true;
  scene.add(wall);

  await document.fonts.ready;
  const family = getComputedStyle(document.body).fontFamily,
    all = new THREE.Group();
  scene.add(all);
  const paint = (c: string) =>
    new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  const cream = paint("#fbf3e6"),
    orange = paint("#ff5a14"),
    plan = new THREE.LineBasicMaterial({ color: "#cfe0ff", transparent: true });
  const dice = (n: number) => {
    const s = Math.sin(n * 127.1) * 43758.5453;
    return s - Math.floor(s);
  };
  type Part = {
    mesh: THREE.Mesh;
    x: number;
    y: number;
    w: number;
    from: THREE.Vector3;
    turn: THREE.Vector3;
    draw: THREE.LineLoop[];
    press: number;
    /** A jump: how far the letter is off the wall, its speed, and how much of the turn is left. */
    hop: number;
    fast: number;
    spin: number;
    when: number;
  };
  const parts: Part[] = [],
    wide: number[] = [];
  // On a phone the line needs three rows to be large.
  const tall = canvas.clientWidth < canvas.clientHeight,
    texts = tall ? ["Ready", "to", "build?"] : ["Ready to", "build?"],
    top = tall ? 0.86 : 0.22;
  for (const [row, text] of texts.entries()) {
    await breathe();
    const line = letters(text, family, {
      weight: 900,
      stretch: "expanded",
      depth: 0.42,
      bevel: 0.045,
      round: 4,
    });
    wide.push(line.width);
    for (const g of line.list) {
      const x = g.x - line.left - line.width / 2 + g.w / 2,
        y = top - row * 1.28,
        i = parts.length,
        mesh = new THREE.Mesh(g.geometry, row === texts.length - 1 ? orange : cream);
      mesh.castShadow = mesh.receiveShadow = true;
      const draw = g.lines.map((l) => {
        const o = new THREE.LineLoop(
          new THREE.BufferGeometry().setFromPoints(
            l.map((p) => new THREE.Vector3(p.x - g.w / 2 + x, p.y + y, -0.2)),
          ),
          plan,
        );
        all.add(o);
        return o;
      });
      all.add(mesh);
      parts.push({
        mesh,
        x,
        y,
        w: g.w,
        draw,
        press: 0,
        hop: 0,
        fast: 0,
        spin: 0,
        when: dice(i + 3) * 0.4 + i * 0.012,
        from: new THREE.Vector3((dice(i) - 0.5) * 8, (dice(i + 40) - 0.62) * 6.5, 3.5 + dice(i + 80) * 5),
        turn: new THREE.Vector3((dice(i + 9) - 0.5) * 6, (dice(i + 19) - 0.5) * 7, (dice(i + 29) - 0.5) * 5),
      });
    }
  }
  // Two rulers for each line, as on a building plan.
  const rules = texts
    .flatMap((_, row) => [top - row * 1.28, top - row * 1.28 + 1])
    .map((y) => {
      const o = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-1, y, -0.2),
          new THREE.Vector3(1, y, -0.2),
        ]),
        new THREE.LineBasicMaterial({ color: "#8fb0ff", transparent: true, opacity: 0.5 }),
      );
      all.add(o);
      return o;
    });
  const size = Math.max(...wide);
  let p = 0,
    nx = 0,
    ny = 0,
    H = 1,
    W = 1,
    last = -1,
    calmFor = 0,
    time = 0,
    wave = 1.2,
    over: Part | null = null;
  /** The letter jumps off the wall, turns once and lands again. */
  const jump = (q: Part, power: number, way = 1) => {
    if (q.hop > 0.12) return;
    q.fast = power;
    q.spin = way * Math.PI * 2;
  };
  const swing = { a: 0, v: 0 };
  renderer.compile(scene, camera);

  return {
    size(w, h, dpr) {
      renderer.setPixelRatio(Math.min(dpr, 1.5));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const far = Math.max((size * 1.2) / (2 * TAN * camera.aspect), (tall ? 4.5 : 3.5) / (2 * TAN));
      H = far * TAN;
      camera.position.set(0, tall ? -H * 0.17 : 0.04, far);
      camera.updateProjectionMatrix();
      W = H * camera.aspect;
      calmFor = 0;
    },
    draw(dt) {
      const k = dt ? 1 - Math.exp(-7 * dt) : 1;
      p += (input.p - p) * k;
      nx += (input.nx - nx) * k;
      ny += (input.ny - ny) * k;
      const hit =
        input.on && p > 0.6
          ? parts.find(
              (q) =>
                Math.abs(input.nx * W - q.x) < q.w / 2 + 0.05 &&
                input.ny * H + camera.position.y > q.y - 0.05 &&
                input.ny * H + camera.position.y < q.y + 1.05,
            )
          : null;
      if ((hit ?? null) !== over) {
        over = hit ?? null;
        if (over) jump(over, 5.4, input.nx > nx ? 1 : -1);
      }
      // Now and then a wave runs through the line, so it is alive without a hand too.
      if (p > 0.97 && dt) {
        time += dt;
        const was = wave;
        wave += dt * 3.4;
        parts.forEach((q, i) => {
          const at = i * 0.24;
          if (was < at && wave >= at) q.fast = Math.max(q.fast, 2.5);
        });
        if (wave > 15) wave = 0;
      }
      input.under = hit ? (hit.mesh.material === orange ? 2 : 1) : 0;
      const still =
        Math.abs(p - last) < 1e-4 &&
        Math.abs(input.nx - nx) + Math.abs(input.ny - ny) < 0.002 &&
        Math.abs(swing.v) < 0.01 &&
        parts.every((q) => q.hop < 0.002 && Math.abs(q.fast) < 0.02);
      last = p;
      calmFor = still ? calmFor + dt : 0;
      if (dt && calmFor > 0.8) return;
      all.rotation.set(ny * -0.07, nx * 0.13, 0);
      plan.opacity = 0.85 * clamp((p - 0.02) * 8);
      rules.forEach((r, i) => {
        r.scale.x = W * 1.5 * snapless(clamp(p * 3.2 - i * 0.16));
      });
      parts.forEach((q, i) => {
        const lines = clamp((p - q.when * 0.25) / 0.3),
          t = clamp((p - 0.2 - q.when * 0.8) / 0.34),
          e = snap(t),
          rest = 1 - e,
          m = q.mesh;
        for (const d of q.draw)
          d.geometry.setDrawRange(0, Math.ceil(d.geometry.getAttribute("position").count * lines));
        const near =
          input.on && t === 1
            ? Math.exp(-(((nx * W - q.x) / 0.75) ** 2) - ((ny * H - q.y - 0.5) / 0.75) ** 2)
            : 0;
        q.press += (near - q.press) * (dt ? 1 - Math.exp(-11 * dt) : 1);
        const s = Math.min(dt, 0.03);
        q.fast -= 15 * s;
        q.hop += q.fast * s;
        if (q.hop <= 0) {
          // It lands, and bounces a little.
          q.hop = 0;
          q.fast = q.fast < -1.2 ? -q.fast * 0.34 : 0;
        }
        q.spin *= Math.exp(-5.2 * s);
        const squash = Math.min(0.14, q.hop * 0.16);
        m.scale.set(1 - squash, 1 + squash, 1);
        m.visible = t > 0;
        m.position.set(
          q.x + q.from.x * rest,
          q.y + q.from.y * rest + q.hop * 0.3,
          q.from.z * rest + q.hop * 0.9 - q.press * 0.12,
        );
        m.rotation.set(
          q.turn.x * rest - q.press * (ny * H - q.y - 0.5) * 0.7,
          q.turn.y * rest + q.press * (nx * W - q.x) * 0.9 + q.spin,
          q.turn.z * rest,
        );
        if (i === parts.length - 1) {
          // The question mark hangs a little loose and swings when the pointer passes.
          swing.v += (-swing.a * 60 - swing.v * 2.6 + (input.nx - nx) * q.press * 60) * Math.min(dt, 0.03);
          swing.a += swing.v * Math.min(dt, 0.03);
          m.rotation.z += swing.a;
        }
      });
      renderer.render(scene, camera);
    },
    end() {
      clear(scene, renderer);
    },
  };
}
const snapless = (t: number) => 1 - (1 - t) ** 3;
